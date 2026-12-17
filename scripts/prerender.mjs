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

const { render, ROUTES, PRIVATE_ROUTES, NOT_FOUND_ROUTE, getSeo, buildHeadTags } = await import(pathToFileURL(ssrEntry).href)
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

function page(url, seo) {
  const html = render(url)
  // Replacer functions, so "$&"-style sequences in page content are never treated as patterns.
  return template
    .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${escapeText(seo.title)}</title>`)
    .replace('<!--seo-->', () => headHtml(seo))
    .replace('<div id="root"></div>', () => `<div id="root">${html}</div>`)
}

// "/" -> index.html, "/about" -> about.html, "/insights/x" -> insights/x.html
// (firebase.json sets cleanUrls, so /about serves about.html).
function fileFor(routePath) {
  if (routePath === '/') return path.join(dist, 'index.html')
  return path.join(dist, `${routePath.slice(1)}.html`)
}

let count = 0
// Portal pages (/login, /account, /admin...) get a noindex shell; they stay out of the sitemap.
for (const route of [...ROUTES, ...PRIVATE_ROUTES]) {
  const out = fileFor(route.path)
  fs.mkdirSync(path.dirname(out), { recursive: true })
  fs.writeFileSync(out, page(route.path, getSeo(route.path)))
  count++
}

// Unknown URLs: Firebase serves 404.html with a 404 status.
fs.writeFileSync(path.join(dist, '404.html'), page(NOT_FOUND_ROUTE.path, getSeo(NOT_FOUND_ROUTE.path)))

const SITE = 'https://aeseller.com'
const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...ROUTES.map((r) =>
    [
      '  <url>',
      `    <loc>${r.path === '/' ? `${SITE}/` : SITE + r.path}</loc>`,
      ...(r.updated ? [`    <lastmod>${r.updated}</lastmod>`] : []),
      '  </url>',
    ].join('\n'),
  ),
  '</urlset>',
  '',
].join('\n')
fs.writeFileSync(path.join(dist, 'sitemap.xml'), sitemap)

fs.rmSync(path.join(root, 'dist-ssr'), { recursive: true, force: true })
console.log(`Prerendered ${count} pages (${PRIVATE_ROUTES.length} noindex portal pages) + 404.html, wrote sitemap.xml`)
