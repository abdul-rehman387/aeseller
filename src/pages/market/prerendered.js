// Product pages are prerendered with their content (scripts/prerender.mjs). The same row is embedded
// in the page as JSON so the first client render matches that HTML; fresh data then replaces it.
let row

export function setPrerenderedProduct(product) {
  row = product
}

export function prerenderedProduct(slug) {
  if (row === undefined && typeof document !== 'undefined') {
    try {
      row = JSON.parse(document.getElementById('ae-product')?.textContent || 'null')
    } catch {
      row = null
    }
  }
  return row?.slug === slug ? row : null
}
