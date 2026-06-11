# FlatWhiteHunt

> Tinder for couples to find a London flat. Real listings, real-time match notifications, real desperation.

Built because two flat hunters in north London couldn't agree on a postcode, and every existing rental search treats "couple" as 1 + 1 user, not one decision.

**v1 (the museum piece):** [legacy/index.html](legacy/index.html): single 1310-line static file, 55 hardcoded listings, retro Win-3.1 vibe.

**v2 (this branch):** Next.js 16 + Supabase + Mapbox + Apify + TravelTime API + PostHog + Vercel.

---

## What it does

1. **Sign up + invite your partner** with a magic link. No passwords. Share a 6-letter code; partner joins; you're paired.
2. **Drop pins on a map**: work, gym, mate's flat, whatever. Set max travel time per pin (transit-aware, because driving isochrones are useless in London).
3. **Swipe through real listings** pulled live from Rightmove + Zoopla + OpenRent. Cross-platform deduplicated. Filtered by your pins' commute time.
4. **Match in real time**: when both partners swipe right on the same flat, both phones light up with a Win-3.1 match modal in <500ms. Powered by a Postgres trigger and Supabase Realtime.
5. **Match Room** for each match: shared notes, status (`new` → `viewed` → `shortlisted` → `booked` → `dead`), photo gallery, source links to all three platforms.

---

## Get it running in 5 minutes

Clone to swiping with three keys and zero scrapers. The deck comes pre-loaded with 24 demo flats (fake flats, real streets, honest descriptions) so the app works before you configure anything else.

**1. Create a free Supabase project** at [supabase.com/dashboard](https://supabase.com/dashboard). Wait for it to provision (~1 minute).

**2. Copy 3 keys** from **Settings → API** into `.env.local`:

```bash
git clone https://github.com/inglishugo-nz/flathunt
cd flathunt
npm install
npm run setup        # copies .env.example to .env.local, walks you through the rest
```

Fill in `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`. That's the whole required set.

**3. Run the migration + seed.** Two paths, same result:

*Dashboard (no installs):* open **SQL Editor → New query** in Supabase, paste the entire contents of `supabase/migrations/20260510000000_initial.sql`, run. New query again, paste all of `supabase/seed.sql`, run.

*CLI:*
```bash
supabase link --project-ref <your-project-ref>
supabase db push
psql "$(supabase db url)" -f supabase/seed.sql
```

Also enable **Email** under **Authentication → Providers** and set **Site URL** to `http://localhost:3000` (magic links need it).

**4. Start it:**
```bash
npm run dev          # http://localhost:3000
```

**5. Sign in** with a magic link, create a couple, open the deck: 24 demo flats waiting to be judged. Both files are idempotent, so re-running them is safe.

---

## Wiring up the real thing

Each feature is one env block in `.env.example`. All have free tiers.

| Feature | Env var(s) | Where to get the key | Cost |
|---|---|---|---|
| Pin map | `NEXT_PUBLIC_MAPBOX_TOKEN` | [account.mapbox.com/access-tokens](https://account.mapbox.com/access-tokens/) | Free tier |
| Live listings (Rightmove / Zoopla / OpenRent) | `APIFY_TOKEN` + `APIFY_*_ACTOR` | [console.apify.com](https://console.apify.com/account/integrations) | Free tier ($5 credit) |
| Commute filter | `TRAVELTIME_APP_ID`, `TRAVELTIME_API_KEY` | [docs.traveltime.com](https://docs.traveltime.com/api/start/getting-keys) | Free tier (10k req/day) |
| Analytics | `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST` | [posthog.com](https://posthog.com) | Free tier |

Caveats on the last two are in the Status section below. Full deploy guide (Vercel, cron, webhooks): [DEPLOY.md](DEPLOY.md).

---

## Status: what's actually built

Honest snapshot for anyone picking this up. Verified against the code on this branch (`production-rebuild`), not aspirational.

**Live and working** (verified end to end):
- Demo seed: `supabase/seed.sql` loads 24 fake-but-plausible London listings so the deck works on a fresh clone, no scrapers required
- Magic-link auth (Supabase) plus protected `/desk` routes
- Couple pairing: create, invite code, join, with a live "partner joined" toast
- Pin-dropping on the Mapbox map (label, mode, max-minutes per pin)
- Manual listing import: paste a Rightmove / Zoopla / OpenRent URL, single-shot Apify run, normalise, dedup, upsert
- Swipe deck and `recordSwipe`
- The match trigger: a mutual right-swipe creates a match in Postgres
- Match room: shared notes (live), status (`new` through `dead`), source links
- Realtime: the match modal fires on both clients
- Scrape pipeline: Vercel Cron to `/api/cron/scrape` to Apify actors to `/api/apify/webhook`, then normalise / dedup / upsert (needs `APIFY_TOKEN`, actors, and webhooks configured before it pulls anything)

**Built but dormant** (code exists, not wired into any flow yet):
- TravelTime client (`lib/traveltime/client.ts`): written, imported nowhere. Filtering the deck by commute is the next phase. The `listing_pin_times` cache table exists ready for it.

**Planned, not wired** (named in docs or copy, but no working code, so don't be misled):
- **Inngest**: superseded by Vercel Cron. Not a dependency, zero code. Ignore any reference to it.
- **PostHog**: `posthog-js` is installed but `posthog.init()` is never called, so it captures nothing yet.
- **Sentry**: not a dependency (`@sentry/nextjs` is not installed); only named on the About page as an intention.

New here? Read **[CONTRIBUTING.md](CONTRIBUTING.md)** to get set up, and **[HOW-IT-WORKS.md](HOW-IT-WORKS.md)** for the plain-English tour.

---

## Stack

- **Next.js 16** App Router (Turbopack), **React 19**, **TypeScript**
- **Tailwind v4** with custom design tokens (warm amber on deep indigo, OS-as-metaphor chrome)
- **Supabase**: Postgres + Auth (magic link) + Realtime + Storage
- **Mapbox GL JS** for the pins map
- **TravelTime API** for transit isochrones (PT-aware, the only mode that matters in London)
- **Apify** for scrapers: `epctex/rightmove-scraper`, `azzouzana/zoopla-co-uk-scraper`, custom OpenRent actor
- **Vercel** deploy + Vercel Cron for the daily scrape fan-out
- **Apify webhooks** post back to `/api/apify/webhook` to dedup + upsert
- **PostHog** for analytics + Session Replay (EU host) *(planned, not active yet)*
- **Sentry** for production error tracking *(planned, not wired yet)*

---

## Architecture

```
┌──────────────┐         ┌──────────────────┐
│  user A      │  swipe  │                  │
│  (browser)   ├────────►│   Supabase       │
└──────────────┘         │   Postgres       │
                         │   + match-trigger│
┌──────────────┐  swipe  │   + RLS          │
│  user B      ├────────►│                  │
│  (phone)     │         └────────┬─────────┘
└──────────────┘                  │
                                  │  realtime broadcast
                                  ▼
                         ┌──────────────────┐
                         │  Both clients    │
                         │  render match    │
                         │  modal in <500ms │
                         └──────────────────┘

┌─────────────┐         ┌─────────────┐         ┌──────────────┐
│ Vercel Cron ├────────►│ /api/cron/  ├────────►│ Apify actors │
│ (daily)     │  GET    │ scrape      │  start  │ x3 sources   │
└─────────────┘         └─────────────┘         └──────┬───────┘
                                                       │ webhook
                                                       ▼
                                              ┌──────────────────┐
                                              │ /api/apify/      │
                                              │ webhook          │
                                              │   ↓ normalise    │
                                              │   ↓ dedup        │
                                              │   ↓ upsert       │
                                              └──────────────────┘
```

The match logic lives in a **Postgres trigger** (`try_create_match` in `supabase/migrations/20260510000000_initial.sql`), not in the client. Even if one partner is offline, the match exists; they see it on next reload.

---

## Local dev

The 5-minute quickstart above is the canonical path. `npm run setup` checks your Node version, creates `.env.local`, and prints exactly which keys you need; `npm run seed` reprints the database instructions. For deploying to a fresh environment (Vercel, cron, Apify webhooks), see [DEPLOY.md](DEPLOY.md).

---

## Repo layout

```
app/
  (app)/desk/             authed app (desktop, deck, matches, setup)
  api/                    Vercel Cron + Apify webhook
  auth/                   magic-link login + callback + join flow
  legacy/index.html/      v1 museum piece (preserved verbatim)
  about/  privacy/        marketing pages
components/
  chrome/                 OS-style primitives: Window, Button, Sticker, Mascot, KonamiCode
  setup/                  pairing + pin-dropping
  deck/                   swipe deck + match modal + Realtime listener
  match/                  match room (notes, status, photos)
  auth/                   magic-link form
lib/
  supabase/               browser + server + admin clients, types, middleware
  apify/                  client, normalise, dedup
  traveltime/             isochrone + matrix client
  actions/                server actions: couples, pins, listings, matches
supabase/
  migrations/             one canonical SQL file: schema, RLS, match trigger
  seed.sql                24 demo listings so a fresh clone has a working deck
scripts/
  setup.mjs               npm run setup: env file, keys checklist, db commands
legacy/                   v1 single-file index.html
DEPLOY.md                 5-minute deploy guide for a fresh environment
```

---

## Demo flow (what to show your friend)

1. Visit `/`: landing page with mascot, ASCII title, OS chrome.
2. Click **Sign up**, enter email, click magic link.
3. Land on `/desk`: empty state. **Create couple**.
4. Copy the invite code (e.g. `OAT-7Q`).
5. Open the same URL in a private window or another browser, sign up with a different email.
6. Click magic link, paste invite code in **Join Couple**: *partner A's window updates live* with a sticky-note toast (Realtime hook).
7. **Drop pins** on the map. Set max-minutes per pin.
8. The deck already has the 24 seeded demo flats. (With an Apify token you can also **Manual import** a real Rightmove URL: ~10s for the single-shot run.)
9. Open `/desk/deck` on both windows side by side. Both swipe right on the same listing.
10. **Match modal fires on both windows in <1s.** This is the socks-off moment.
11. Open the match room, type notes: the partner's window shows them appear live.

---

## Contributing

New here? Start with **[CONTRIBUTING.md](CONTRIBUTING.md)**: prerequisites, first-run, scripts, the migration and types workflow, and conventions in one place.

PRs welcome on `production-rebuild`. Don't push to `main` until v2 ships.

Code style: TypeScript strict, no `any`, Server Components by default, `"use client"` only when needed (gestures, Realtime, forms with state). Follow the Anti-Bland design system: every playful element does real work, every functional element has personality.

---

*Built by Hugo in a state of rental desperation. v1 → v2 because the static page wasn't going to find a flat by itself.*
