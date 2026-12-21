# Mum's Caribbean & English Cuisine — Online Ordering

Full-stack ordering site for Mum's Caribbean & English Cuisine (Harlesden +
Harrow Road, NW10, London): menu browsing with Small/Medium/Large sizing,
cart + Stripe Checkout, order status tracking, a customer loyalty program,
and an owner-facing menu builder admin dashboard.

## Stack

- **Frontend/backend:** Next.js 16 (App Router), deployed as a single
  Cloudflare Worker via [`@opennextjs/cloudflare`](https://opennext.js.org/cloudflare)
- **Database:** Cloudflare D1 (SQLite) via [Drizzle ORM](https://orm.drizzle.team/)
- **Payments:** Stripe Checkout
- **Images:** Cloudflare R2 (served through `/api/images/[...key]`)
- **Auth:** hand-rolled session-cookie auth (PBKDF2 via Web Crypto + a
  hashed session token in D1) — the `lucia` package itself is deprecated,
  so this follows the same pattern its own migration guide recommends
  instead of pulling in a dead dependency

## Project structure

```
src/db/schema.ts          Drizzle schema — the source of truth for D1 tables
migrations/                Generated SQL migrations (drizzle-kit)
scripts/seed.sql           Real menu data (Uber Eats prices as of the spec),
                            fully editable afterwards from /admin/menu
src/lib/                   Auth, cart, orders/pricing, loyalty, Stripe helpers
src/app/                   Pages + API routes (App Router)
src/app/admin/(protected)  Menu builder + order dashboard (session-gated)
src/components/            Shared UI (cart, header/footer, menu cards, admin)
```

## Data model

- `categories` / `items` / `item_variants` (Small/Medium/Large) /
  `item_modifiers` (rice choice, spice level, extra gravy, protein choice,
  etc.) — all editable from `/admin/menu`. **All prices are placeholders**
  anchored to the client's current flat prices (Medium = today's price) —
  update them once real ingredient costs are confirmed.
- `orders` / `order_items` — `pickup_location` is `"Harlesden"` or
  `"Harrow Road"`; `status` moves `pending → preparing → ready → collected`
  (plus an internal `awaiting_payment` state before Stripe confirms
  payment, and `cancelled`).
- `customers` / `admin_users` / `sessions` — auth.
- `loyalty_transactions` — 1 point per £1 spent, credited only when an
  order is marked **collected**; 100 points = £5 off, redeemable in blocks
  of 100 on orders of £15+ (see `src/lib/loyalty.ts`).

## Menu IA

"Sides" is deliberately split into two separate categories/nav tabs, not a
client-side filter of one category:

- **Quick Sides** (£1.50–£5): salad, coleslaw, plantain, patties, dumplings
- **Light Meals** (£7.50+): rice & peas, mac & cheese, steam veg — framed as
  "full portions, great on their own or to share"

## Local development

```bash
npm install
cp .dev.vars.example .dev.vars   # fill in Stripe test keys + a setup key
npm run db:migrate:local         # creates the local D1 schema
npm run db:seed:local            # loads the real menu data
npm run dev
```

Then visit `http://localhost:3000`:

1. Go to `/admin/setup` and create the first admin account (needs the
   `ADMIN_SETUP_KEY` from `.dev.vars`). This route always 403s once an
   admin account exists.
2. `/admin/menu` — edit categories/items/prices/sizes/modifiers, upload
   photos.
3. `/admin/orders` — move orders through pending → preparing → ready →
   collected.
4. `/menu` — customer-facing ordering flow. `/account/register` to test
   the loyalty program.

Stripe webhooks aren't required for local testing — the order confirmation
page (`/orders/[id]`) reconciles payment status directly with Stripe as a
fallback if the webhook hasn't landed yet. To test webhooks for real, run
`stripe listen --forward-to localhost:3000/api/webhooks/stripe` and put the
printed `whsec_...` into `.dev.vars`.

## Deploying to Cloudflare

```bash
npx wrangler login
npx wrangler d1 create mums-caribbean-takeaway-db   # copy the database_id into wrangler.jsonc
npx wrangler r2 bucket create mums-caribbean-takeaway-images

npm run db:migrate:remote
npm run db:seed:remote

wrangler secret put STRIPE_SECRET_KEY
wrangler secret put STRIPE_WEBHOOK_SECRET
wrangler secret put ADMIN_SETUP_KEY

npm run cf:deploy
```

After the first deploy, set `SITE_URL` and `STRIPE_PUBLISHABLE_KEY` in
`wrangler.jsonc`'s `vars` to the real production URL/key and redeploy.
Then create a Stripe webhook endpoint pointing at
`https://<your-domain>/api/webhooks/stripe` for the `checkout.session.completed`
event.

Point Cloudflare DNS / a custom domain at the Worker, then visit
`/admin/setup` once on the live site to create the real admin account.

## Useful scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Local Next.js dev server |
| `npm run build` | Type-check + production build |
| `npm run cf:deploy` | Build with OpenNext and deploy to Cloudflare |
| `npm run db:generate` | Regenerate SQL migrations after editing `src/db/schema.ts` |
| `npm run db:migrate:local` / `:remote` | Apply migrations |
| `npm run db:seed:local` / `:remote` | Load `scripts/seed.sql` |
| `npm run cf:typegen` | Regenerate `cloudflare-env.d.ts` after changing `wrangler.jsonc` |

## Staff area (`/staff`)

A pick-up and stock list for managers and delivery drivers. It is not linked
from the public site, is excluded in `robots.txt` and marked `noindex`.

- **Sign in:** `/staff/login` with a name and a 6-digit PIN. The owner's
  existing admin login (`/admin/login`) also works and counts as a manager.
- **Roles:** managers add/edit/delete items and manage the team (Team tab);
  drivers and managers can mark items out / low / restocked / couldn't-get.
- **Safety:** every `/api/staff/*` route checks the session on the server. PINs
  are stored hashed (PBKDF2, same as passwords), five wrong tries lock that
  account for 15 minutes, and switching someone off signs them out at once.
- **Deploy:** `npm run db:migrate:remote` (adds `staff_users`, `stock_items`,
  `stock_activity`), then `npm run cf:deploy`. Sign in as the owner, open
  `/staff`, Team tab, add the drivers.
- **Starting stock list:** keep seed data out of this public repo; apply it
  from a local file with `wrangler d1 execute ... --file=./seed-stock.sql`.
