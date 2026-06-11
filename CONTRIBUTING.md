# Contributing to FlatWhiteHunt

Everything a new developer needs to get from `git clone` to a running app and a first PR. If anything here is wrong or stale, that's a bug: fix it in the same PR.

For the *what and why* of the stack, read [HOW-IT-WORKS.md](HOW-IT-WORKS.md). For deploying to a fresh environment, read [DEPLOY.md](DEPLOY.md). For an honest "what's actually built" snapshot, read the Status section in [README.md](README.md).

## Prerequisites

- **Node.js 20.9+** (Next.js 16 requires it; 22.x is fine). Check with `node -v`.
- **npm** (the repo ships a `package-lock.json`, so stick with npm).
- A **Supabase** project and a **Mapbox** token for anything beyond the landing page. An **Apify** token if you want real listings. Full account setup is in [DEPLOY.md](DEPLOY.md).

## First run

```bash
git clone https://github.com/inglishugo-nz/flathunt
cd flathunt
git checkout production-rebuild     # active branch; main is the old v1
npm install
npm run setup                       # creates .env.local, prints the keys you need
npm run dev                         # http://localhost:3000
```

The landing page renders with no keys. To sign in and use `/desk` you need the three Supabase vars plus the migration and demo seed applied (the README's "Get it running in 5 minutes" section has the exact commands). The seed puts 24 demo flats in the deck, so swiping works with no scrapers configured.

### Minimum env to do something useful

| Want to... | Env you need |
|---|---|
| See the landing page | nothing |
| Sign in, pair, swipe the demo seed | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` |
| See the pin map | the above + `NEXT_PUBLIC_MAPBOX_TOKEN` |
| Import a real listing | the above + `APIFY_TOKEN` + an actor id |

Read `.env.example` top to bottom: it's organised into REQUIRED, OPTIONAL (per feature), and LEAVE ALONE tiers, and marks which optional services have working code (PostHog and Sentry do nothing yet).

## Scripts

| Command | What it does |
|---|---|
| `npm run setup` | First-run helper: Node check, `.env.local`, keys checklist, db commands |
| `npm run seed` | Prints the exact migration + seed commands (CLI and dashboard paths) |
| `npm run dev` | Dev server with Turbopack at :3000 |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint (`eslint-config-next`) |
| `npm run typecheck` | `tsc --noEmit`. Must be clean before every PR. |
| `npm run supabase:types` | Regenerate `lib/supabase/database.types.ts` from the DB schema |

## How the app is laid out

Full map is in the README. The parts you'll touch most:

- **Pages and routing** live in `app/` (App Router). `app/(app)/desk/**` is the authed app, guarded by `app/(app)/layout.tsx` (it redirects to `/auth/login` when there's no user).
- **Server actions** live in `lib/actions/{couples,pins,listings,matches}.ts`. These are the write path: marked `"use server"` and called directly from components. There is almost no REST API; the two exceptions are the cron and webhook routes under `app/api/`.
- **Supabase clients** live in `lib/supabase/`: `client.ts` (browser), `server.ts` (server components and actions), `admin.ts` (service-role, server only, used by the webhook), `middleware.ts` (session refresh).
- **The scrape pipeline** is `app/api/cron/scrape` (started by Vercel Cron) to Apify to `app/api/apify/webhook` (normalise via `lib/apify/normalize.ts`, dedup via `lib/apify/dedup.ts`, upsert).
- **Realtime listeners** are `components/deck/MatchListener.tsx` and `components/setup/PartnerJoinedToast.tsx`.
- **The OS-style UI primitives** are in `components/chrome/` (Window, Button, Sticker, Mascot).

## Database workflow

The schema is one canonical file: `supabase/migrations/20260510000000_initial.sql`. It contains every table, every RLS policy, the `try_create_match` trigger, and the Realtime publication. Read it once, top to bottom: it's the most load-bearing file in the repo.

**Applying it** to a fresh Supabase project, either:
- paste the whole file into the Supabase SQL Editor and run, or
- `npx supabase link --project-ref <ref>` then `npx supabase db push`.

**Then seed it.** `supabase/seed.sql` inserts 24 demo listings (idempotent, safe to re-run). Paste it into the SQL Editor, or `psql "$(supabase db url)" -f supabase/seed.sql`. Without it the deck is empty until you configure Apify.

**Changing the schema:** while this is pre-launch and unshared, edit the single migration file in place and re-apply to a fresh DB. Once the schema is live on a shared or production database, stop editing it and add a *new* timestamped migration instead (additive, never rewrite history).

**Regenerate types after any schema change:**
```bash
npx supabase start                 # if running Supabase locally
npm run supabase:types             # writes lib/supabase/database.types.ts
# or against a remote project:
npx supabase gen types typescript --project-id <ref> > lib/supabase/database.types.ts
```
The whole app is typed off that generated file, so a stale types file is a common source of confusing red squiggles.

**Two things people forget:**
- **RLS is on for every table.** Reads and writes from the browser/anon client are filtered by the policies. Server-only writes that must bypass RLS (the Apify webhook) use the **service-role** client in `lib/supabase/admin.ts`. Never import that client into anything that reaches the browser.
- **Realtime only fires for tables in the publication.** `matches`, `couple_members`, and `match_notes` are added to `supabase_realtime` at the bottom of the migration. If you want live updates on a new table, add it there too.

## Code conventions

- **TypeScript strict, no `any`.** If `npm run typecheck` is clean, it shouldn't crash at runtime.
- **Server Components by default.** Add `"use client"` only when you need the browser: gestures (swipe), Realtime subscriptions, or stateful forms.
- **Writes go through server actions** in `lib/actions/`, validated with `zod` at the top of each action. Return `{ ok: true } | { ok: false, error }` rather than throwing across the boundary (follow the existing shape).
- **This is Next.js 16, which differs from older Next you (or an AI assistant) may know.** See `AGENTS.md`: check `node_modules/next/dist/docs/` before reaching for an old pattern.
- **Design: "Anti-Bland."** Every playful element does real work; every functional element has personality. The brand palette (warm-amber, deep-indigo, coral, sky, mint, cream) is defined in `app/globals.css`. Microcopy carries information and voice at once.
- **No em-dashes in prose** (house style; use colons, hyphens, or two sentences).

## Branch and PR model

- Work on **`production-rebuild`**. `main` still holds the v1 static page. Don't push to `main` until v2 ships.
- Before opening a PR: `npm run typecheck` clean, `npm run lint` clean, and run the demo flow in [DEPLOY.md](DEPLOY.md) section 7 if you touched the swipe or match path.
- Keep PRs scoped. The repo favours small, complete changes over big mixed ones.

## Verifying a change

There's no automated test suite yet. Verification is:
1. `npm run typecheck` and `npm run lint`.
2. `npm run build` for anything touching rendering or routes.
3. Manual: sign in as two users (two browsers, or a private window), pair them, and run the swipe-to-match flow. That path exercises auth, RLS, server actions, the trigger, and Realtime in one go.

## Common gotchas

- **Magic link sends you to localhost in prod (or vice versa).** Set the Supabase **Site URL** to match the environment (Authentication > URL Configuration).
- **Map is blank.** Missing or URL-restricted `NEXT_PUBLIC_MAPBOX_TOKEN`. Check the browser console.
- **Empty deck.** You haven't run `supabase/seed.sql`, or you've swiped everything. Run the seed (see Database workflow above), use Manual Import, or wait for the cron scrape (needs `APIFY_TOKEN` + actor + webhook).
- **Match modal never fires.** Confirm the `swipes_match_trigger` exists and that `matches` is in the Realtime publication (both are in the migration; see DEPLOY.md section 9).
- **Apify returns 0 items or an odd shape.** Actor input and output shapes vary by actor. `singleShotByUrl` in `lib/apify/client.ts` assumes a `startUrls` input; adjust per the actor you pick.

## Getting help

Stuck for more than ~15 minutes on setup? That's a documentation bug. Note where you got stuck and fix the relevant doc in your PR so the next person doesn't hit it.
