import { INFO_EMAIL, WHATSAPP_DISPLAY } from '../../../data/contact'

/** Who the invoice is from. Address, bank details etc. are typed per invoice. */
export const FROM = { name: 'AE Seller', title: 'Software & IT Services', phone: WHATSAPP_DISPLAY, email: INFO_EMAIL, web: 'www.aeseller.com' }

export const PAGE_W = 794 // A4 at 96 dpi

export const invoiceNo = (n) => (n ? String(n).padStart(6, '0') : 'New')
export const money = (n, currency = 'USD') => {
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(Number(n) || 0)
  } catch {
    return `${currency} ${(Number(n) || 0).toFixed(2)}`
  }
}
const round = (n) => Math.round((Number(n) || 0) * 100) / 100
export function totals(inv) {
  const sub = round((inv.items || []).reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.qty) || 0), 0))
  const discount = Math.min(round(inv.discount), sub)
  const tax = round(((sub - discount) * (Number(inv.tax_rate) || 0)) / 100)
  return { sub, discount, tax, total: round(sub - discount + tax) }
}
/** "10 Dec 2026" for a yyyy-mm-dd date (no time, no time-zone shift). */
export const shortDay = (d) => (d ? new Date(`${String(d).slice(0, 10)}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '')
