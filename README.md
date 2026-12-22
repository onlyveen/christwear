# Christwear store

A small Next.js store for Christian printed tees, with Razorpay payments and a Postgres database. It covers a catalog grid, product pages, a bag, checkout, order tracking pages, an owner admin, and a coming-soon mode with a waitlist.

- **Stack:** Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS 4 · Postgres via Drizzle ORM · Razorpay · Resend email · Vercel.
- **Spec:** `SPEC.md`. Designs live in the database and are edited in `/admin/products`; brand settings are in `src/config/site.ts`.

---

## 1. Try it locally (no accounts needed)

```bash
npm install
npm run db:local          # embedded Postgres on 127.0.0.1:5433, migrated + seeded
```

In a second terminal, create `.env.local`:

```bash
DATABASE_URL=postgresql://postgres@127.0.0.1:5433/postgres
DATABASE_SSL=disable
DATABASE_POOL_MAX=1
SESSION_SECRET=<run: npm run secret>
ADMIN_PASSWORD_HASH=<run: npm run admin:hash -- 'a long password'>
NEXT_PUBLIC_STORE_MODE=live
NEXT_PUBLIC_WHATSAPP_NUMBER=91XXXXXXXXXX
# Razorpay test keys, once you have them:
RAZORPAY_KEY_ID=rzp_test_...
RAZORPAY_KEY_SECRET=...
RAZORPAY_WEBHOOK_SECRET=...
```

Then run `npm run dev` and open http://localhost:3000. The admin is at `/admin`.

Without Razorpay keys the storefront still works; checkout just reports that payments aren't configured.

## 2. Production setup

### Database (Neon via Vercel, Singapore)

1. In Vercel, go to **Storage → Create Database → Neon** and pick **Singapore**. Connect it to the project for Production and Preview, and leave the env var prefix empty. Vercel then sets `DATABASE_URL` and `DATABASE_URL_UNPOOLED`.
2. That's it for the schema. Every **production** deploy runs `scripts/predeploy.mts` before `next build`, which applies migrations and creates stock rows for new products over the unpooled connection. Preview and local builds skip it.
3. Functions run in `sin1` (see `vercel.json`), next to the database.
4. Later (recommended): create the least-privilege app role with `drizzle/grants.sql` and point `DATABASE_URL` at it. Keep the owner connection only in `DATABASE_URL_UNPOOLED` / `MIGRATION_DATABASE_URL`, which is used just for migrations.

To run migrations by hand instead: `MIGRATION_DATABASE_URL='<unpooled owner URL>' npm run db:migrate && npm run db:seed`.

### Razorpay

1. Complete KYC. Individuals can sign up as an unregistered business with their PAN.
2. In **Account & Settings → API keys**, create test keys first, then live keys.
3. In **Webhooks**, add:
   - URL: `https://thechristwear.com/api/webhooks/razorpay`
   - Events: `order.paid` and `payment.captured`
   - A secret: use it as `RAZORPAY_WEBHOOK_SECRET`.
4. Razorpay reviews your website. Deploy in `coming_soon` mode first; the policy pages it checks are already there: `/terms`, `/privacy`, `/shipping`, `/refunds`, `/contact`.

### Vercel

1. Import the repo.
2. Add the variables from `.env.example` that the Neon integration didn't set: `SESSION_SECRET`, `ADMIN_PASSWORD_HASH`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_WHATSAPP_NUMBER`, the Razorpay keys, `CRON_SECRET` and (optionally) the email settings.
3. `vercel.json` schedules a daily cleanup of abandoned checkouts. Vercel sends `CRON_SECRET` with it.
4. **Going live:** set `NEXT_PUBLIC_STORE_MODE=live` and redeploy.

### Email (optional)

1. Verify your domain in Resend.
2. Set `RESEND_API_KEY`, `EMAIL_FROM` and `OWNER_EMAIL`.

Customers get an order confirmation and a shipped email; you get a new-order email. Email is best-effort, and every order is always in `/admin`.

## 3. Running the store (owner)

- **Orders:** `/admin` lists every order, with search and status filters.
  - Open an order to mark it **packed**, then **shipped** (paste the courier tracking link), then **delivered**.
  - Each order page has a one-tap WhatsApp button for the customer.
- **Printing:** "To print" shows paid quantities per design and size. Export it as CSV for your printer.
- **Stock:** `/admin/stock` sets how many of each size you'll sell in a drop.
  - Checkouts hold stock for 20 minutes.
  - Abandoned holds free themselves automatically.
- **Waitlist:** `/admin/waitlist` lists everyone who asked to be told about the launch, with search, WhatsApp links and a CSV download.
- **Refunds:** issue them in the Razorpay dashboard, then click **Mark refunded**.
- **Stock issue flag:** shown when a payment arrives after its hold expired and that size was resold meanwhile. The order is still accepted (the customer paid), but check it before printing.

### Adding a design

1. In `/admin/products`, press **Add a design**. Fill in the name, price and sizes, and add photos (the browser shrinks them to at most 2000 px before upload; PNGs keep transparency). New designs start hidden.
2. Set quantities in `/admin/stock`, then switch the design's status to Pre-order or In stock. The site updates on save.

Photos are stored in the `images` table and served from `/img/<id>` with a one-year cache. Uploads never saved onto a design are removed by the daily cleanup after a day. The launch designs come from `drizzle/0002_launch-designs.sql` (and `src/data/seed-products.ts` for an empty database); their photos are in `public/products/`.

## 4. Security

**Database**
- Connections use TLS with certificate verification (`DATABASE_SSL=require`, the default).
- The app runs as a separate least-privilege role: SELECT, INSERT and UPDATE only, with no DELETE, DROP or ALTER. Migrations use the owner role from your machine only.
- Every query goes through Drizzle, so it's parameterised. Database code is `server-only` and never reaches the browser.
- Constraints back up the app logic: integer paise, positive quantities, `total = subtotal + shipping`, and unique Razorpay ids.
- Stock is reserved inside transactions with row locks taken in a fixed order, so two buyers can't get the last unit and checkouts can't deadlock.
- Personal data is kept to a minimum:
  - IPs are stored only as keyed hashes, for abuse limits.
  - Public order pages use an unguessable 192-bit id and show a masked phone and city only.
  - Logs never include personal data or secrets.
- Turn on Neon's point-in-time restore for backups.

**Payments**
- Prices are always computed on the server from `products.ts`. The browser never sends amounts.
- The checkout callback signature is verified with HMAC-SHA256 using constant-time comparison.
- The webhook is verified over the raw body.
- Paid-marking is idempotent: the browser callback and the webhook can arrive in any order, or more than once, and the order is marked paid exactly once.
- The webhook checks that the paid amount and currency match the order.

**Admin**
- The password is stored only as a scrypt hash.
- Sessions use a signed, expiring cookie (`HttpOnly`, `Secure`, `SameSite=Strict`).
- After 5 failed logins in 15 minutes, that IP is locked out.
- Every admin page and Server Action checks the session again.

**Web**
- Security headers: CSP limited to Razorpay, HSTS, `frame-ancestors 'none'`, nosniff, and a strict referrer policy.
- POSTs are checked for same origin and have a body size cap.
- The waitlist has a honeypot and a rate limit.
- CSV exports neutralise spreadsheet formulas.
- Emails HTML-escape everything customers type.

**Dependencies:** `npm audit --omit=dev` reports 0 known vulnerabilities in production dependencies. Dev-only advisories (e.g. esbuild inside drizzle-kit) only affect local tooling.

## 5. Tests

```bash
npm test        # 24 tests on a real Postgres engine (PGlite) with the real migrations
npm run lint
npm run typecheck
```

The tests cover:
- server pricing
- stock holds and expiry
- oversell prevention
- idempotent webhook and callback handling
- amount mismatch
- late payments
- abandoned-checkout cleanup
- gateway failure rollback
- per-IP limits
- the admin status flow and size totals
- signatures, password hashing, session forgery and lockout
- CSV and HTML escaping

### Razorpay test-mode checklist (do this with your test keys before going live)

- [ ] Successful payment by UPI and by card → order page shows "Thank you", and the order is **paid** in admin
- [ ] Failed payment (Razorpay test failure) → you can retry; the order stays pending
- [ ] Close the payment window → the message shows the hold time; paying again reuses the same order
- [ ] Close the browser right after paying → the webhook still marks it paid (check admin)
- [ ] Webhook "Resend" in the Razorpay dashboard → no duplicate effects
- [ ] Two buyers trying for the last unit of a size → only one can check out
- [ ] Refund from the Razorpay dashboard → **Mark refunded** in admin

## 6. Notes

- **Next.js version:** this is Next.js 16 with Cache Components. Read `AGENTS.md` and `node_modules/next/dist/docs/` before changing rendering code; APIs differ from older versions.
- **Cron:** the Vercel Hobby plan runs crons once a day, which is enough here. Stock holds expire on their own; the cron only tidies abandoned orders.
- **Group pricing:** it goes through WhatsApp by design. Online orders are capped at 20 tees.
