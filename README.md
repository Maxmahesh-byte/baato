# Nepal Auto World

Nepal vehicle-parts desk. The catalog is a typed price list. Checkout writes orders to Postgres, prices them on the server, and issues a Nepal-style PDF bill in memory.

Cash on delivery works with no payment keys. eSewa, Khalti, and Fonepay appear at checkout only when their environment variables are set.

## Run

```bash
npm install
npm run dev
```

The dev server listens on port 8080. Without `DATABASE_URL`, orders, garages, bookings, and contact notes are stored in embedded PGLite for that process and reset when the process stops. Set `DATABASE_URL` to a Neon (or any Postgres) URL to keep them. `npm run build` applies `migrations/*.sql` when that URL is present.

PGLite's `pglite.data`, `pglite.wasm`, and `initdb.wasm` are traced into the Vercel function and copied beside the module that opens them, so a normal build can boot the fallback. That fallback is still per-instance memory. Persistence needs `DATABASE_URL`.

## Cloudflare Workers test deploy

The Vercel build is unchanged (`npm run build`). A Workers build is a separate command and talks to Neon Postgres. It does not use PGLite.

This path is meant for a free Cloudflare Workers + free Neon test. Do not point `nepalautoworld.com` at it until you have reviewed the test host.

### 1. Create a free Neon database

1. Create a Neon project on the free plan.
2. Copy the **pooled** connection string (`-pooler` in the host, `sslmode=require`).
3. Keep the direct (non-pooler) string for migrations if Neon shows both. Either string works with `pg`; the pooled string is the one the Worker should use.

### 2. Apply migrations

From a machine that can reach Neon (not from the Worker):

```bash
DATABASE_URL='postgresql://…-pooler…/neondb?sslmode=require' npm run db:migrate
```

The migrator records each file in `_migrations` and is safe to re-run. The Worker does not apply migrations on boot.

### 3. Build the Worker

Set `APP_ORIGIN` to the workers.dev URL you will get, or rebuild after the first deploy once you know it:

```bash
APP_ORIGIN='https://nepal-auto-world.<your-subdomain>.workers.dev' npm run build:cloudflare
```

`npm run build` still targets Vercel. `npm run build:cloudflare` writes `.output/server` for Wrangler and does not run migrations.

### 4. Local Workers preview

Copy the same names into `.dev.vars` (gitignored). `DATABASE_URL` can be local Postgres or Neon.

```bash
npm run preview:cloudflare
```

That serves the built Worker on the Wrangler local runtime.

### 5. Secrets and vars on Cloudflare

After you choose to deploy (this repo change does not deploy):

```bash
npx wrangler secret put DATABASE_URL --config .output/server/wrangler.json
npx wrangler secret put ADMIN_SECRET --config .output/server/wrangler.json
```

Put non-secret values in the Worker settings or as Wrangler vars: `APP_ORIGIN`, seller fields, `WHATSAPP_E164`, and the payment environment names (`ESEWA_ENV`, `KHALTI_ENV`, `FONEPAY_ENV`). Put payment keys and `FONEPAY_WEBHOOK_SECRET` with `wrangler secret put`.

Then, only when you are ready:

```bash
npx wrangler deploy --config .output/server/wrangler.json
```

### What the test host does

- `*.workers.dev` responses send `X-Robots-Tag: noindex, nofollow`, `robots.txt` is `Disallow: /`, and the HTML robots meta stays `noindex,nofollow` after the page loads.
- The production domain keeps the existing sitemap, robots rules, and `index,follow` meta.
- `/admin`, `/cart`, `/orders`, and `/api` send `Cache-Control: private, no-store`.
- Public GET pages send `Cache-Control: public, max-age=0, s-maxage=86400` and `Vary: Host`. Workers Cache is enabled, and the cache key includes the Worker version, so a new deploy does not reuse the previous build. Catalog, search, category, vehicle, and part-type pages render only the current page of listings, so an uncached request stays small enough for the free 10 ms CPU limit. Unused catalog query parameters redirect to the canonical URL.
- Admin stock, CSV, and garage saves, plus checkout and garage bookings, purge that Worker cache so the next public request rebuilds the page. The Worker does not keep a separate in-memory HTML cache, because that copy can survive a purge on another isolate and put the old stock back into Workers Cache.
- Invoice PDF code loads only when a bill is downloaded, so checkout does not pay that startup cost.
- Neon reads use the Neon HTTP driver. Checkout reserves stock and writes the order in one `place_shop_order` call, so it does not open a Postgres session or wait on each statement. Apply `migrations/0006_place_order.sql` with `npm run db:migrate` before deploying a Worker that places orders. Other transactions, such as marking an online payment paid, still use a per-request Postgres session.
- eSewa and Khalti return URLs use `APP_ORIGIN` when it is set, otherwise the request origin.

### Free-plan limits to watch

Workers Free allows 10 ms CPU per request, 50 subrequests, 100,000 requests/day, and a 64 MiB Worker. A cache hit does not run the Worker, so repeat visits should stay well under 10 ms CPU. Uncached catalog and search pages now filter and paginate on the server and send only the current page of listings in the HTML. Neon free-plan compute can also suspend when idle; the first request after that is slower, but waiting on Neon does not count toward CPU time. Redeploy after this change so the Worker is built with `"cache": { "enabled": true }`.

## Before going live

Set these in the host environment. Names and purpose are listed in `.env.example`.

- `DATABASE_URL` — Postgres connection string
- `APP_ORIGIN` — public `https` origin, no trailing slash (canonical URLs, sitemap, payment returns). Unset, the site uses `https://nepalautoworld.com`
- `STORE_MODE=live` on the production Worker. Leave it unset on the workers.dev test store.
- `CONTACT_EMAIL` — public contact email. Leave blank until mail delivery exists.
- `SELLER_LEGAL_NAME`, `SELLER_ADDRESS`, `SELLER_REGISTRATION`, `SELLER_PAN` — printed on every bill. PAN is 9 digits. Leave `SELLER_PHONE` blank.
- Apply `migrations/0007_products.sql` before adding products from the desk.
- Apply `migrations/0008_quote_only_products.sql` before publishing price-on-request listings. The change is additive: existing priced rows stay as they are. `price_paisa` may be empty until a supplier cost is saved.
- Apply `migrations/0009_demand_analytics.sql` before the desk Demand tab can load. The change is additive: it creates daily count tables and does not alter orders, products, or inquiries. Counts older than 90 days are deleted.
- `WHATSAPP_E164` — Nepal mobile for WhatsApp buttons. Production should set `9779849044030`. If unset, the store uses that published number.
- `ESEWA_PRODUCT_CODE`, `ESEWA_SECRET_KEY`, `ESEWA_ENV` (`uat` or `prod`)
- `KHALTI_SECRET_KEY`, `KHALTI_ENV`
- `FONEPAY_MERCHANT_CODE`, `FONEPAY_USERNAME`, `FONEPAY_PASSWORD`, `FONEPAY_SECRET`, `FONEPAY_ENV`
- `FONEPAY_WEBHOOK_SECRET` — only if something will `POST /api/payments/fonepay` with header `x-baato-webhook-secret`
- `ADMIN_SECRET` (or `ADMIN_PASSWORD`) — password for `/admin`. Leave unset and the desk shows a setup notice instead of opening

None of these use a `VITE_` prefix, so they are not shipped to the browser.

## Admin desk

`/admin` lists orders, the parts cage, garages, bay bookings, franchise applications, contact notes, a CSV stock import, and a Demand tab. Every one of those reads and writes checks the admin session on the server. There is no public desk.

The Demand tab shows the last 7, 30, or 90 days: most searched terms, searches with no results, most viewed parts, vehicle selections, WhatsApp and email clicks, photo-quote clicks, dispatch-list adds, traffic source, contact-note count, and orders with revenue. Download CSV exports that report. A WhatsApp or email click is not a received message. Search words are stored only after emails and phone numbers are removed.

The live catalog can list a part before a supplier price exists. Those listings are public, searchable, and have a stable `/parts/<slug>` URL. They show “Price on request” and cannot be added to the cart or checked out. When a supplier cost is saved, the same SKU and URL become a normal cash-on-delivery product at cost plus 20 percent. Description, image, vehicles, and the page address stay with that listing.

The CSV desk has three uploads: new parts without prices, supplier prices for existing SKUs, and new parts that already have prices. Preview the rows before saving. A blank price leaves the current price unchanged. A repeated SKU does not create a second listing. Parts omitted from the file stay as they are. Download the current catalog, fill `cost_npr`, and upload it as a price file. Checkout ignores any price sent by the browser.

The initial listings ship in the app, so they appear on the live store after deploy without a data load. To store those same SKUs in Postgres, apply the migrations and run:

```bash
DATABASE_URL='postgresql://…' npm run db:seed-catalog
```

The seed inserts a listing only when that SKU and slug are unused. It never resets a saved price or an edited description. Running it again is safe.

1. Set `ADMIN_SECRET` to a long random string in the server environment. `ADMIN_PASSWORD` is accepted if `ADMIN_SECRET` is empty.
2. Restart the server.
3. Open `/admin` and sign in. The session is an HTTP-only cookie signed with that secret, for 12 hours.

Without the secret, `/admin` explains how to set it and does not show orders or stock. The page is `noindex`, and `robots.txt` disallows `/admin` and `/api`.

Order filters are pending, confirmed, paid, dispatched, delivered, and cancelled. Search matches an order code (`BT-1001`) or the mobile number from checkout. Cash-on-delivery orders can be marked paid from the desk, which issues the tax invoice. Wallet orders become paid only after the payment check.

Stock saved on the desk is what checkout will sell. Turning a part off keeps the quantity and blocks new orders. Placing an order decrements that quantity.

Garages (name, town, address, phone, WhatsApp, hours, labour prices, active) are rows in `garages`. The three seeded bays — Koteshwor, Pokhara, Butwal — ship with placeholder mobiles and `placeholder = true`, which the desk shows until you edit them. Bay requests and the seven-step franchise form are stored in the database, with a honeypot and a per-network rate limit. Contact notes land in `inquiries` and show on the desk.

`/garages`, `/garages/join`, and `/nepal` (sixteen towns) are public. The old vendor price desk is not: it let the browser set a price, which checkout will not honor.

## Checkout

Delivery fees (VAT-inclusive):

- Kathmandu Valley: NPR 150, free from NPR 5,000
- Outside Valley: NPR 350, free from NPR 15,000

Shelf prices are VAT-inclusive NPR. The bill backs 13% out of the total (`round(total × 13 / 113)` in paisa). Amounts are stored as integer paisa. Line prices are copied from `src/lib/catalog.ts` at order time.

Order codes look like `BT-1001`. Tax invoices look like `BT-83/84-000001` and use a counter row locked inside the payment transaction. The fiscal year starts 16 July, Kathmandu time. COD orders get a proforma (`PF-BT-1001`) immediately. A tax invoice is issued only after `verifyAndCapture` has checked the provider status and the amount.

Customers open an order with the code plus the mobile number used at checkout. No account.

## Payments

`verifyAndCapture` is idempotent on `(provider, provider_ref)`. A browser redirect never marks an order paid by itself.

- **COD** — status `cod_confirmed`, payment unpaid, proforma PDF
- **eSewa ePay v2** — server HMAC-SHA256 over `total_amount,transaction_uuid,product_code`, browser POST to eSewa, then the return route calls eSewa's status API
- **Khalti** — server `initiate`, store `pidx`, redirect to `payment_url`, return route calls `lookup`. Only `Completed` captures. Amount is paisa
- **Fonepay** — server requests a dynamic QR tied to a PRN and the order amount (HMAC-SHA512). The order page shows the QR and polls the status API. The websocket message only triggers that poll. `POST /api/payments/fonepay` does the same check when `FONEPAY_WEBHOOK_SECRET` matches

Fonepay's status response does not echo the amount. The PRN was signed with the amount we charged, and capture still requires that stored amount to equal the order total. If the status body includes `amount`, that value has to match too.

A PDF is generated when someone downloads it. It is not written to disk.
