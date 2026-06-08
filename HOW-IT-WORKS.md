# How FlatWhiteHunt Works — the 101

> A plain-English explainer of every piece of tech under FlatWhiteHunt v2. No jargon. No assumed knowledge. If something's still confusing, that's a documentation bug — open an issue.

---

## The whole thing in five sentences

When you visit `flatwhitehunt.com`, your phone or laptop asks Vercel for the page. Vercel runs a small program (Next.js) that builds the HTML, asks Supabase whether you're signed in, and renders the right view. When you swipe a card, that swipe gets saved to a Postgres database (running inside Supabase). The database has a tiny rule attached: if both partners have right-swiped on the same flat, create a match. Realtime (also Supabase) tells both phones immediately, and a match modal pops up at the same time.

That's it. Everything else is detail.

---

## The cast of characters

```
        YOU                            YOUR PARTNER
         │                                  │
         ▼                                  ▼
┌────────────────────────────────────────────────────┐
│                       VERCEL                       │
│  (the place that hosts the app, runs Next.js)      │
└──────────────────────┬─────────────────────────────┘
                       │
                       ▼
┌────────────────────────────────────────────────────┐
│                     SUPABASE                       │
│  ┌─────────────┐  ┌──────────┐  ┌────────────┐    │
│  │  Postgres   │  │   Auth   │  │  Realtime  │    │
│  │ (database)  │  │ (logins) │  │ (live ping)│    │
│  └─────────────┘  └──────────┘  └────────────┘    │
└────────────────────────────────────────────────────┘
                       │
                       ▼
┌──────────┐  ┌──────────┐  ┌─────────────┐
│  Mapbox  │  │  Apify   │  │ TravelTime  │
│  (maps)  │  │(scrapers)│  │ (commutes)  │
└──────────┘  └──────────┘  └─────────────┘
```

Six things to learn. Most of them are just "a service we pay (or don't) to do one specific thing for us." Below, each in turn.

---

## 1. Vercel — the landlord

**Plain English:** Vercel is the company we pay (free tier so far, £0) to host the website. When someone visits `flatwhitehunt.com`, Vercel's computers serve them the app.

**Sport analogy:** Vercel is the stadium. The stadium doesn't play hockey. It just makes sure that when fans turn up, the lights are on, the pitch is mowed, and the scoreboard works.

**What Vercel actually does for us:**

- **Hosting the site.** Every time someone visits a URL, Vercel sends them the page. Fast, anywhere in the world (it has servers in Frankfurt, London, Sydney, etc.).
- **Building the site.** When we push code to GitHub, Vercel automatically takes the new code, runs it through a build process (which converts our files into optimised JavaScript and HTML), and goes live in about 60 seconds. We never have to "deploy" by hand.
- **Cron jobs.** Vercel can run a piece of our code on a schedule. We use this to trigger the daily scrape (`/api/cron/scrape`). Once a day at 6am UTC, Vercel pings that URL, and our scraper fans out to Apify.
- **Environment variables.** All the secret keys (Supabase password, Apify token, etc.) live inside Vercel's secure storage. We never put them in the code.

**Why Vercel and not the alternatives?**
The framework we use (Next.js) is made by Vercel. It works perfectly with Vercel and only acceptably with Netlify, Cloudflare, AWS, etc. Less friction, faster deploys.

**What Hugo never has to do:** SSH into a server. Manage Linux. Patch security updates. Worry about traffic spikes.

---

## 2. Supabase — the back office

**Plain English:** Supabase is *three* things in one bundle: a database, a login system, and a real-time messenger. Think of it as the back office of a charity: one set of filing cabinets, one front desk that checks who you are, and one walkie-talkie network so staff can ping each other live.

It's open source. We can self-host it eventually if we want, but for now we use their hosted version (free tier, will start paying when we have ~100 users).

### 2a. The database (Postgres)

**Plain English:** A database is a glorified spreadsheet that's good at concurrent edits, fast lookup, and not losing data when the power goes out.

We use **Postgres**, the most well-respected open-source database in the world. It's been around since 1986. Banks run on it. NASA runs on it. The thing is genuinely battle-tested.

In our database, we have 12 tables. Each table is one type of thing:

| Table | What it stores |
|---|---|
| `profiles` | One row per user (you, your partner, anyone who signs up) |
| `couples` | One row per couple (e.g. "Hugo + Holly", with their invite code) |
| `couple_members` | Two rows per couple — one for each partner — linking them |
| `pins` | One row per pin you drop on the map (work, gym, mum's house) |
| `criteria` | One row per couple — your bedrooms / max rent / etc. |
| `listings` | One row per flat we know about (deduplicated across platforms) |
| `listing_sources` | One row per "this flat appeared on Rightmove URL X" |
| `listing_pin_times` | Cached travel time from a listing to one of your pins (for the commute filter, next phase) |
| `swipes` | One row every time you swipe |
| `matches` | One row when both of you swiped right on the same flat |
| `match_notes` | One row per note you write inside a match room |
| `scrape_runs` | One row per time the scraper ran — observability |

Each row has columns. So `profiles` has columns for `id`, `email`, `display_name`. Each row in `swipes` has columns for `couple_id`, `user_id`, `listing_id`, `direction` (left, right, super), `created_at`.

**The database is the source of truth.** If the website caught fire tomorrow but the database survived, we could rebuild everything in a weekend. If the database died but the website was fine, we'd have nothing.

### 2b. Triggers — the rule of both right-swipes

The smartest thing in our database isn't a table, it's a *trigger*. A trigger is a little robot that watches a table and runs whenever something happens.

We have one: `try_create_match`. Every single time a new row gets inserted into the `swipes` table, the trigger fires and asks:

1. Was this swipe a left-swipe? If yes, do nothing.
2. Otherwise, look at the same listing — has the other partner also right-swiped on it?
3. If yes, insert a row into the `matches` table.

This is why the match feature works even if one of you is offline. The match logic doesn't live in your phone. It lives in the database. The phone is just a window onto the database.

### 2c. Auth — the bouncer

**Plain English:** Supabase has a built-in login system. We don't write password code, we don't store passwords, we don't worry about hashing or "forgot my password" flows. Supabase handles all of it.

We picked **magic links** as our login method. (More on these in §3.)

When you sign up, Supabase creates a row in its private `auth.users` table. There's a trigger that copies basic info (email, name) into our public `profiles` table so our app can use it.

### 2d. Realtime — the walkie-talkie

**Plain English:** When something changes in the database, Supabase can shout about it to anyone listening. Our app listens.

This is what powers the live "partner joined" sticky-note toast and the "It's a match!" modal that pops up on both phones simultaneously.

The technology underneath this is called **WebSockets** — a way for a server to push messages to a phone *without* the phone having to ask "anything new?" every second. Imagine the difference between you texting "anything new?" to a mate every minute, vs. them just calling you when there's news. WebSockets is the call.

### 2e. Row Level Security — the privacy guard

Supabase has a feature called **RLS** (Row Level Security). It's a way of writing rules like:

> "A user can only see rows in the `swipes` table where the row's `couple_id` matches a couple they're a member of."

We've written about a dozen of these rules. They mean that even if someone *tried* to read another couple's swipes by hacking our app, the database itself would refuse. The privacy boundary lives in the database, not in our app code (which would be more fragile).

This is the cleanest, safest way to handle multi-tenant SaaS data, and it's why people use Supabase rather than building auth themselves.

---

## 3. Magic links — login without passwords

**Plain English:** Instead of you remembering a password, we email you a one-time link. You click it. You're in.

**Why?** Passwords are a disaster. Users forget them. Users reuse them. Storing them safely is a whole engineering discipline. Half the data breaches you read about are companies losing password databases.

Magic links sidestep all of this:
- Nothing to forget.
- Nothing to lose to a database breach (we don't have passwords to lose).
- Email is already secure if your email is secure (and you're already logged into your email everywhere).

### How it works behind the scenes

```
1. You type your email and hit "Send me the magic link"
   ┌─────────┐
   │  YOU    │
   └────┬────┘
        │ POST /auth/login (email)
        ▼
   ┌─────────────────────────┐
   │  Supabase Auth          │
   │  • generates a token    │ (a 64-char random string)
   │  • saves it to its db   │ (with your email + expiry)
   │  • emails it to you     │
   └─────────────────────────┘

2. Your inbox gets a link like
   https://flatwhitehunt.com/auth/callback?code=eyJhbG...

3. You click it. Your browser hits our /auth/callback route.

4. Our server takes the code, sends it back to Supabase:
   "Is eyJhbG... a real, unexpired login token?"

5. Supabase checks its own table. If yes, it issues you a session cookie.

6. Your browser keeps that cookie. Every future request shows the cookie.
   Supabase trusts the cookie until it expires (usually 1 hour).

7. The session refreshes silently in the background as you use the app.
```

The token in step 2 is **single-use** and **expires in 1 hour**. Even if someone screenshots your inbox, the link is dead a moment after you use it.

The cookie in step 6 is `httpOnly` (JavaScript on the page can't read it, only the server can) and `secure` (only sent over HTTPS). All standard stuff that Supabase handles for us.

---

## 4. The pin map — Mapbox

**Plain English:** Mapbox sells maps. We pay them (free tier so far) for a key, and they let us show maps on our site with our own design choices.

**Why not Google Maps?** Two reasons:
- Mapbox is much prettier and lets us customise the map style. The dark theme matches our site.
- Mapbox is cheaper at scale. Google charges $7 per 1,000 map loads above the free tier; Mapbox is more like $5 per 50,000.

**What Mapbox does for us:**

1. **Tiles.** A map is made of thousands of little square images called "tiles," each showing a chunk of the world at a particular zoom level. Mapbox stores all these tiles and serves them to your browser as you scroll/zoom. We pay them per tile served.
2. **Geocoding.** When the scraper finds a flat with an address but no lat/lng coordinates, we ask Mapbox: "What's the lat/lng for '123 Acacia Avenue, N1'?" It tells us. We cache the result so we don't ask twice.
3. **The library.** Mapbox publishes a JavaScript library called `mapbox-gl-js`. It runs in your browser and handles all the panning, zooming, marker dragging, and so on.

### The pin-dropping flow

```
Hugo opens /desk/setup/pins
       │
       ▼
┌─────────────────────────────┐
│  Browser loads Mapbox tiles │ (paid for by us)
└──────────────┬──────────────┘
               │
               ▼
Hugo clicks somewhere on the map
       │
       ▼
Our code grabs the click coordinates (lat, lng)
       │
       ▼
Hugo types "Hugo's office", picks "Public Transport", "30 min max"
       │
       ▼
Server action `addPin()` runs
       │
       ▼
Inserts a row into the `pins` table in Postgres
       │
       ▼
The page refreshes. New marker shows up on the map.
```

That's it. No fancy AI. Just save the coordinates and re-render markers.

### Isochrones — TravelTime API

We use a separate company called **TravelTime** for one specific thing: drawing the "everywhere reachable in 30 minutes by tube" blob around a pin.

Why a separate company? Because Mapbox's version of this only knows about driving. Driving distance is a useless metric for London (75% of London commutes are on public transport). TravelTime knows about every tube station, bus route, and walking shortcut. It's the right tool.

When we ask TravelTime "everywhere within 30 min from here on transit," they return a polygon (a shape with lots of points). We draw that shape on the map. Filtering listings by "is the listing's lat/lng inside this polygon?" is how we'll filter the deck by commute (next phase).

---

## 5. Apify — the scrapers

**Plain English:** Apify is a marketplace of pre-built web scrapers. Someone wrote a script that visits Rightmove, pretends to be a browser, extracts every listing in a search, and gives us the data as JSON. We pay Apify a few pence per scrape to run their script on their servers.

**Why pay rather than write our own?** Two reasons:
- They handle the scraping infrastructure (proxies, captchas, rate limits, retries).
- They keep the script up to date when Rightmove changes their HTML. If we wrote our own, we'd be the one fixing the script every six weeks.

We use three actors (the Apify word for "one specific scraper script"):
- `epctex/rightmove-scraper` — Rightmove
- `azzouzana/zoopla-co-uk-scraper` — Zoopla
- A custom one for OpenRent (none of the public ones were good enough)

### The scrape flow

```
Vercel Cron fires at 06:00 UTC
       │
       ▼
GET /api/cron/scrape   (our endpoint)
       │
       ▼
For each source (Rightmove, Zoopla, OpenRent):
       │
       ▼
Start an Apify run via their API
("scrape this bounding box, max 500 listings")
       │
       ▼
Save the run ID to our `scrape_runs` table
       │
       ▼
RETURN. The run continues on Apify's servers.
       │
       │  (a few minutes later, when Apify finishes)
       ▼
Apify POSTs to /api/apify/webhook
("hey, run xyz finished, here's the dataset id")
       │
       ▼
Our webhook fetches all the items from the dataset.
For each item:
  • normalise (different platforms have different field names)
  • compute the dedup_key
  • upsert into `listings` table (insert or update)
  • record source URL in `listing_sources`
```

The dedup_key is the smart bit. The same flat shows up on Rightmove at £2,400 and on Zoopla at £2,395 (because of agent margin games). We round the price to the nearest £25, combine it with postcode + bedroom count + first 60 chars of address, and that becomes the unique key. Same flat on three platforms collapses into one card with three "open on..." links.

---

## 6. The website itself — Next.js + React + Tailwind

These three things sit *inside* Vercel. Once Vercel hands the request to our app, these three are what render the actual web page.

### Next.js — the framework

**Plain English:** Next.js is a recipe for building websites. It tells us where to put files, how to handle URLs, how to load data, how to handle forms. We follow the recipe and we get a fast, modern website without inventing anything.

The recipe is opinionated. Files in `app/page.tsx` become the home page. `app/desk/page.tsx` becomes `/desk`. `app/desk/matches/[id]/page.tsx` becomes `/desk/matches/anything`.

There are two flavours of pages in Next.js:
- **Server Components** — code that runs on Vercel's servers, sees secrets, talks to Supabase, then sends a finished HTML page to your phone. Fast, secure.
- **Client Components** — code that runs in your browser. Needed when you want interactivity: dragging a swipe card, clicking a map.

Files marked `"use client"` at the top are Client Components. The rest are Server Components.

### React — the UI building blocks

**Plain English:** React is the system for building reusable UI pieces and keeping them in sync with data. Every visual thing you see (a button, a window, a swipe card) is a "component." Components can contain other components.

Built-in to Next.js. Maintained by Meta (Facebook). Used by half the internet.

### Tailwind — the design system

**Plain English:** Tailwind is a utility-first way of writing CSS. Instead of giving each thing a custom name, we compose visuals from small predefined classes.

Old-school CSS:
```html
<button class="login-button">Sign in</button>
<style>
  .login-button {
    padding: 10px 20px;
    background: #FFB347;
    color: #16132A;
    border-radius: 0;
  }
</style>
```

Tailwind:
```html
<button class="px-5 py-2.5 bg-warm-amber text-deep-indigo">Sign in</button>
```

Why bother? You stop inventing names. Designers and devs talk in the same vocabulary. Across 80 files, every "spacing 2.5" looks identical because it's literally the same class.

We've extended Tailwind with our brand colours (`warm-amber`, `deep-indigo`, `coral`, `sky`, `mint`, `cream`) so they show up like any other class. See `app/globals.css` for the palette definition.

### TypeScript — the safety net

**Plain English:** TypeScript is JavaScript with type-checking added. We declare what shape data is supposed to have ("a Pin has a label that's a string, a lat that's a number, etc.") and the compiler complains if we ever pass the wrong shape.

This catches about 30% of bugs at write-time. It's the difference between "let's hope this works" and "if I run `npm run typecheck` and it's clean, this won't crash at runtime."

---

## 7. PostHog + Sentry — the observability layer

These are optional. They're for *us* to understand the app, not for users.

- **PostHog** records what users do (anonymously) so we can answer questions like "what % of people who sign up actually pair with a partner?". It also has Session Replay, which lets us watch (with permission) someone's actual screen recording when they do something confusing.

- **Sentry** catches errors when they happen and emails us. So if something breaks for a user at 3am, we know about it before they email to complain.

Both have generous free tiers. We've wired the env vars but not turned them on yet — that's a "before we share with strangers" task.

---

## How a single swipe travels through the system

Let's trace one swipe end-to-end. This is the test that "I get it."

```
Hugo (on phone)             Browser (Hugo)              Vercel (server)         Supabase (Postgres)        Browser (Holly)
    │                           │                            │                          │                        │
    │ swipes right ──────────►  │                            │                          │                        │
    │                           │                            │                          │                        │
    │                           │ POST /api/swipe ─────►     │                          │                        │
    │                           │ (listing_id, direction)    │                          │                        │
    │                           │                            │                          │                        │
    │                           │                            │ INSERT INTO swipes ───►  │                        │
    │                           │                            │                          │                        │
    │                           │                            │                          │ TRIGGER fires:         │
    │                           │                            │                          │ "did partner also      │
    │                           │                            │                          │  right-swipe?"         │
    │                           │                            │                          │                        │
    │                           │                            │                          │ if yes:                │
    │                           │                            │                          │ INSERT INTO matches    │
    │                           │                            │                          │                        │
    │                           │                            │                          │ Realtime broadcasts:   │
    │                           │                            │                          │ "match_created"───────►│
    │                           │                            │                          │                        │
    │                           │                            │                          │ ◄─────── Hugo's        │
    │                           │                            │                          │          browser also  │
    │                           │                            │                          │          gets the      │
    │                           │                            │                          │          broadcast     │
    │                           │                            │                          │                        │
    │                           │ MatchListener fires ◄──────┼──────────────────────────┘                        │
    │                           │                            │                          ┌─────────────────────►  │
    │                           │ Modal renders              │                          │                       Modal renders
    │                           │                            │                          │                        │
    │ MATCH MODAL POPS UP ◄─────┘                            │                          │                       MATCH MODAL POPS UP
```

Every box is a real piece in our codebase:
- `Hugo's browser` — `components/deck/SwipeCard.tsx`
- `POST /api/swipe` — actually a server action `recordSwipe()` in `lib/actions/listings.ts`
- `Postgres trigger` — `try_create_match()` in `supabase/migrations/20260510000000_initial.sql`
- `MatchListener` — `components/deck/MatchListener.tsx`
- `Match modal` — `components/deck/MatchModal.tsx`

When a friend asks "how did you build the live match thing?" — that diagram is the answer.

---

## What I should look at as I click around

Things to notice (these are the "details that matter" you'd otherwise miss):

1. **The brand palette is consistent.** Warm amber, deep indigo, coral, sky, mint. Every button, every window, every sticker uses one of these. Compare with your old `index.html` — same colours, deliberately. Continuity.
2. **Every "window" has the right OS-style chrome.** White inset bevel on top-left, dark on bottom-right. Three little buttons in the top-right that don't do anything because Win-3.1 buttons didn't either.
3. **Microcopy.** "Sign up — free (it has to be, we're broke)" instead of "Get started." "Legally-required cookie banner" instead of "We value your privacy." This is the brand voice doing real work — every line of copy carries information AND personality.
4. **Pidgey, the mascot.** Shows up in 4 different moods: neutral, judging, tired, match. Look for them in the 404 page (tired), the error boundary (judging), the match modal (match), and the home hero (neutral). Same SVG, four `mood` props.
5. **Sticky notes.** Rotated -2°, 3°, -3°, etc. Different colours. Always carrying real info, not decoration.
6. **The Konami code.** `↑↑↓↓←→←→ba` on any page. Try it.

---

## What's the "right amount" of tech?

A reasonable question: did we use too much? Could we have built this with less?

Honestly, *no*. Here's why each piece earns its keep:

- **Vercel** — needed because we're shipping a React/Next.js app and Vercel is where Next.js lives. No alternative gets us deploys this fast.
- **Supabase** — replaces ~6 things we'd otherwise build ourselves (database, auth, realtime, file storage, RLS, admin dashboard). Saves months.
- **Postgres** — the database underneath Supabase. Industry standard. Boring in the best sense.
- **Magic links** — simplest auth that doesn't compromise security. No password drama.
- **Mapbox** — couldn't ship the pin-dropping experience without a real map provider. Free tier covers v1.
- **TravelTime** — the only API that does *transit* isochrones for London accurately. The whole point of "filter by commute" needs this.
- **Apify** — running our own scrapers would be a full-time job because the websites change. Pay 5p per scrape, sleep at night.
- **Tailwind** — saves about 50% of CSS we'd otherwise hand-write.
- **TypeScript** — catches bugs before they hit users.
- **PostHog + Sentry** — the moment a real user complains "it's broken," we want to know what they actually did.

Every piece is doing real work. Nothing's there for fashion.

---

## What still needs to happen for production

In rough priority order:

1. **Sign up for Supabase, Mapbox, Apify, TravelTime, PostHog, Sentry.** All free to start. Walk through `DEPLOY.md` step by step.
2. **Run the database migration** in Supabase's SQL editor (one paste).
3. **Plug env vars into Vercel.** Each service gives you keys; you paste them into Vercel's project settings.
4. **First deploy.** Vercel auto-deploys from the merged PR. Visit the URL.
5. **Buy a domain.** `flatwhitehunt.com` if available, else `.app` or `.co.uk`. About £10/yr. Vercel will hook it up in 2 minutes.
6. **Test the demo flow** — see PR description, step by step.
7. **Share with one technical friend** for a sock-blowing session. Get their actual reaction. Note the questions they ask.
8. **Iterate.**

---

## When you're chatting with the friend

If they ask things, you can hand them this section:

- **"How are you handling auth?"** — Magic links via Supabase. No passwords stored.
- **"What's your database?"** — Postgres on Supabase. RLS for multi-tenant security.
- **"How does the realtime match work?"** — Postgres trigger detects mutual right-swipes; Supabase Realtime broadcasts on a per-couple channel; both clients have a listener that pops the modal.
- **"Where are you running scrapers?"** — Apify (paid actors). Vercel Cron triggers a fan-out daily. Apify webhook posts back when done; we normalise + dedup + upsert.
- **"How are you doing isochrones?"** — TravelTime API for transit. Mapbox isochrones don't include public transport.
- **"What's the cost at scale?"** — Free tier covers <100 couples. ~£25/mo around 1k couples (mostly Apify and Mapbox). ~£200/mo at 10k couples. Scrape scope is the main lever.
- **"Why Next.js over X?"** — Server Components handle the auth-aware initial render in one round trip. Plus great Vercel integration.

---

*Updated 2026-05-10. If something here is wrong or unclear, that's a documentation bug. Open an issue or just text me.*
