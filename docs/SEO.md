# SEO system

How search-engine metadata, prerendering, sitemaps and monitoring work on aeseller.com.

## How it works

| Piece | File | What it does |
|---|---|---|
| Route table + JSON-LD | `src/seo/routes.js` | One entry per public URL (title, description, crumbs, service, FAQ, `updated`) plus site constants (`SAME_AS`, emails, office addresses) and the JSON-LD builders: Organization, WebSite, BreadcrumbList, Service, FAQPage, BlogPosting. Single source of truth. |
| Head tags | `src/components/Seo.jsx` | Renders title/meta/canonical/OG/Twitter/JSON-LD; updates `<head>` on client navigation (`data-seo` tags). |
| Article meta | `src/data/blogPosts.js` | `metaDescription` per article (120-160 chars); falls back to the card text. |
| SSR entry | `src/entry-server.jsx` | Renders the app with `StaticRouter` at build time. |
| Prerender | `scripts/prerender.mjs` | Writes `dist/<route>.html` (real content + head), `404.html`, `sitemap.xml`. `robots.txt` is static in `public/`. |
| Hosting | `vercel.json` | Vercel (deploys from GitHub `main`): clean URLs, no trailing slash, real 404s, 301s for legacy equivalents |
| Lead form API | `supabase/functions/lead/index.ts` | Supabase Edge Function: validates the forms, drops spam (honeypot + timing), saves to the `leads` table, emails contact@aeseller.com via SMTP. |

`npm run build` = client build -> SSR build -> prerender. The browser hydrates the prerendered HTML (`src/main.jsx`).

## Adding or changing a page

1. Add the `<Route>` in `src/App.jsx`.
2. Add an entry in `src/seo/routes.js` (unique title <= 60 chars, unique description 120-160 chars, `crumbs` matching the visible breadcrumb, `service` only if it is a real service).
3. When content changes meaningfully, set `updated: 'YYYY-MM-DD'` (becomes `<lastmod>`). Never guess dates.
4. `npm run build && npm run test:seo` must pass.

Components must not read `window`/`document` during render (only in effects) or prerendering will fail. Pages whose output depends on the URL query use `prerender: false`.

## Commands

| Command | Purpose |
|---|---|
| `npm run build` | Build + prerender + sitemap/robots |
| `npm run test:seo` | Static checks on `dist/`: titles, descriptions, canonicals, one H1, JSON-LD, OG tags, alt text, internal links, sitemap/noindex consistency |
| `npm run check` | lint + build + test:seo |
| `node scripts/seo-live-check.mjs [url]` | Crawl a live/preview deployment: status codes, redirects, legacy 404s, robots/sitemap content types |
| `GSC_CREDENTIALS=key.json node scripts/gsc-report.mjs [--inspect]` | Search Console report (needs owner setup below) |

`.github/workflows/seo-monitor.yml` runs the build checks on every PR and the live check weekly (read-only).

## Legacy URLs

The domain previously hosted a WooCommerce store and an unrelated blog (~570 URLs in the Wayback Machine). `vercel.json` 301-redirects the few with a real equivalent (`/about-us`, `/contact-2`, `/privacy-policy(-2)`, `/terms-and-conditions`, `/blog`, `/brand/ae-seller` -> `/about`, plus `/checkout` -> `/contact` since the checkout page was removed). Everything else returns 404 from `404.html` (static hosting sends 404 rather than 410; Google treats 404 the same in practice). Never redirect obsolete URLs to the homepage.

## Hosting: Vercel

Vercel is connected to `abdul-rehman387/aeseller`: pushing to `main` deploys live, other branches get preview URLs.

**Domain:** in Vercel > Project > Settings > Domains, set `aeseller.com` as the primary domain and
`www.aeseller.com` to **Redirect to aeseller.com** (308). Every canonical URL, the sitemap and structured data use
`https://aeseller.com`, so the apex must be the one that serves pages.

After a deploy, run `node scripts/seo-live-check.mjs` and submit `https://aeseller.com/sitemap.xml` in Search Console.

**Lead forms / portal:** Supabase project `bmsmomoaagrzmozayoqt`; see "Lead forms" and "Client portal" in README.md.

## Search Console API setup (owner)

1. Verify a **Domain property** `aeseller.com` in Search Console via DNS TXT record (covers http/https/www).
2. Google Cloud console: create a project, enable **Google Search Console API**, create a **service account**, download its JSON key. Keep the key out of git (`gsc-service-account*.json` is ignored).
3. Search Console > Settings > Users and permissions: add the service-account email with **Restricted** (read) permission.
4. Run the report command above. Do not use the Google Indexing API for these pages - it only supports JobPosting/BroadcastEvent content.

## SEO plan (from the audit of 2026-12-20)

**Done:** empty categories hidden from search, products in the store HTML, share image, smaller photos, new titles,
article <-> service links.

**To do, in order**
1. Vercel > Domains: `aeseller.com` = Production, `www.aeseller.com` = 308 redirect to `aeseller.com`. Then Supabase >
   Authentication > URL Configuration: Site URL `https://aeseller.com`, Redirect URLs include `https://aeseller.com/**`.
2. Search Console: domain property, submit the sitemap, create the API key (see "Search Console API setup").
3. POS, ERP and AI agent pages: add cost and timeline, custom vs ready-made, a real case study, security and technology.
4. Articles: real author and `published` date in `src/data/blogPosts.js`; expand the short ones.
5. Real social profile links in `SAME_AS` (`src/seo/routes.js`).
6. Upload the large product pictures again so they are saved as small WebP files.
7. Real profiles and reviews on directories such as Clutch and G2.

**Page ideas** (from competitor gaps; re-rank with Search Console data): POS software cost; custom POS vs Square, Shopify POS
and Lightspeed; ERP cost and timeline; custom ERP vs Odoo; AI agent vs chatbot; n8n vs Make vs Zapier; restaurant POS;
pharmacy POS with batch and expiry; connecting a POS to Shopify or WooCommerce; software company in Coquitlam / Vancouver.

**Every week**
1. `node scripts/seo-live-check.mjs` - the live site.
2. `GSC_CREDENTIALS=key.json node scripts/gsc-report.mjs` - Search Console (after step 2 above).
3. `lighthouse https://aeseller.com/ --view` - speed.
4. Improve one page that ranks on positions 5-20, or has many impressions and few clicks.

## Rollback

All changes are build-time. To revert prerendering only: set `"build": "vite build"` in `package.json` and add an SPA rewrite in `vercel.json` (this also restores the soft-404 problem).

## Changelog - 2026-12-20 audit fixes

- Empty store categories are `noindex, follow` and left out of the sitemap. The build decides this from the published
  products (`storePageProducts()` + `scripts/prerender.mjs`), so a category opens to Google on the **next deploy** after its
  first product is published. If products cannot be loaded at build time, nothing is hidden.
- Store and category pages are prerendered with their products (embedded as `#ae-products`), so every product has a normal link.
- Default share image `public/og-cover.png` (1200x630); Twitter card is always `summary_large_image`.
- New titles: home, industries, POS, ERP, AI agents.
- Article <-> service links: edit `src/data/relatedLinks.js` when adding an article or service.
- Photos converted to WebP. New uploads are shrunk to WebP (max 1600 px) in the browser before upload.
- `seo-live-check.mjs`: accepts 301 or 308, and no longer expects `/cart` to be gone.

## Changelog - 2026-12-20 digital products marketplace

- `/marketplace` is now the digital products store (`CollectionPage`); the developer directory moved to `/seller/developers` (old address redirects).
- 43 new indexable category/subcategory pages (`STORE_ROUTES` in `src/seo/routes.js`), each with its own title, description and breadcrumbs.
- Product pages: `productSeo()` builds title, description, canonical, Open Graph and `Product` + `Offer` (+ `AggregateRating` when reviewed) JSON-LD. Published products are fetched at build time, prerendered and added to the sitemap.
- Header: Home | Services | Marketplace | Technologies | Portfolio | About Us | Login. Industries and Insights stay linked from the footer.
- `/cart` and `/wishlist` are noindex.

## Changelog - 2026-12-19 brand name: AE Seller - Advanced Enterprise Seller

- New logo (tagline "Advanced Enterprise"): `src/assets/AE-Seller-Logo(.light).webp`, full PNG `public/ae-seller-logo-full.png`.
- Name: brand stays **AE Seller**; full name **Advanced Enterprise Seller** (was "Advanced Enterprise Solutions").
  Updated: home title/description, Organization + WebSite `alternateName`, Organization `image`, site description,
  FAQ answer, home eyebrow, About intro, footer copyright, logo alt text, `application-name` meta.
- Off-site: use exactly "AE Seller" (and "Advanced Enterprise Seller" where a full name fits) on Google Business
  Profile, LinkedIn, Facebook, directories and the Play Store listing, so Google links them to one brand.

## Changelog - 2026-12-18 portal, Supabase, Vercel only

- Firebase removed (`firebase.json`, `.firebaserc`, Firebase workflows). Hosting is Vercel; redirects and cache headers moved to `vercel.json`.
- Lead forms -> Supabase Edge Function `lead` (saves to `leads`, emails contact@aeseller.com).
- Client portal (`/login`, `/signup`, `/account`) and admin panel (`/admin`): noindex, not in the sitemap.

## Changelog - 2026-12-17 rebuild + SEO pass

Source rebuilt from the live 2026-11-20 deployment (the October code in git was out of date); all 61 prerendered pages matched live before the SEO changes below.

**Added**
- POS Software and ERP Software pages (`/pos-software`, `/erp-software`) with Service + FAQ schema.
- `Seo.jsx`, `ServiceExtras`, `HeroCtas`, `WhatsAppFloat`, `useLeadForm` (posts to the Supabase `lead` Edge Function, which saves to the `leads` table and emails contact@aeseller.com).
- Self-hosted fonts (`public/fonts`), responsive WebP portfolio mockups.
- `metaDescription` for all 9 articles (were 80-98 chars, now 140-154).
- Office addresses (Coquitlam, Karachi) as `PostalAddress` in Organization JSON-LD.
- `/checkout` -> `/contact` 301.

**Removed**
- Checkout, pricing section, Stripe/PayPal (no longer on the live site).

**Changed**
- `seo-check.mjs`: `alt=""` counts as decorative; only a missing `alt` attribute warns. Result: 60 pages, 0 errors, 0 warnings.

## Changelog - 2026-10-18 SEO implementation

**Added**
- `src/seo/site.js`, `src/seo/routes.js`, `src/seo/head.js` - centralized metadata + JSON-LD for 58 indexable URLs.
- `src/components/SeoManager.jsx` - client head sync.
- `src/pages/NotFound.jsx` + catch-all route - real 404 page (noindex).
- `src/entry-server.jsx`, `scripts/prerender.mjs` - static HTML per route, `404.html`, `sitemap.xml`, `robots.txt`.
- `src/lib/firebase.js` - Firebase app initialization (project `ae-seler`); `firebase` npm package.
- `scripts/seo-check.mjs`, `scripts/seo-live-check.mjs`, `scripts/gsc-report.mjs`, `.github/workflows/seo-monitor.yml`.

**Changed**
- `index.html` - static title/description replaced by `<!--seo-head-->` placeholder filled per route.
- `src/main.jsx` - hydrate prerendered HTML.
- `src/App.jsx` - `AppRoutes` split out for SSR; `SeoManager`; 404 route; Checkout lazy-loaded (Stripe/PayPal no longer load on every page).
- `src/pages/Home.jsx` - hero eyebrow/H1/lead and services H2 repositioned to "software development company"; blog cards link to their articles; privacy link fixed.
- `src/pages/BlogArticle.jsx` - unknown slug renders the shared 404 page.
- 45 "Book a Free Consultation"/"Start Your Project" CTAs across pages, footer and MobileApp now go to `/contact` (were `/`).
- `src/pages/Checkout.jsx` - Terms link fixed (`href="#"`).
- `Header.jsx`, `Footer.jsx` - logo alt "AE Seller Center" -> "AE Seller".
- `public/portfolio/*/*.html` (6 demo bundles) - `noindex` meta added.
- `firebase.json`, `.firebaserc`, Firebase workflows - hosting moved from Vercel to Firebase project `ae-seler`; cleanUrls, no trailing slash, removed catch-all rewrite, legacy 301s, asset caching. `vercel.json` removed.
- `package.json` - build pipeline, `test:seo`, `check` scripts. `.gitignore` - GSC keys and reports.
