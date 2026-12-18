import { buildHeadTags } from '../seo/routes'

/** Replace the data-seo tags in <head> with the ones for `seo` (see getSeo / productSeo). */
export function applyHead(seo) {
  document.title = seo.title
  document.head.querySelectorAll('[data-seo]').forEach((el) => el.remove())
  for (const t of buildHeadTags(seo)) {
    const el = document.createElement(t.tag)
    for (const [k, v] of Object.entries(t.attrs)) el.setAttribute(k, v)
    if (t.text) el.textContent = t.text
    el.setAttribute('data-seo', '')
    document.head.appendChild(el)
  }
}
