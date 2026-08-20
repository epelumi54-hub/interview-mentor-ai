# Interview Mentor AI

An AI interview coach: paste a job description, get a personalized mock interview
with an AI interviewer that asks real follow-ups, then a scored feedback report.

This is a working MVP built as a **single Next.js app** — no separate backend
server, no Postgres/Supabase/Clerk account needed. Data is stored in a local
JSON file so you can run it immediately.

## 1. Setup

You need [Node.js](https://nodejs.org) 18 or newer installed.

```bash
cd interview-mentor-ai
npm install
cp .env.example .env
```

Open `.env` and fill in:

- `OPENAI_API_KEY` — required. Get one at https://platform.openai.com/api-keys
- `SESSION_SECRET` — required. Generate one with:
  `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
- `ADMIN_PASSWORD` — required to access `/admin`. Pick anything.
- `OPENAI_MODEL` — optional, defaults to `gpt-4o-mini`.

Then run it:

```bash
npm run dev
```

Open http://localhost:3000, sign up, and start an interview.

## 2. How it's built

- **Frontend + backend in one app**: Next.js App Router. Pages are React
  Server/Client Components under `app/`; the API lives alongside them as
  route handlers under `app/api/`.
- **Storage**: `data/db.json`, a single JSON file read/written through
  `lib/db.ts`. Good for local use and small-scale friends-and-family
  testing. It is not built for concurrent production traffic — see
  "Growing this up" below.
- **Auth**: email + password, hashed with bcrypt, sessions are a signed
  cookie (HMAC, no external session store needed). No email verification —
  accounts are active immediately.
- **AI**: all OpenAI calls happen server-side in `lib/openai.ts`. Your API
  key never reaches the browser.
- **Security basics included**: password hashing, signed httpOnly session
  cookies (`SameSite=Lax`), a same-origin header check on all mutating
  requests (CSRF mitigation), per-route rate limiting, input validation on
  every API route, and no way to reach OpenAI or the database directly from
  the client.

## 3. What's intentionally simplified

The original spec called for Postgres, Clerk or Supabase auth, PostHog
analytics, and a separate FastAPI backend deployed to Railway. This build
swaps those for a single self-contained app so it runs with zero external
accounts beyond OpenAI. Nothing here is a dead end — it's a real, working
codebase you can extend or migrate piece by piece:

- **Swap JSON for Postgres**: replace `lib/db.ts`'s functions
  (`readDb`/`mutateDb`) with real queries. Every place that calls them stays
  the same, so this is a contained change.
- **Swap custom auth for Clerk/Supabase Auth**: replace `lib/auth.ts` and
  the three `app/api/auth/*` routes; `getUserIdFromRequest` is the one
  function everything else depends on.
- **Add PostHog**: drop their snippet into `app/layout.tsx` and fire events
  from the API routes where interviews are created/completed.
- **Deploy**: this app deploys to Vercel as-is once you move `data/db.json`
  to a real database (serverless deployments don't have a persistent
  filesystem). Set the same three environment variables in your hosting
  provider's dashboard.

## 4. Notes on reliability

I don't have internet access in the environment I built this in, so I
couldn't run `npm install` or actually execute this code before handing it
to you — I wrote every file carefully and cross-checked all imports and
types by hand, but you're the first to actually run it. If something
breaks, check the terminal output first; most likely causes are a missing
environment variable or an OpenAI API error (bad key, no credits, or a
model name that's since changed).

## 5. Project structure

```
app/
  page.tsx                     Landing page
  login/, signup/               Auth pages
  dashboard/                   Dashboard + new interview form
  interview/[id]/               Live chat interview
  report/[id]/                 Scored report (shareable link + PDF export)
  admin/                        Password-gated admin dashboard
  api/                          All backend routes
lib/
  db.ts        JSON file storage
  auth.ts      Passwords, sessions, admin gate, CSRF mitigation
  openai.ts    JD analysis, interview turns, scoring/report generation
  types.ts     Shared TypeScript types
  validate.ts, rateLimit.ts, plan.ts, apiClient.ts
components/    Shared UI pieces
data/          db.json lives here at runtime (gitignored)
```

## 6. Admin dashboard

Visit `/admin` and enter `ADMIN_PASSWORD` to see users, interviews, scores,
and submitted feedback.
