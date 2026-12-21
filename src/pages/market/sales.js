// A seller's own orders (no React components here).
import { fetchAll } from '../portal/dash/data'

export async function fetchSales(supabase) {
  return fetchAll(() => supabase.rpc('my_sales'))
}

/** Rows behind My orders and Revenue: the seller row (null = not a seller yet), sales and payment profile. */
export async function loadSales(supabase) {
  const { data } = await supabase.auth.getSession()
  const id = data.session?.user.id
  const [seller, payout, sales] = await Promise.all([
    supabase.from('seller_profiles').select('id, slug, status').eq('id', id).maybeSingle(),
    supabase.from('seller_payouts').select('method, account_number').eq('id', id).maybeSingle(),
    fetchSales(supabase),
  ])
  if (seller.error) throw seller.error
  if (payout.error) throw payout.error
  return { seller: seller.data, payout: payout.data, sales }
}

/** One entry per order, with only this seller's items and their total. Newest first. */
export function groupOrders(sales) {
  const map = new Map()
  for (const s of sales) {
    if (!map.has(s.order_no)) map.set(s.order_no, { ...s, items: [], total: 0 })
    const o = map.get(s.order_no)
    o.items.push(s)
    o.total = Math.round((o.total + Number(s.price)) * 100) / 100
  }
  return [...map.values()]
}

export const PAYOUT_METHODS = {
  bank: { label: 'Bank account', number: 'Account number / IBAN' },
  paypal: { label: 'PayPal', number: 'PayPal email' },
  payoneer: { label: 'Payoneer', number: 'Payoneer email' },
  wise: { label: 'Wise', number: 'Wise email or account number' },
  easypaisa: { label: 'Easypaisa', number: 'Easypaisa mobile number' },
  jazzcash: { label: 'JazzCash', number: 'JazzCash mobile number' },
}
/** "Bank account ending 4321" */
export const payoutName = (p) => `${PAYOUT_METHODS[p.method]?.label || p.method} ending ${p.account_number.slice(-4)}`
