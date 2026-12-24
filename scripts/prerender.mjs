// Build step 3 of 3 (see "build" in package.json):
//   1. vite build                 -> dist/ (client bundle + index.html template)
//   2. vite build --ssr ...       -> dist-ssr/entry-server.js
//   3. node scripts/prerender.mjs -> one static HTML file per route, 404.html and sitemap.xml
//
// Each page gets its own <title>, meta/OG/Twitter tags, canonical link and JSON-LD, and
// the rendered React markup, which main.jsx then hydrates in the browser.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const ssrEntry = path.join(root, 'dist-ssr', 'entry-server.js')

const { render, ROUTES, PRIVATE_ROUTES, NOT_FOUND_ROUTE, getSeo, buildHeadTags, productSeo, blogSeo, BLOG_LIST_COLS, storePageProducts, PRODUCT_LIST_COLS, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } =
  await import(pathToFileURL(ssrEntry).href)
const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8')

const escapeAttr = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const escapeText = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
// Keep JSON-LD from closing the <script> element early.
const escapeJson = (s) => s.replace(/</g, '\\u003c')

function headHtml(seo) {
  return buildHeadTags(seo)
    .map((t) => {
      const attrs = Object.entries(t.attrs)
        .map(([k, v]) => ` ${k}="${escapeAttr(v)}"`)
        .join('')
      if (t.tag === 'script') return `<script${attrs} data-seo>${escapeJson(t.text)}</script>`
      return `<${t.tag}${attrs} data-seo />`
    })
    .join('\n    ')
}

const jsonScript = (id, value) => (value ? `<script type="application/json" id="${id}">${escapeJson(JSON.stringify(value))}</script>` : '')

function page(url, seo, { product = null, list = null, blogs = null, post = null } = {}) {
  const html = render(url, { product, list, blogs, post })
  const data = jsonScript('ae-product', product) + jsonScript('ae-products', list) + jsonScript('ae-blogs', blogs) + jsonScript('ae-blog-post', post)
  // Replacer functions, so "$&"-style sequences in page content are never treated as patterns.
  return template
    .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${escapeText(seo.title)}</title>`)
    .replace('<!--seo-->', () => headHtml(seo))
    .replace('<div id="root"></div>', () => `<div id="root">${html}</div>${data}`)
}

// "/" -> index.html, "/about" -> about.html, "/insights/x" -> insights/x.html
// (vercel.json sets cleanUrls, so /about serves about.html).
function fileFor(routePath) {
  if (routePath === '/') return path.join(dist, 'index.html')
  return path.join(dist, `${routePath.slice(1)}.html`)
}

// Marketplace products published at build time get their own HTML with full <head> (title,
// canonical, Product JSON-LD) and a sitemap entry. Products added later are served by the
// /marketplace/product shell (vercel.json rewrite) until the next deploy.
// Read with the public key, so only published products come back (RLS).
let products = []
let productsLoaded = false
try {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/products?status=eq.published&select=*&order=created_at.desc&limit=5000`,
    { headers: { apikey: SUPABASE_PUBLISHABLE_KEY }, signal: AbortSignal.timeout(15000) },
  )
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  products = await res.json()
  productsLoaded = true
} catch (e) {
  console.warn(`prerender: could not load marketplace products (${e.message}); product pages use the shell`)
}
// Blog posts written in the admin panel: same idea as products (own page + sitemap entry once built).
let blogs = []
try {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/blog_posts?status=eq.published&published_at=lte.${encodeURIComponent(new Date().toISOString())}&select=*&order=published_at.desc&limit=1000`,
    { headers: { apikey: SUPABASE_PUBLISHABLE_KEY }, signal: AbortSignal.timeout(15000) },
  )
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  blogs = (await res.json()).filter((b) => /^[a-z0-9][a-z0-9-]{2,79}$/.test(b.slug) && !ROUTES.some((r) => r.path === `/insights/${b.slug}`))
} catch (e) {
  console.warn(`prerender: could not load blog posts (${e.message}); new articles use the shell`)
}
const BLOG_COLS = BLOG_LIST_COLS.split(', ')
const blogRows = blogs.map((b) => Object.fromEntries(BLOG_COLS.map((c) => [c, b[c]])))
// Pages that list articles (the browser loads the latest list anyway).
const BLOG_PAGES = new Set(['/', '/insights'])

const LIST_COLS = PRODUCT_LIST_COLS.split(', ')
const listRow = (p) => Object.fromEntries(LIST_COLS.map((c) => [c, p[c]]))
const MAX_LISTED = 200 // keeps store pages small; the browser loads the full list anyway

// Categories without products stay open to visitors but are noindex and out of the sitemap until the
// first deploy after a product is published in them.
const emptyPages = new Set()

let count = 0
// Portal pages (/login, /account, /admin...) get a noindex shell; they stay out of the sitemap.
for (const route of [...ROUTES, ...PRIVATE_ROUTES]) {
  const rows = productsLoaded ? storePageProducts(route.path, products) : null
  const seo = getSeo(route.path)
  if (rows && !rows.length && route.path !== '/marketplace') {
    emptyPages.add(route.path)
    seo.robots = 'noindex, follow'
  }
  const list = rows && { path: route.path, rows: rows.slice(0, MAX_LISTED).map(listRow) }
  const out = fileFor(route.path)
  fs.mkdirSync(path.dirname(out), { recursive: true })
  const withBlogs = BLOG_PAGES.has(route.path) || route.path.startsWith('/insights/')
  fs.writeFileSync(out, page(route.path, seo, { list, blogs: withBlogs && blogRows.length ? blogRows : null }))
  count++
}

for (const p of products) {
  if (!/^[a-z0-9][a-z0-9-]{2,79}$/.test(p.slug)) continue
  const seo = productSeo(p)
  const out = fileFor(seo.route.path)
  fs.mkdirSync(path.dirname(out), { recursive: true })
  fs.writeFileSync(out, page(seo.route.path, seo, { product: p }))
  count++
}

for (const b of blogs) {
  const seo = blogSeo(b)
  const out = fileFor(seo.route.path)
  fs.mkdirSync(path.dirname(out), { recursive: true })
  fs.writeFileSync(out, page(seo.route.path, seo, { blogs: blogRows, post: b }))
  count++
}

// Unknown URLs: Vercel serves 404.html with a 404 status.
fs.writeFileSync(path.join(dist, '404.html'), page(NOT_FOUND_ROUTE.path, getSeo(NOT_FOUND_ROUTE.path)))

const SITE = 'https://aeseller.com'
const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...ROUTES.filter((r) => !emptyPages.has(r.path)).map((r) =>
    [
      '  <url>',
      `    <loc>${r.path === '/' ? `${SITE}/` : SITE + r.path}</loc>`,
      ...(r.updated ? [`    <lastmod>${r.updated}</lastmod>`] : []),
      '  </url>',
    ].join('\n'),
  ),
  ...blogs.map((b) =>
    [
      '  <url>',
      `    <loc>${SITE}/insights/${b.slug}</loc>`,
      `    <lastmod>${String(b.updated_at).slice(0, 10)}</lastmod>`,
      '  </url>',
    ].join('\n'),
  ),
  ...products.map((p) =>
    [
      '  <url>',
      `    <loc>${SITE}/marketplace/product/${p.slug}</loc>`,
      `    <lastmod>${String(p.updated_at).slice(0, 10)}</lastmod>`,
      '  </url>',
    ].join('\n'),
  ),
  '</urlset>',
  '',
].join('\n')
fs.writeFileSync(path.join(dist, 'sitemap.xml'), sitemap)

fs.rmSync(path.join(root, 'dist-ssr'), { recursive: true, force: true })
console.log(`Prerendered ${count} pages (${PRIVATE_ROUTES.length} portal/shell pages, ${products.length} products, ${blogs.length} admin blog posts, ${emptyPages.size} empty categories hidden from search) + 404.html, wrote sitemap.xml`)
