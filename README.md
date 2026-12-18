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
| `/account` | signed-in clients | Send messages, see AE Seller's replies, edit profile, change password |
| `/admin` | admins | Overview, all website messages (search, status, reply, notes, delete), clients and admin roles |

Database: `supabase/migrations/20261218000000_portal.sql` (profiles with `role`, `lead_messages` threads,
Row Level Security so clients only see their own data and only admins see everything).

**First admin:** in Supabase > Authentication > Users > *Add user*, create `contact@aeseller.com` (or `arofficial2u@gmail.com`) with a password and
tick *Auto Confirm User*, then run `npx supabase db push` (the migration promotes those emails). Later admins:
promote them in the admin panel (*Clients & admins*), or in the SQL editor:
`update public.profiles set role = 'admin' where email = 'name@example.com';`

**Easy sign-up (no confirmation email):** Supabase > Authentication > Sign In / Providers > Email > turn off
*Confirm email*. Leave it on if you want to be sure every client owns their email address.

**Password reset links:** Supabase > Authentication > URL Configuration: Site URL `https://aeseller.com`, and add
`https://aeseller.com/**` and `http://localhost:5173/**` to Redirect URLs.

## Marketplace

`/marketplace` lists approved sellers (developers/agencies) and their services; `/marketplace/<slug>` is a seller's
page (`vercel.json` rewrites it to the prerendered `marketplace/profile.html` shell, which loads the data).

- Anyone signed in can create a seller profile in **My Account > Seller profile**: photo, bio, skills, rates,
  portfolio (with screenshots, stored in the public `marketplace` storage bucket) and services with prices.
- New sellers are **pending** until an admin approves them in **Admin > Marketplace** (approve, reject, hide, feature).
- Contact sharing: a seller's email/phone/WhatsApp is shown to signed-in users only; a buyer's request sends their
  name/email/phone to the seller (**My Account > Marketplace requests**). No payments in the app.
- **My Account > Settings > Delete my account** calls the `delete-account` Edge Function (required by Google Play).

Database: `supabase/migrations/20261219000000_marketplace.sql`. Deploy functions with
`npx supabase functions deploy <name> --no-verify-jwt --use-api`.

## Deploying

Hosting is **Vercel**, connected to this GitHub repo: every push to `main` deploys aeseller.com, and every
other branch/PR gets a preview URL. Settings live in `vercel.json`: `cleanUrls` and `trailingSlash: false`
(so `/about` serves `about.html`), 301 redirects for old URLs, cache headers, and `404.html` for unknown paths.

Stack: GitHub (code) -> Vercel (website) -> Supabase (database, logins, lead-form function).
