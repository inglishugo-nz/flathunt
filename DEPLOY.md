# DEPLOY.md

> Five-minute path from clone to working demo. Read top to bottom.

You'll need accounts on:

| Service | What it does | Cost |
|---------|--------------|------|
| [Supabase](https://supabase.com) | Postgres + Auth + Realtime + Storage | Free tier ✓ |
| [Mapbox](https://account.mapbox.com) | Map tiles + geocoding | Free tier ✓ |
| [TravelTime](https://docs.traveltime.com/api/start/getting-keys) | Transit isochrones | Free tier (10k req/day) ✓ |
| [Apify](https://console.apify.com) | Scrapers for Rightmove / Zoopla / OpenRent | Free tier ($5 credit) |
| [Vercel](https://vercel.com) | Deploy + Cron | Free tier ✓ |
| [PostHog](https://posthog.com) (optional) | Analytics + Session Replay | Free tier ✓ |
| [Sentry](https://sentry.io) (optional) | Error tracking | Free tier ✓ |

---

## 1. Supabase project

1. Create a new project at [supabase.com/dashboard](https://supabase.com/dashboard).
2. Once provisioned, open **Settings → API** and copy:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` (server only, never expose to browser)
3. Open **SQL Editor → New query**, paste the entire contents of `supabase/migrations/20260510000000_initial.sql`, run.
4. New query again, paste all of `supabase/seed.sql`, run. This loads 24 demo listings so the deck works before any scraper is configured. Idempotent, safe to re-run.
5. Open **Authentication → Providers**, enable **Email**. Set **Site URL** to `http://localhost:3000` for now.
6. Open **Authentication → Email Templates → Magic Link** and replace the redirect URL with `{{ .SiteURL }}/auth/callback?next={{ .RedirectTo }}` (Supabase usually has this template; just confirm the path matches).

> If you prefer the CLI: `npx supabase link --project-ref <ref>`, then `npx supabase db push`, then `psql "$(npx supabase db url)" -f supabase/seed.sql`.

---

## 2. Mapbox

1. Sign up at [mapbox.com](https://mapbox.com).
2. Create an access token at [account.mapbox.com/access-tokens](https://account.mapbox.com/access-tokens).
3. Restrict it to your local + Vercel domains (URL-restricted tokens are mandatory in production).
4. → `NEXT_PUBLIC_MAPBOX_TOKEN`.

---

## 3. TravelTime

1. Sign up at [docs.traveltime.com/api/start/getting-keys](https://docs.traveltime.com/api/start/getting-keys).
2. Note the App ID and API Key.
3. → `TRAVELTIME_APP_ID`, `TRAVELTIME_API_KEY`.

---

## 4. Apify (for live scrapers)

1. Sign up at [console.apify.com](https://console.apify.com). Free tier gives $5 of credit.
2. Visit your **Settings → Integrations → Personal API token**. → `APIFY_TOKEN`.
3. Pick scraping actors. The defaults in `.env.example` are the ones we tested:
   - Rightmove: `epctex/rightmove-scraper` (or any with recent reviews)
   - Zoopla: `azzouzana/zoopla-co-uk-scraper`
   - OpenRent: no public actor; build a small custom actor (can be a single `cheerio` script).
4. For live cron-driven scrapes, configure each actor's webhook:
   - Trigger: `ACTOR.RUN.SUCCEEDED`
   - URL: `https://YOUR_DOMAIN/api/apify/webhook?source=rightmove` (or `zoopla` / `openrent`)

You can skip Apify entirely for the demo: the seed in step 1 gives the deck 24 listings, and `recordSwipe` + the match trigger work the same on seeded rows as on scraped ones. Apify only matters when you want real, current listings.

---

## 5. Local dev

```bash
npm install
npm run setup        # creates .env.local + prints exactly which keys go where
# edit .env.local with the values above
npm run dev
```

Open `http://localhost:3000`.

---

## 6. Vercel deploy

```bash
npx vercel link
npx vercel env pull .env.local           # if you've added vars in Vercel UI
npx vercel --prod
```

Or push the branch and let Vercel auto-deploy on PR.

Set environment variables in **Project Settings → Environment Variables**. Match the keys from `.env.example`.

The `vercel.json` schedules `/api/cron/scrape` daily at 06:00 UTC. Set `CRON_SECRET` and pass it as a Bearer token from a custom cron source if you want to call it from elsewhere.

---

## 7. Demo flow (what to show your friend)

1. Visit `/`: landing page with mascot, ASCII title, OS chrome.
2. Click **Sign up**, enter email, click magic link in inbox.
3. Land on `/desk`: empty state, choose **Create couple**.
4. Copy the invite code (e.g. `OAT-7Q`).
5. Open the same URL in a private window or another browser, click **Sign up**, enter a different email.
6. Click magic link, paste invite code in **Join Couple** panel: *partner A's window updates live* with the joined sticky-note (Realtime hook in `PartnerJoinedToast.tsx`).
7. On either window, **Drop pins** on the map. Set max minutes per pin.
8. The deck already holds the 24 seeded demo flats. (With Apify configured, **Manual import** a Rightmove URL and wait ~10s for the single-shot run.)
9. Open `/desk/deck` on both windows side by side. Both swipe right on the same listing.
10. **Match modal fires on both windows in <1s.** This is the socks-off moment.
11. Click into the match room, type notes: the partner's window shows them appear in real time.

---

## 8. Production hardening checklist

- [ ] `NEXT_PUBLIC_SITE_URL` set to the real domain in Vercel
- [ ] Supabase **Authentication → URL Configuration**: Site URL + Redirect URL set to `https://YOUR_DOMAIN`
- [ ] PostHog project created, key in env, EU host (cheaper, GDPR-saner)
- [ ] Sentry project created, DSN in env (or comment out the wiring if you skip it)
- [ ] Mapbox token URL-restricted to the production domain
- [ ] CRON_SECRET set, Vercel Cron protected
- [ ] Apify webhook URLs updated to point at production
- [ ] Custom domain (`flatwhitehunt.com` if available; vercel.app if not)
- [ ] Enable Vercel Analytics + Web Vitals (free)
- [ ] Open the live site on a phone, run through the demo flow before sharing

---

## 9. Troubleshooting

**Magic link goes to localhost in production.** Set Supabase **Site URL** to your prod domain.

**Map doesn't load.** Check `NEXT_PUBLIC_MAPBOX_TOKEN`; check browser console for token-restriction errors.

**No listings show in the deck.** Run `supabase/seed.sql` (step 1.4 above) for 24 demo flats, or use the **Manual Import** panel with a Rightmove URL. Once Apify cron runs (or you set up webhooks), real ones flow in nightly.

**Match modal doesn't fire.** Check the Postgres trigger exists: `select trigger_name from information_schema.triggers where event_object_table = 'swipes';` should return `swipes_match_trigger`. Check Realtime is enabled for the `matches` table: `Database → Replication` in Supabase.

**Real-time partner-joined toast doesn't fire.** Check Realtime is enabled for the `couple_members` table.

---

*This file is maintained alongside the code. If something here is wrong, send a PR.*
