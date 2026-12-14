# GULBAHAR

Premium botanical e-commerce for Pakistan — flower seeds, small flowering
plants and gardening accessories, priced in PKR, with Cash on Delivery and
bank transfer, a full Admin panel, team roles, coupons, reviews, guides and
guest order tracking.

## Architecture

```
gulbahar/
├── client/            React + Vite storefront & Admin (separate Vercel project)
├── server/            Node.js + Express REST API (separate Vercel project)
│   ├── api/index.js   Vercel serverless entry (exports the Express app)
│   ├── src/
│   │   ├── app.js         routes, CORS, health, 503-when-unconfigured
│   │   ├── index.js       local dev listener (npm run dev)
│   │   ├── supabase.js    per-request Supabase client (anon key + user JWT)
│   │   ├── middleware/    JWT verification + role checks
│   │   ├── routes/        products, categories, orders, coupons, reviews,
│   │   │                  testimonials, guides, settings, team
│   │   └── lib/stock.js   pure-JS mirror of the SQL stock rule (for tests)
│   └── test/          stock-logic test (npm test, no Supabase needed)
└── supabase/
    ├── schema.sql     tables, RLS policies, atomic order RPCs, triggers
    └── seed.sql       11 categories, 24 demo products, coupon, content
```

**Data & security model.** Supabase (Postgres + Auth) is the database.
Only the **anon (public) key** is used — in the frontend and on the server.
The server forwards each signed-in user's JWT to Supabase, so Row Level
Security decides what every request may read or write, based on the role in
`public.profiles` (`admin` / `editor` / `viewer` / `customer`). There is no
`service_role` key anywhere in this project; never add one to the frontend.

Orders cannot be inserted directly (RLS has no insert policy on `orders`).
The only path is the atomic `place_order()` RPC — see *Stock rule* below.
Coupons and guest tracking are likewise RPC-only, so those tables are never
publicly readable.

## Local development

Prerequisites: Node.js 20+, a Supabase project (below).

```bash
# 1) API server  -> http://localhost:4000
cd server
cp .env.example .env        # fill in SUPABASE_URL + SUPABASE_ANON_KEY
npm install
npm run dev                 # or: npm start
npm test                    # stock-rule test, no Supabase needed

# 2) Client      -> http://localhost:5173
cd ../client
cp .env.example .env        # fill in the VITE_ vars (see below)
npm install
npm run dev
```

Check the API: `GET http://localhost:4000/api/health`
→ `{ "ok": true, "configured": true, ... }`.

## Supabase setup

1. Create a project at [supabase.com](https://supabase.com) (free tier is fine).
2. Open **SQL Editor → New query**, paste all of `supabase/schema.sql`, Run.
3. New query again, paste all of `supabase/seed.sql`, Run.
   (Both files are idempotent — safe to re-run; seed uses fixed slugs with
   `ON CONFLICT DO NOTHING`.)
4. Go to **Project Settings → API** and copy:
   - **Project URL** → `SUPABASE_URL` / `VITE_SUPABASE_URL`
   - **anon public key** → `SUPABASE_ANON_KEY` / `VITE_SUPABASE_ANON_KEY`

   ⚠️ **Never** copy the `service_role` key into the frontend, the server
   `.env`, or git. It bypasses all Row Level Security. This project does
   not need it.
5. In **Authentication → Providers**, keep Email enabled. If you want
   customers to sign in immediately without email confirmation while
   testing, turn off "Confirm email" under Authentication → Settings.

### Make yourself the first admin

1. Sign up once through the storefront (or Supabase → Authentication → Users
   → Add user) with your Gmail. A `profiles` row is created automatically
   with role `customer`.
2. In the SQL Editor run, with your email:

   ```sql
   update public.profiles set role = 'admin'
   where email = 'you@gmail.com';
   ```

3. Sign in again — the Admin panel is now yours. From **Admin → Team &
   Roles** you can invite other Gmail addresses as Admin / Editor / Viewer:
   if they already have an account the role applies immediately; if not,
   the invite is stored and applied automatically when they sign up with
   that exact Gmail (no invite email is sent — just tell them to sign up).

## Environment variables

| Variable | Where | Value |
|---|---|---|
| `VITE_SUPABASE_URL` | client `.env` / Vercel client project | Supabase Project URL |
| `VITE_SUPABASE_ANON_KEY` | client | Supabase **anon** key |
| `VITE_API_URL` | client | API base, e.g. `http://localhost:4000` locally, your server Vercel URL in production |
| `SUPABASE_URL` | server `.env` / Vercel server project | Same Project URL |
| `SUPABASE_ANON_KEY` | server | Same **anon** key (never `service_role`) |
| `CORS_ORIGINS` | server | Comma-separated client origins, e.g. `http://localhost:5173,https://your-client.vercel.app` |
| `PORT` | server (local only) | Default `4000`; Vercel ignores it |

## API summary

Public: `GET /api/health`, `GET /api/products` (`category`, `search`,
`sort=price_asc|price_desc|newest|rating|name`, `best_seller`),
`GET /api/products/:id-or-slug`, `GET /api/categories`,
`POST /api/orders`, `POST /api/orders/track` (order number + phone),
`POST /api/coupons/validate`, `GET/POST /api/reviews`,
`GET /api/testimonials`, `GET /api/guides`, `GET /api/settings`.

Signed-in: `GET /api/me`, `GET /api/orders/mine`,
`POST /api/orders/:id/cancel`.

Admin/Editor: product, category, guide, testimonial create/edit;
review moderation. Admin only: deletes, order list + status changes,
coupons CRUD, settings, team invites/roles. Viewer: read-only admin data.

If the Supabase env vars are missing, every route except `/api/health`
returns `503 { "error": "Supabase not configured" }`, and health reports
`"configured": false` — that is the signal to fill in the `.env` files.

## Stock rule (exact)

Enforced atomically in Postgres by `place_order()` — product rows are
locked `FOR UPDATE`, stock is validated and deducted, totals are computed
from database prices, and the order is inserted, all in one transaction.
Any failure rolls everything back; there is no read-then-write stock logic
in JavaScript.

- Stock **5** → order **3** ✅ (2 left) → order **3** ❌ refused
  (`409 INSUFFICIENT_STOCK`, available = 2) → order **2** ✅ (0 left) →
  order **1** ❌ refused.
- Products with **Unlimited orders** on (Admin → product form) are exempt:
  no stock limit, no deduction, never sold out.
- Cancelling an order (`cancel_order()`) restores stock exactly once —
  cancelling twice is a no-op. Delivered orders cannot be cancelled.
- Delivery is **Rs 350**, free when subtotal − discount ≥ **Rs 5,000**.
  Coupons are % off the subtotal (e.g. `WELCOME10` = 10% off, min Rs 2,000).

`cd server && npm test` runs the same sequence against a pure-JS mirror of
the rule (`server/src/lib/stock.js`) — no Supabase needed.

## Push to GitHub

```bash
cd gulbahar
git init
git add .
git commit -m "GULBAHAR store: client, server, Supabase schema"
git branch -M main
git remote add origin https://github.com/<your-username>/gulbahar.git
git push -u origin main
```

`.gitignore` already excludes `node_modules`, `dist`, `.env*` (except the
`.env.example` templates) and `.vercel`. Double-check no real keys are in
the commit before pushing.

## Deploy on Vercel (two projects, one repo)

1. **Server project:** Vercel → Add New Project → import the repo →
   **Root Directory: `server`**. Framework preset: Other (the included
   `vercel.json` routes everything to `api/index.js`). Add env vars
   `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `CORS_ORIGINS` (your client URL).
   Deploy, then open `https://<server>.vercel.app/api/health`.
2. **Client project:** Add New Project → same repo →
   **Root Directory: `client`**. Framework preset: Vite. Add env vars
   `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_API_URL` set to
   the server project's URL. Deploy.
3. Back in the server project, make sure `CORS_ORIGINS` includes the final
   client domain, and redeploy the server if you changed it.

## Demo mode note

Until Supabase env vars are set, the API reports `configured: false` and
returns 503s, and the client runs on its built-in demo catalogue so the
design can be reviewed end-to-end (including a simulated Admin). Demo data
is not saved anywhere. The moment real keys are in place and `schema.sql` +
`seed.sql` have been run, the same screens read and write live data —
replace the 24 demo products, testimonials and guides from the Admin panel,
and set your real contact details, bank details and announcement under
Admin → Settings.
