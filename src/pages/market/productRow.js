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

export const blankProduct = {
  id: null, title: '', slug: '', short_description: '', description: '', category: CATALOG[0].slug, subcategory: '',
  product_type: 'download', industries: [], tags: '', price: '', sale_price: '', currency: 'USD', thumbnail_url: '',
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
  subcategory: row.subcategory || '',
  demo_url: row.demo_url || '',
  thumbnail_url: row.thumbnail_url || '',
  short_description: row.short_description || '',
  description: row.description || '',
  file_name: row.file_name || '',
  delivery_note: d?.note || '',
  delivery_link: d?.link || '',
})
