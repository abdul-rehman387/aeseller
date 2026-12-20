// Product form values <-> products table rows (no React here).
import { CATALOG } from './catalog'

export const PRODUCT_STATUS = { draft: 'Draft', pending: 'Waiting for check', published: 'Published', rejected: 'Not approved', archived: 'Archived' }

export const toSlug = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)

/** Discount percent for the form, from the saved prices ('' = no discount). */
export const discountOf = (price, sale) =>
  sale === null || sale === undefined || sale === '' || !(Number(price) > 0) || Number(sale) >= Number(price)
    ? ''
    : Math.round((1 - Number(sale) / Number(price)) * 10000) / 100

/**
 * What the buyer pays, from the form values: { price, sale, error }. `sale` is null without a discount.
 * The saved discount price is kept as it is while price and discount are unchanged.
 */
export function formPrices(f, initial) {
  const price = Math.round(Number(f.price || 0) * 100) / 100
  const off = Number(f.discount || 0)
  if (!(price >= 0) || !(off >= 0)) return { price, sale: null, error: 'Price and discount cannot be negative.' }
  if (off === 0 || price === 0) return { price, sale: null }
  if (off >= 100) return { price, sale: null, error: 'A 100% discount makes the product free. For a free product, set the regular price to 0 and leave the discount empty.' }
  const same = initial?.sale_price && Number(initial.price) === price && Number(initial.discount) === off
  const sale = same ? Number(initial.sale_price) : Math.round(price * (100 - off)) / 100
  if (sale <= 0) return { price, sale: null, error: 'This discount is too big for such a low price.' }
  return { price, sale: sale < price ? sale : null }
}

export const blankProduct = {
  id: null, title: '', slug: '', short_description: '', description: '', category: CATALOG[0].slug, subcategory: '',
  product_type: 'download', industries: [], tags: '', price: '', sale_price: '', discount: '', currency: 'USD', thumbnail_url: '',
  gallery: [], demo_url: '', seller_name: 'AE Seller', featured: false, bestseller: false, status: 'draft', file_name: '',
  delivery_note: '', delivery_link: '',
}

/** A products row and its delivery details as form values. */
export const toForm = (row, d) => ({
  ...blankProduct,
  ...row,
  tags: (row.tags || []).join(', '),
  price: row.price ?? '',
  sale_price: row.sale_price ?? '',
  discount: discountOf(row.price, row.sale_price),
  subcategory: row.subcategory || '',
  demo_url: row.demo_url || '',
  thumbnail_url: row.thumbnail_url || '',
  short_description: row.short_description || '',
  description: row.description || '',
  file_name: row.file_name || '',
  delivery_note: d?.note || '',
  delivery_link: d?.link || '',
})
