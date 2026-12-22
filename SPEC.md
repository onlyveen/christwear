# Christwear — Store Website Spec (v1)

> Hand this file to Claude Code: "Read SPEC.md and build v1, milestone by milestone. Ask before deviating."

## 1. Context

- **What:** A small direct-to-customer store for Christian printed t-shirts (English + Telugu lettering; more languages later).
- **Brand:** "Christwear" — domain `christwearindia.com`. The name is pending a trademark check, so keep it in one config value and never hard-code it.
- **How it sells:** Instagram and WhatsApp send traffic here, and the site's job is to build trust and take payment. Volume is low at first (2–4 designs, ~40 tees per drop), so it runs mostly as pre-orders.
- **Payments:** Prepaid only, via Razorpay. **No COD in v1.**
- **Owner:** one person, part-time. Anything manual must be quick to do from a phone.

## 2. Stack

- Next.js (App Router) + TypeScript, deployed on Vercel
- Tailwind CSS
- Postgres (Neon via the Vercel Marketplace) + Drizzle ORM, for orders, stock and the waitlist
- Razorpay: Orders API + Standard Checkout + webhooks
- Resend for transactional email (the sending domain must be verified)
- `next/image`; product photos in `/public/products` for v1
- Vercel Web Analytics
- Products defined in a typed file (`src/data/products.ts`), not a CMS. Stock lives in the DB.

### Environment variables
```
NEXT_PUBLIC_SITE_URL
NEXT_PUBLIC_STORE_MODE        # "coming_soon" | "live"
RAZORPAY_KEY_ID
RAZORPAY_KEY_SECRET
RAZORPAY_WEBHOOK_SECRET
DATABASE_URL
RESEND_API_KEY
EMAIL_FROM                    # e.g. orders@christwearindia.com
OWNER_EMAIL
ADMIN_PASSWORD
WHATSAPP_NUMBER               # with country code, digits only
```

## 3. Design (layout reference: minimal technical-apparel catalog)

The reference screenshot is **layout inspiration only**. Use our own name, copy, photos and type. Don't copy another brand's logo, product names or assets.

### Look
- Calm, grey and gallery-like. The photos carry the page; the UI stays out of the way.
- **Page and tile background:** a single light grey, about `#E4E4E4` (make it a token).
- **Dividers:** 1px lines, about `#D4D4D4`, between tiles and around the header and rails.
- **Text:** near-black `#111111`. Muted text (prices, labels) must stay at a contrast of **4.5:1 or more** on the tile grey, so use roughly `#5F5F5F`, not a light grey.
- **Accent:** one brand colour (`brand.accent`, still to be decided), used only for the social block and key CTAs.
- **Type:**
  - Wordmark and headline: Inter, extra bold, uppercase.
  - Everything else: Inter.
  - Labels: 11–12px uppercase with slight letter-spacing.
  - Product names: uppercase, bold, small.
  - Inter has no Telugu letters, so **Noto Sans Telugu** is the fallback for Telugu text only.
- No rounded "card" look, shadows or gradients.

### Shell (desktop ≥1024px)
- **Top bar:**
  - Wordmark on the left.
  - On the right, a cart button in a solid black square showing the item count.
  - No search and no login in v1.
- **Left vertical rail**, about 44px wide:
  - Rotated nav labels reading bottom-to-top: "Shop", "Our story", "Size guide", "Contact".
  - At the bottom, a block in the accent colour with Instagram and WhatsApp icons.
- **Right vertical rail:** a thin strip with a rotated "Scroll" label. Decorative only; hide it below 1024px.
- **Sub-header row:**
  - Left: "← Back" (product pages only).
  - Centre: the collection title, e.g. "Launch Drop".
  - Right: a sort control with "Newest" and "Price". It can be a no-op in v1 if fewer than 6 products.

### Catalog grid
- Columns: 3 on desktop, 2 on tablet (640–1023px), 1 on mobile (the reference's mobile view also uses a single column).
- Each tile, roughly 4:5 tall, has:
  - Top-left: the product code in small text (`CW-001`).
  - Bottom-left: the product name in bold uppercase, wrapping to 2–3 short lines, with the price in muted text below it.
  - If there's a launch price, show the compare-at price struck through next to it.
  - A status tag where relevant: "Pre-order", "Only X left" (when stock is 10 or less), or "Sold out".
  - The model photo anchored **bottom-right**, filling about 60% of the tile width. The photo must sit on the same grey, so use transparent cut-outs (WebP or AVIF) or shots on a matching backdrop.
- **Hover (desktop):** swap to the second image, e.g. the back print. No zoom effects.
- **Mobile:** sticky top bar with the wordmark and cart; the rails collapse into a hamburger sheet.

### Product page `/p/[slug]`
- Desktop: two columns, a large image gallery on the left (front, back, close-up, on-model) and the details panel on the right.
- **Details panel**, top to bottom:
  - Code, name and price (compare-at if any).
  - Status line, e.g. "Pre-order: ships by 20 Jan".
  - Size picker: S, M, L, XL, XXL as square buttons, with sold-out sizes shown disabled.
  - A "Size guide" link that opens a sheet.
  - Quantity stepper.
  - "Add to bag".
  - Then the design story (2–3 lines, e.g. the meaning of the Telugu word), fabric details (GSM, cotton, fit) and care instructions.
- **Group orders:** a line reading "Ordering for a church or group (20+)? WhatsApp us for group pricing", linking to `wa.me/<WHATSAPP_NUMBER>` with a prefilled message naming the product.

### Photo spec (document this in the README)
- Portrait, at least 1600×2000px, WebP or AVIF.
- Same framing for every product: model centred, head near the top, cropped mid-thigh.
- Transparent background preferred. Otherwise the backdrop must match `#E4E4E4` exactly.

## 4. Pages

| Route | Purpose |
|---|---|
| `/` | Catalog grid. In `coming_soon` mode it shows the cover, whose "Show Interest" button opens the waitlist form, and a "Launching soon" grid of mockups (not buyable) |
| `/p/[slug]` | Product page |
| `/bag` | Cart |
| `/checkout` | Customer details, delivery method and pay |
| `/order/[orderId]` | Confirmation and status (an unguessable ID in the URL) |
| `/size-guide` | Size chart in cm (chest, length, sleeve) and a "measure a tee you own" tip |
| `/about` | Story: who's behind it and why |
| `/contact` | WhatsApp, email and response time |
| `/terms`, `/privacy`, `/shipping`, `/refunds` | Policy pages that Razorpay reviews |
| `/admin` | Owner dashboard, behind a password |

## 5. Data model

### Products (`src/data/products.ts`)
```ts
type Size = "S" | "M" | "L" | "XL" | "XXL";
type Product = {
  id: string;            // "cw-001"
  code: string;          // "CW-001"
  slug: string;
  name: string;          // English display name
  nameNative?: string;   // e.g. Telugu word, shown on product page
  collection: string;    // "launch-drop"
  pricePaise: number;    // 59900
  compareAtPaise?: number;
  status: "preorder" | "in_stock" | "sold_out" | "hidden";
  shipsBy?: string;      // "20 Jan" (shown for preorder)
  sizes: Size[];
  images: { src: string; alt: string }[]; // [0] = grid image, [1] = hover image
  story: string;
  fabric: string;        // "200 GSM combed cotton, bio-washed, regular fit"
};
```
**Seed** two placeholder products, `CW-001` and `CW-002`, with dummy images. Set them to a launch price of ₹399 with ₹599 as the compare-at price.

### DB tables (Drizzle)
- `inventory(sku pk, product_id, size, on_hand int, reserved int, updated_at)`. The SKU is `cw-001-M`.
- `orders`:
  - `id` (pk), `public_id` (unguessable), `number` (`CW-YYMMDD-XXXX`)
  - `status`
  - `customer_name`, `phone`, `email`, `address_json`
  - `delivery_method` (`ship` | `pickup`), `note`
  - `subtotal_paise`, `shipping_paise`, `total_paise`
  - `razorpay_order_id`, `razorpay_payment_id`
  - `tracking_url`, `created_at`, `paid_at`, `shipped_at`
- `order_items(order_id, sku, product_id, size, qty, unit_paise)`
- `reservations(id, order_id, sku, qty, expires_at)`
- `waitlist(id, email, phone?, product_interest?, created_at)`
- `webhook_events(id pk = razorpay event id, type, received_at)`, used to make webhook handling idempotent

### Order status lifecycle
`pending_payment → paid → packed → shipped → delivered`, plus `cancelled` and `refunded`. Refunds are issued in the Razorpay dashboard, then marked here.

## 6. Cart and checkout

### Cart
- Client-side only (localStorage); no accounts.
- Line items are product + size + qty, with a maximum of 10 per line.

### Checkout form
- **Fields:**
  - Name
  - Mobile: 10 digits, Indian; store it as +91
  - Email
  - Address lines 1–2, city, state (dropdown), pincode (6 digits)
  - Optional note, e.g. a church or group name
- **Delivery method:**
  - "Ship to me": a flat fee, `config.shippingPaise`.
  - "Pickup in Bengaluru": free, and hides the address fields.
- Show a summary of items, shipping and total, plus the "Prices in INR" note and links to the refunds and shipping policies.

### Payment flow
**Prices are always computed on the server. Never trust amounts sent by the client.**

1. `POST /api/checkout`:
   - Validate the cart against `products.ts` and live stock.
   - Create an `orders` row with status `pending_payment`.
   - Create `reservations` holding stock for **20 minutes**.
   - Create a Razorpay order with the amount in paise, receipt = order number, and notes holding the public order ID.
   - Return the Razorpay order ID and key ID.
2. The client opens Razorpay Checkout, prefilled with the customer's name, email and phone.
3. When Checkout reports success, `POST /api/checkout/verify` checks the signature, HMAC-SHA256 of `razorpay_order_id|razorpay_payment_id` with the key secret. If valid:
   - Mark the order `paid`.
   - Convert the reservation: decrement `on_hand` and release `reserved`.
   - Redirect to `/order/[publicId]`.
4. `POST /api/webhooks/razorpay` is the source of truth if the browser closes mid-payment:
   - Verify the `X-Razorpay-Signature` over the **raw body** with the webhook secret.
   - Handle `order.paid` (or `payment.captured`) idempotently via `webhook_events`.
   - Apply the same paid transition as step 3, safely, if it hasn't run already.
   - On `payment.failed`, leave the order pending; the reservation simply expires.
5. **Reservation expiry:**
   - Release expired holds lazily whenever availability is read.
   - Also run a Vercel Cron cleanup every 15 minutes.
   - Orders still `pending_payment` an hour after their hold expired become `cancelled`.
6. **Overselling:** use a DB transaction with a row lock when reserving. If stock runs out between adding to the bag and paying, show a clear message and suggest other sizes.

## 7. Emails (Resend; plain and brand-styled)
- **Customer, on paid:** order number, items, total, delivery method, the "ships by" date for pre-orders and a WhatsApp help link.
- **Owner, on paid:** the full order and address, with a link to `/admin/orders/[id]`.
- **Customer, on shipped:** the tracking link.

## 8. Admin `/admin`
- Single password (`ADMIN_PASSWORD`) and an httpOnly cookie session. Usable on a phone.
- **Orders list:** filter by status and search by number, name or phone.
- **Order detail:**
  - "Mark packed".
  - "Mark shipped", with a field for the tracking URL; this triggers the shipped email.
  - "Mark delivered", "Mark refunded" and "Cancel", the last of which releases stock if the order was unpaid.
- **Stock:** edit `on_hand` per SKU.
- **Exports:**
  - Orders as CSV (for the printer and packing).
  - **Size totals per design**, e.g. "CW-001: S 3, M 8, L 6…", which is what gets sent to the printer.
  - The waitlist as CSV.

## 9. Content (placeholders the owner will edit)
- **/refunds:** use this policy text.
  > • Damaged, misprinted or wrong size sent? Message a photo within 7 days and we'll replace it free.
  > • Need a different size? One exchange within 7 days, unworn and unwashed, subject to stock. Customer pays return shipping (free for Bengaluru pickup).
  > • Print issue within 30 days of normal washing? We'll replace it.
  > • Items are made to order, so we can't accept returns for change of mind.
  > • Refunds are issued only if a replacement isn't available, to the original payment method.
- **/shipping:** pre-orders ship by the date shown on the product; in-stock items ship within 3–5 working days; there's a flat shipping fee and free Bengaluru pickup.
- **/terms, /privacy, /contact, /about:** write sensible drafts marked `TODO: owner review`. Contact must include a grievance contact name and email.
- **Size chart:** a table with `TODO` values. The owner will fill in real measurements from the supplier.
- **Care card text:** "Wash inside out, cold water. No tumble dry. Don't iron on the print."

## 10. SEO and sharing
WhatsApp and Instagram link previews matter most.
- Per-product Open Graph image generated with `next/og`: the product photo on grey, with the code, name and price.
- Titles: `{Name} — {Brand}`. Meta descriptions come from the story.
- `sitemap.xml`, `robots.txt`, and Product JSON-LD with price, availability and INR currency.
- A favicon and wordmark taken from config.

## 11. Quality bar
- **Accessibility:**
  - Size picker is a proper radio group that works with the keyboard.
  - Every image has alt text.
  - Focus states are visible.
  - Contrast is AA or better.
- **Performance:** Lighthouse mobile at 90+ for performance and accessibility; lazy-load the grid images; no layout shift on tiles.
- **Tests:**
  - **Unit tests:** pricing totals, signature verification (both client and webhook), reservation and expiry logic.
  - **Playwright:** browse → add to bag → checkout form → Razorpay opens, in test mode.
- **Razorpay test-mode checklist** (document results in the README): success, failure, the user closing the modal, the webhook arriving before or after the redirect, a duplicate webhook, a sold-out race, and an expired reservation.

## 12. Out of scope for v1
COD, customer accounts, discount codes, reviews, search, multiple currencies, a CMS, Shopify. A move to headless Shopify may come later, so **keep the product and cart logic behind small interfaces** (`getProducts()`, `createCheckout()`) to make that swap easy.

## 13. Milestones (build and verify in order)
1. **Shell and design tokens:** top bar, rails, mobile sheet, and the catalog grid using seed products. Check against the reference at 1440, 1024, 768 and 390px wide.
2. **Product page and bag:** gallery, size picker, size-guide sheet and cart.
3. **Database and checkout:** inventory, orders, reservations, the Razorpay test-mode flow, and the verify and webhook routes, with tests.
4. **Confirmation page and emails.**
5. **Admin:** orders, statuses, stock, CSV exports and size totals.
6. **Content and SEO:** policy pages, about, contact, OG images, sitemap and JSON-LD.
7. **`coming_soon` mode and the waitlist,** so the site can go live for Razorpay's website review before the product photos are ready.

After each milestone, run the tests, list what's done and what's stubbed, and stop for review.
