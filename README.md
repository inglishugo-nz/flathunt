# FlatWhiteHunt

> Tinder for couples to find a London flat. Real listings, real-time match notifications, real desperation.

Built because two flat hunters in north London couldn't agree on a postcode, and every existing rental search treats "couple" as 1 + 1 user, not one decision.

**v1 (the museum piece):** [legacy/index.html](legacy/index.html) — single 1310-line static file, 55 hardcoded listings, retro Win-3.1 vibe.

**v2 (this branch):** Next.js 16 + Supabase + Mapbox + Apify + TravelTime API + PostHog + Vercel.

---

## What it does

1. **Sign up + invite your partner** with a magic link. No passwords. Share a 6-letter code; partner joins; you're paired.
2. **Drop pins on a map** — work, gym, mate's flat, whatever. Set max travel time per pin (transit-aware, because driving isochrones are useless in London).
3. **Swipe through real listings** pulled live from Rightmove + Zoopla + OpenRent. Cross-platform deduplicated. Filtered by your pins' commute time.
4. **Match in real time** — when both partners swipe right on the same flat, both phones light up with a Win-3.1 match modal in <500ms. Powered by a Postgres trigger and Supabase Realtime.
5. **Match Room** for each match — shared notes, status (`new` → `viewed` → `shortlisted` → `booked` → `dead`), photo gallery, source links to all three platforms.

---

## Status: what's actually built

Honest snapshot for anyone picking this up. Verified against the code on this branch (`production-rebuild`), not aspirational.

**Live and working** (verified end to end):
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
- **Supabase** — Postgres + Auth (magic link) + Realtime + Storage
- **Mapbox GL JS** for the pins map
- **TravelTime API** for transit isochrones (PT-aware, the only mode that matters in London)
- **Apify** for scrapers — `epctex/rightmove-scraper`, `azzouzana/zoopla-co-uk-scraper`, custom OpenRent actor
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

```bash
git clone https://github.com/inglishugo-nz/flathunt
cd flathunt
git checkout production-rebuild   # this branch
cp .env.example .env.local        # fill in keys
npm install
npm run dev                       # http://localhost:3000
```

You will need a Supabase project, Mapbox token, and (optionally for live scrapers) an Apify token. Full step-by-step in [DEPLOY.md](DEPLOY.md).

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
  chrome/                 OS-style primitives — Window, Button, Sticker, Mascot, KonamiCode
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
  migrations/             one canonical SQL file — schema, RLS, match trigger
legacy/                   v1 single-file index.html
DEPLOY.md                 5-minute deploy guide for a fresh environment
```

---

## Demo flow (what to show your friend)

1. Visit `/` — landing page with mascot, ASCII title, OS chrome.
2. Click **Sign up**, enter email, click magic link.
3. Land on `/desk` — empty state. **Create couple**.
4. Copy the invite code (e.g. `OAT-7Q`).
5. Open the same URL in a private window or another browser, sign up with a different email.
6. Click magic link, paste invite code in **Join Couple** — *partner A's window updates live* with a sticky-note toast (Realtime hook).
7. **Drop pins** on the map. Set max-minutes per pin.
8. **Manual import** a Rightmove URL — wait ~10s for Apify single-shot.
9. Open `/desk/deck` on both windows side by side. Both swipe right on the same listing.
10. **Match modal fires on both windows in <1s.** This is the socks-off moment.
11. Open the match room, type notes — the partner's window shows them appear live.

---

## Contributing

New here? Start with **[CONTRIBUTING.md](CONTRIBUTING.md)**: prerequisites, first-run, scripts, the migration and types workflow, and conventions in one place.

PRs welcome on `production-rebuild`. Don't push to `main` until v2 ships.

Code style: TypeScript strict, no `any`, Server Components by default, `"use client"` only when needed (gestures, Realtime, forms with state). Follow the Anti-Bland design system — every playful element does real work, every functional element has personality.

---

*Built by Hugo in a state of rental desperation. v1 → v2 because the static page wasn't going to find a flat by itself.*
