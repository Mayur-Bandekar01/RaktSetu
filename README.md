# RaktSetu: Neighbourhood Emergency & Blood Donor Network

**Problem 08.** When someone needs blood urgently, families end up phoning around and forwarding WhatsApp messages. RaktSetu puts nearby donors, live availability and urgent requests on one fast, phone-first page:

- **Find a donor:** filter by blood group and location instantly, with compatible groups included.
- **Register as a donor** in under a minute, then flip a single switch when you can or can't donate.
- **Post an urgent request** that anyone can copy, share on WhatsApp or call about in one tap.
- **SOS bar** with India's national helplines (112 / 108 / 100 / 101 / 102), always one tap away.

> All sample data is fictional (`is_demo = true`). Phone numbers are fake, and hospitals and blood banks carry made-up names. In a life-threatening emergency, call **112** first.

## Features

| Requirement | Where | What it does |
|---|---|---|
| Blood group + location instant filter | Directory (`#donors`) | Group chips, city select, debounced locality search, "Available now" and "Include compatible donors" switches, sort, live result count, clear filters, skeletons, empty state |
| Donor registration form | `#register` | Inline Zod errors (focus moves to the first one), consent checkbox, 4-digit PIN. A donation in the last 90 days shows an eligibility hint and the donor starts as *Not available*. The new donor is pinned to the top of the directory with a highlight |
| Availability status toggle | "My donor profile" panel + "Manage my availability" | Optimistic switch with rollback on error. This device is recognised by a one-time manage token; any other device uses phone + PIN |
| Urgent request board with copyable contacts | `#requests` | Post form; sorted by urgency, then deadline; colour-coded urgency badges (critical pulses); "posted ago" + countdown; **Copy details** (clipboard API with a textarea fallback), WhatsApp share, Call; **Find matching donors** jumps to the directory with compatible + available filters set; **Mark as fulfilled** only on the device that posted it; Open/Fulfilled tabs; group and city filters |
| Intro + 3D landing | Loading screen, hero | three.js scene: a glossy blood drop, a ring of extruded 3D blood-group letters and drifting red cells. It drops in on load, follows the pointer, and spreads and turns as you scroll. The headline words flip up in 3D, "near you" is extruded lettering, a scroll progress bar runs along the top, and section titles rise in as you scroll. Also a facts ticker, a cursor spotlight on cards, a light sweep on primary buttons, and a header that firms up on scroll |
| Extras | | SOS bar (≥48 px targets), nearby hospitals/blood banks/ambulances per city with Call/Copy/Maps, animated hero stats, how-it-works, donor↔recipient compatibility chart, dark/light theme, "Database not connected" banner with a built-in demo store |

## Architecture

```mermaid
flowchart LR
  subgraph Browser["Browser (phone / desktop)"]
    UI["Next.js page<br/>React 19 · Tailwind · Framer Motion · three.js"]
    SWR["SWR cache<br/>refresh 15 s + on focus"]
    LS[("localStorage<br/>manage tokens only")]
    UI --- SWR
    UI --- LS
  end
  subgraph Server["Next.js server (Route Handlers)"]
    API["/api/* REST<br/>Zod validation · rate limit · JSON errors"]
    SEC["lib/security<br/>scrypt PINs · sha256 tokens"]
    REPO{"lib/repo"}
    MEM[("In-memory demo store<br/>when env is missing")]
    API --> SEC
    API --> REPO
    REPO -.no env.-> MEM
  end
  DB[("Supabase Postgres<br/>RLS on, no public policies")]
  SWR -- "fetch JSON" --> API
  REPO -- "secret key (server-only)" --> DB
```

The browser never talks to Supabase. Every read and write goes through `/api/*`, which uses the secret key on the server. The same Zod schemas (`lib/schemas.ts`) validate forms on the client and requests on the server.

## API

All responses are JSON. Errors look like `{ "error": "message" }`; validation errors add `"fields": { "<field>": "message" }`. POST and PATCH routes are rate-limited to 20 requests per minute per IP per route and return **429** after that. Query params are camelCase. Unknown params are ignored; invalid values return 400.

| Method | Path | Input | Success | Errors |
|---|---|---|---|---|
| GET | `/api/donors` | `?bloodGroup=O-&city=Belagavi&locality=camp&available=true&compatible=true` | `{ donors }` (no hashes, ever) | 400 |
| POST | `/api/donors` | `{ full_name, phone, blood_group, age, city, locality, last_donated_on?, pin, consent: true }` | **201** `{ donor, manageToken }` (token shown once) | 400, 409 duplicate phone |
| POST | `/api/donors/lookup` | `{ phone, pin }` | `{ donor }` | 400, 401 wrong PIN, 429 locked |
| POST | `/api/donors/me` | `{ id, token }` | `{ donor }` (the "My profile" panel) | 400, 404 |
| PATCH | `/api/donors/[id]/availability` | `{ is_available, token }` **or** `{ is_available, phone, pin }` | `{ donor }` | 400, 403, 404, 429 |
| GET | `/api/requests` | `?status=open\|fulfilled&bloodGroup=&city=` | `{ requests }` | 400 |
| POST | `/api/requests` | `{ patient_name, blood_group, units, hospital, city, locality, contact_name, contact_phone, urgency, needed_by, notes? }` | **201** `{ request, manageToken }` | 400 |
| PATCH | `/api/requests/[id]/fulfill` | `{ token }` | `{ request }` | 400, 403, 404, 409 already fulfilled |
| GET | `/api/services` | `?city=` | `{ services }` | 400 |
| GET | `/api/stats` | none | `{ donors, available, openRequests, cities }` | |
| GET | `/api/health` | none | `{ ok: true, db: "connected" \| "not configured" \| "error" }` | |

Phones are Indian mobiles: 10 digits starting 6-9. `+91`, spaces and dashes are normalised away before checking for duplicates. Blood groups are ASCII (`A+ A- B+ B- AB+ AB- O+ O-`). Compatibility rules live in `lib/compatibility.ts`.

## Database schema

`supabase/schema.sql` (safe to re-run) and `supabase/seed.sql`:

| Table | Key columns |
|---|---|
| `donors` | `id uuid`, `full_name`, `phone unique` (checked `^[6-9][0-9]{9}$`), `blood_group` (checked), `city`, `locality`, `age 18-65`, `last_donated_on`, `is_available`, `pin_hash`, `manage_token_hash`, `is_demo`, `created_at`, `updated_at` (trigger) |
| `blood_requests` | `id`, `patient_name`, `blood_group`, `units 1-20`, `hospital`, `city`, `locality`, `contact_name`, `contact_phone`, `urgency critical/high/moderate`, `needed_by`, `notes`, `status open/fulfilled`, `manage_token_hash`, `is_demo`, `created_at`, `fulfilled_at` |
| `services` | `id`, `name`, `type hospital/blood_bank/ambulance`, `city`, `locality`, `phone`, `is_demo` |

Indexes: `donors(blood_group, city)`, `donors(is_available)`, `blood_requests(status, urgency)`, `services(city)`.

The seed is kept small on purpose: 5 donors and 5 blood banks (one of each per city: Belagavi, Hubballi, Dharwad, Bengaluru, Pune) and 5 open requests, so real sign-ups stand out. Every row is `is_demo = true`, every phone is fake (`90000000xx` / `98000000xx`), and every service name is invented ("Lakeview Demo Hospital"…). Every demo donor's PIN is **1234**. `npm run db:seed-sql` regenerates `seed.sql` from `lib/seed-data.ts`, the same data the in-memory store uses.

## Security

- **The secret key stays on the server.** `SUPABASE_URL` / `SUPABASE_SECRET_KEY` have no `NEXT_PUBLIC_` prefix and are read only in `lib/db.ts`, which imports `server-only`. To check, I built with canary values and grepped `.next/static` and `.next/server`: neither value appears anywhere. The client bundle contains only the *names* of the variables, in the "Database not connected" help text.
- **Row Level Security** is enabled on all three tables with **no policies**, and `anon` / `authenticated` have every privilege revoked. The public anon key cannot read or write anything; only the server's secret key can.
- **PINs** are hashed with scrypt (random 16-byte salt) and compared with `timingSafeEqual`. A dummy hash keeps response timing the same when the phone doesn't exist. Five wrong PINs lock that number for 15 minutes.
- **Manage tokens** (24 random bytes, base64url) are returned once and stored in the database only as SHA-256 hashes. The browser keeps its own tokens in `localStorage` so the donor can toggle availability, and so whoever posted a request can mark it fulfilled.
- **Responses never include** `pin_hash` or `manage_token_hash`: the server selects an explicit column list.
- **Every input** is validated with Zod at the API boundary. Malformed JSON returns 400. There is a rate limit on every POST/PATCH. Headers set: `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`.
- **Privacy:** donors explicitly consent to showing their name, phone and locality. Demo contacts show a toast instead of dialling a fake number.
- `.env.local` is git-ignored (`.env*` with `!.env.example`).

## Run it locally

Requires Node 20+ (Windows, macOS and Linux all work; every script is plain `node`).

```bash
npm install
npm run dev          # http://localhost:3000
```

Without a database, the app runs on the built-in sample data and shows a "Database not connected" banner. Changes reset when the server restarts.

### Connect Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. **SQL Editor →** paste and run `supabase/schema.sql`, then `supabase/seed.sql`.
3. **Project Settings → API Keys →** copy the Project URL and a **secret** key (`sb_secret_…`, or the legacy `service_role` key).
4. `cp .env.example .env.local` and fill both values in. Restart `npm run dev`. The banner disappears and `/api/health` reports `"db": "connected"`.

### Checks

```bash
npm run build        # production build (zero errors)
npm run lint
npm run typecheck
npm test             # unit tests: compatibility, PIN hashing, tokens
npm run test:api     # 28 valid/invalid API checks against a running server (default http://localhost:3000)
```

`test:api` writes a few "Smoke Test" rows. Run it against local or demo data, not production.

## Deploy to Vercel

1. Push the repo to GitHub and **Import** it in Vercel (the framework is detected automatically).
2. Under **Settings → Environment Variables**, add `SUPABASE_URL` and `SUPABASE_SECRET_KEY` for Production and Preview. Do **not** add a `NEXT_PUBLIC_` prefix.
3. Deploy, then open `/api/health` and check for `{"ok":true,"db":"connected"}`.

## 2-minute demo script

1. **(0:00) Hero.** The live stats count up. Point out the SOS bar: every button is a real `tel:` link to 112/108/100/101/102.
2. **(0:15) Find a donor.** Tap **O-**, pick **Belagavi**, turn on **Available now** and **Include compatible donors**. The count updates instantly. Type a locality, then **Clear all filters**.
3. **(0:40) Register.** Fill the form with a last-donation date three weeks ago and submit. You'll see the eligibility hint, the new card pinned to the top with "New" and *Not available*, and the **My donor profile** panel.
4. **(1:00) Toggle.** Flip the profile switch to Available; the directory card updates. From another device, use **Manage my availability** with phone `9000000001`, PIN `1234`.
5. **(1:15) Request board.** **Post a request** (Critical, O-, Belagavi). It's slotted by urgency with a countdown. **Copy** shows a "Copied" toast with the full message; **Share** opens WhatsApp.
6. **(1:35) Find matching donors.** Jumps to the directory with the compatible, available donors for that request.
7. **(1:50) Fulfil.** **Mark as fulfilled** appears only on the device that posted the request. Confirm it, then open the **Fulfilled** tab.
8. Bonus: the theme toggle, `/api/health`, and the Supabase table editor (RLS on, all rows `is_demo`).

## Decisions

- **In-memory fallback instead of crashing.** Missing env vars switch `lib/repo` to an in-memory store seeded with the same fictional data, so the app is fully demoable with zero setup. A banner makes it obvious.
- **No accounts.** Donors manage their own record with a one-time token (this device) or phone + 4-digit PIN (any device). That's low friction for stressed users, and it's hashed and rate-limited. A real launch would add OTP verification.
- **Five cities.** City is a fixed list (the seed cities), so filters stay exact; locality is free text with suggestions.
- **The 90-day rule is guidance, not enforcement.** A donor who gave blood in the last 90 days starts as *Not available*, but can switch to Available themselves. The app does not verify medical eligibility.
- **"Needed within" instead of a date-time picker.** Choices are 2 h / 6 h / 12 h / 24 h / 2 days. It's quicker on a phone, and the server still receives and validates an ISO `needed_by`.
- **Requests sort by urgency, then deadline.** A new request lands in its slot with a "New" highlight rather than always on top, so a critical request is never buried.
- **Copy and WhatsApp before Call.** Families coordinate in group chats, so the copied text is a complete, ready-to-forward message.
- **Rate limit and PIN lockout are kept in memory, per server instance.** That's enough for a hackathon. For multi-instance production, move them to Redis/Upstash (marked `shortcut:` in `lib/api.ts`). Client IP is taken from `x-forwarded-for`, which is trustworthy on Vercel but spoofable behind an unknown proxy.
- **The Next dev indicator is disabled** (`devIndicators: false`) because it covered the mobile 112 button.
- **The 3D hero is decoration and never blocks the page.** three.js is loaded with `next/dynamic` (`ssr: false`) in its own chunk after the page is interactive. It is `aria-hidden`, stops rendering when scrolled off-screen, caps the pixel ratio at 2, and falls back to the static hero card if WebGL is unavailable. With *reduce motion* on, it draws a single still frame and the headline and scroll effects are skipped. The intro loading screen (a drop filling with liquid and a letter-by-letter wordmark that collapses into the hero) is kept short on purpose. It waits for fonts and page load but never runs longer than 2.8 s, a timer ends it even in background tabs, and Skip / Esc are always available. It plays once per tab session and never with reduce-motion on (an inline pre-paint script hides it, so it doesn't flash). A CSS failsafe hides it even if JavaScript fails.
- **Fonts.** Headings use Plus Jakarta Sans (a clean geometric sans with tight negative tracking) and body text stays Inter for small-size legibility, both self-hosted by `next/font`. The layout runs edge to edge up to 112rem, and on desktop the 3D scene fills the whole hero with its camera fitted to the free space on the right, so the ring never clips. The 3D letters use three.js's Helvetiker Bold typeface (MgOpen licence, kept in `public/fonts/helvetiker-LICENSE.txt`).
- **Scroll effects use CSS scroll timelines** (`animation-timeline: scroll()/view()`) wherever possible, with no JS. Browsers without support just show the content without the effect.
- **Stretch goals not built.** *Supabase Realtime:* browser subscriptions to `postgres_changes` need an anon `select` policy, which breaks the "RLS with no public policies" rule. Instead, SWR refreshes every 15 s and on focus. *Mock OTP badge:* left out, because a fake "Verified" label would claim a check that never happened.
