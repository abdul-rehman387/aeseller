# AE Seller website (aeseller.com)

React 19 + Vite site, prerendered to static HTML at build time and hosted on Vercel
(project `expisoft`).

## Commands

```bash
npm install
npm run dev       # local dev server
npm run build     # client build + SSR build + prerender -> dist/
npm run preview   # serve dist/ locally
npm run lint
```

## How the build works

`npm run build` runs three steps:

1. `vite build` builds the browser bundle into `dist/`.
2. `vite build --ssr src/entry-server.jsx` builds a server renderer into `dist-ssr/` (temporary).
3. `node scripts/prerender.mjs` renders every route to its own HTML file (`dist/about.html`,
   `dist/insights/<slug>.html`, ...), writes `dist/404.html` and `dist/sitemap.xml`, then deletes `dist-ssr/`.

In the browser, `src/main.jsx` hydrates the prerendered markup.

## Adding or changing a page

- **Routes:** `src/App.jsx`.
- **SEO** (title, description, breadcrumbs, JSON-LD, sitemap entry): `src/seo/routes.js`. Every route must
  have an entry there, or it is prerendered with the 404 metadata and left out of the sitemap.
  - Routes with a `service` field automatically get the "Our Process", FAQ and "Related Services" sections
    (`src/components/ServiceExtras.jsx`) unless they define their own `faq`.
- **Blog posts:** `src/data/blogPosts.js`. Article routes and sitemap entries are generated from it.
- **Contact details** (emails, WhatsApp/phone): `src/data/contact.js`.

## Lead forms

All forms (quote modal, consult form, home and contact pages) use `src/lib/useLeadForm.js`, which posts
JSON to the Supabase Edge Function `lead` (`supabase/functions/lead/index.ts`). It saves every lead to the
`leads` table (`supabase/migrations/`) and emails it to contact@aeseller.com over SMTP.

One-time setup (Supabase CLI: `npx supabase ...`):

```bash
npx supabase login
npx supabase link --project-ref bmsmomoaagrzmozayoqt
npx supabase db push                       # creates the leads table
npx supabase secrets set SMTP_HOST=smtp.hostinger.com SMTP_PORT=465 SMTP_USER=contact@aeseller.com SMTP_PASS=...
npx supabase functions deploy lead --no-verify-jwt
```

Never commit the Supabase secret key or SMTP password. View leads in the Supabase dashboard > Table Editor > `leads`
(`email_status` shows whether the email was sent).

## Client portal and admin panel

Login uses Supabase Auth (email or username + password). Pages (noindex, not in the sitemap):

| URL | Who | What |
|---|---|---|
| `/login`, `/signup` | everyone | Sign in, create an account, reset password |
| `/account` | signed-in clients | Dashboard, messages and replies, purchases and downloads, seller orders, revenue, listings, seller profile, requests, settings (with the payout details) |
| `/admin` | admins | Dashboard, analytics, reports (CSV/print), calendar and tasks, messages, contacts and admin roles, products, orders, reviews, sellers, service requests, settings |

Database: `supabase/migrations/20261218000000_portal.sql` (profiles with `role`, `lead_messages` threads,
Row Level Security so clients only see their own data and only admins see everything).

Both use the layout in `src/pages/portal/dash/` (`DashShell.jsx` sidebar and top bar, `charts.jsx`, `data.js`, `dash.css`).
Calendar tasks are in `admin_tasks` (`20261222000000_admin_tasks.sql`, admins only).

**First admin:** in Supabase > Authentication > Users > *Add user*, create `contact@aeseller.com` (or `arofficial2u@gmail.com`) with a password and
tick *Auto Confirm User*, then run `npx supabase db push` (the migration promotes those emails). Later admins:
promote them in the admin panel (*Contacts*), or in the SQL editor:
`update public.profiles set role = 'admin' where email = 'name@example.com';`

**Easy sign-up (no confirmation email):** Supabase > Authentication > Sign In / Providers > Email > turn off
*Confirm email*. Leave it on if you want to be sure every client owns their email address.

**Password reset links:** Supabase > Authentication > URL Configuration: Site URL `https://aeseller.com`, and add
`https://aeseller.com/**` and `http://localhost:5173/**` to Redirect URLs.

## Marketplace: digital products store

`/marketplace` is the AE Seller digital products store (header "Marketplace" mega menu). Categories, subcategories,
filters and industries are defined once in `src/pages/market/catalog.js` and drive the mega menu, sidebar, routes
and SEO.

- URLs: `/marketplace/category/<cat>` and `/marketplace/category/<cat>/<sub>` (prerendered, indexable),
  `/marketplace/product/<slug>` (products published at build time are prerendered with Product JSON-LD and listed in
  the sitemap; newer ones use the `marketplace/product.html` shell until the next deploy), `/cart`, `/wishlist`.
- **Admin > Products**: add/edit products (price, discount price, category, type, industries, images, demo link,
  Featured / Best Seller badges, draft/published). Attach the product file (private `product-files` bucket, max 50 MB)
  and/or an access link + instructions; only buyers can see these.
- `/marketplace` is the public address (visitors, search engines). Signed-in people get the same page at `/buyer`, or at
  `/seller` when they have a seller profile (both noindex).
- Sellers add digital products in **My Account > My listings** (or **Add listing** in the marketplace). Each one waits in
  **Admin > Products > Waiting for check**. Any change except the price needs a new check, and the file can only be
  replaced while a listing is a draft. Buyers pay AE Seller; payouts to sellers are arranged by hand.
- Cart and wishlist work for guests (browser storage) and move into the account on sign-in.
- Checkout (`place_order` database function) takes prices from the database. Free orders complete immediately.
  Paid orders are **Awaiting payment** and also appear in Admin > Messages; after payment, click
  **Admin > Orders > Payment received - deliver** and the buyer gets downloads in **My Account > My purchases**.
  No card payments yet (a payment provider can be added later).
- Ratings come from verified buyers only. "Trending" uses product page views, "Best selling" completed orders.
- Database: `supabase/migrations/20261220000000_store.sql` (+ `..0100`, `..0200`), `20261225000000_seller_products.sql`.
- Redeploy (push to `main`) after publishing products so their pages are prerendered and added to the sitemap.

## Marketplace: hire developers

`/seller/developers` lists sellers (developers/agencies) and their services; `/seller/<slug>` is a seller's
page (`vercel.json` rewrites it to the prerendered `seller/profile.html` shell, which loads the data).

- Anyone signed in can create a seller profile in **My Account > Seller profile**: photo, bio, skills, rates,
  portfolio (with screenshots, stored in the public `marketplace` storage bucket) and services with prices.
- Accounts are approved automatically. Choosing **Sell** at sign-up (or **Start selling** later) creates a live seller
  profile from the account's name, email and phone. Admins can hide or feature sellers in **Admin > Sellers**.
- Every service and portfolio project waits in **Admin > Posts to check** until an admin approves it. Changing its text,
  category, image or link sends it back for a new check; changing only price, delivery time or visibility does not.
- Old `/marketplace/developers` and `/marketplace/<seller>` links redirect permanently to `/seller/...`.
- The profile also shows working hours, local time, languages, education, certifications, employment and an intro video
  (`SellerDetails.jsx`), and a work history made only of reviews by buyers whose request the seller answered
  (`seller_reviews`, read through `seller_record()`). The verified badge is set in **Admin > Sellers**.
- Contact sharing: a seller's email/phone/WhatsApp is shown to signed-in users only; a buyer's request sends their
  name/email/phone to the seller (**My Account > Marketplace requests**). No payments in the app.
- **My Account > Settings > Delete my account** calls the `delete-account` Edge Function (required by Google Play).

Database: `supabase/migrations/20261219000000_marketplace.sql`, `20261224000000_auto_approve_sellers.sql`, `20261226000000_seller_profile_details.sql`. Deploy functions with
`npx supabase functions deploy <name> --no-verify-jwt --use-api`.

## Deploying

Hosting is **Vercel**, connected to this GitHub repo: every push to `main` deploys aeseller.com, and every
other branch/PR gets a preview URL. Settings live in `vercel.json`: `cleanUrls` and `trailingSlash: false`
(so `/about` serves `about.html`), 301 redirects for old URLs, cache headers, and `404.html` for unknown paths.

Stack: GitHub (code) -> Vercel (website) -> Supabase (database, logins, lead-form function).
