# AE Seller website (aeseller.com)

React 19 + Vite site, prerendered to static HTML at build time and hosted on Firebase Hosting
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

## Deploying

Pushing to `main` builds and deploys hosting via `.github/workflows/firebase-hosting-merge.yml`.
Manual deploy: `npm run build && firebase deploy --only hosting`.

`firebase.json` sets `cleanUrls` and `trailingSlash: false` (so `/about` serves `about.html`), redirects
`/checkout` to `/contact`, and sets long cache headers for hashed assets and fonts.
