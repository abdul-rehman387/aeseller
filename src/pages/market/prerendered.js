// Store and product pages are prerendered with their content (scripts/prerender.mjs). The same rows
// are embedded in the page as JSON so the first client render matches that HTML; fresh data then
// replaces them.
let row
let list

function embedded(id) {
  if (typeof document === 'undefined') return null
  try {
    return JSON.parse(document.getElementById(id)?.textContent || 'null')
  } catch {
    return null
  }
}

export function setPrerenderedProduct(product) {
  row = product
}

export function prerenderedProduct(slug) {
  if (row === undefined) row = embedded('ae-product')
  return row?.slug === slug ? row : null
}

/** `data`: { path, rows } for one store page. */
export function setPrerenderedList(data) {
  list = data
}

/** Products embedded in the page at `path`, or null (then the page shows its loading state). */
export function prerenderedList(path) {
  if (list === undefined) list = embedded('ae-products')
  return list?.path === path ? list.rows : null
}
