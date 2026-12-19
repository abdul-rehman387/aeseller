// Data helpers for the dashboards (no React components here).
import { useCallback, useEffect, useState } from 'react'
import { friendlyError } from '../../../lib/useAuth'

export const COLORS = { orange: '#f85606', blue: '#2563eb', green: '#16a34a', purple: '#7c3aed', grey: '#94a3b8' }
/** Fixed order (checked for colour-blind separation); anything past four folds into "Other". */
export const SERIES = [COLORS.orange, COLORS.blue, COLORS.green, COLORS.purple]

const PAGE = 1000
const MAX_ROWS = 20000

/** Read every row of a query (PostgREST returns at most 1000 at a time). `make` builds a fresh query. */
export async function fetchAll(make) {
  const out = []
  for (let from = 0; from < MAX_ROWS; from += PAGE) {
    const { data, error } = await make().range(from, from + PAGE - 1)
    if (error) throw error
    out.push(...(data || []))
    if (!data || data.length < PAGE) break
  }
  return out
}

/** Loads with `fn(supabase)`; { data, error, reload }. `fn` must be a module-level function. */
export function useLoad(supabase, fn) {
  const [state, setState] = useState({ data: null, error: '' })
  const reload = useCallback(
    () =>
      fn(supabase)
        .then((data) => setState({ data, error: '' }))
        .catch((e) => setState((s) => ({ ...s, error: friendlyError(e) }))),
    [supabase, fn],
  )
  useEffect(() => {
    reload()
  }, [reload])
  return { ...state, reload }
}

/** Rows behind the admin dashboard, analytics and calendar. */
export async function loadBusiness(supabase) {
  const all = (table, cols) => fetchAll(() => supabase.from(table).select(cols).order('created_at', { ascending: false }).order('id'))
  const [orders, leads, clients, products, items] = await Promise.all([
    all('orders', 'id, order_no, email, name, status, total, currency, lead_id, created_at, completed_at'),
    all('leads', 'id, name, email, service, form, status, created_at'),
    all('profiles', 'id, full_name, email, role, created_at'),
    all('products', 'id, slug, title, category, subcategory, status, price, sale_price, currency, thumbnail_url, sales_count, view_count, created_at'),
    fetchAll(() => supabase.from('order_items').select('id, order_id, product_id, title, price, currency').order('id')),
  ])
  return { orders, leads, clients, products, items }
}

/* ------------------------------------------------------------------ dates */

const pad = (n) => String(n).padStart(2, '0')
/** Local calendar day, "2026-12-19". */
export const dayKey = (d) => {
  const x = d instanceof Date ? d : new Date(d)
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`
}
const monthKey = (d) => dayKey(d).slice(0, 7)

export function lastDays(n, offset = 0) {
  const now = new Date()
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset - (n - 1 - i))
    return { key: dayKey(d), label: d.toLocaleDateString('en', { day: 'numeric', month: 'short' }) }
  })
}
export function lastMonths(n) {
  const now = new Date()
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (n - 1 - i), 1)
    return { key: monthKey(d), label: d.toLocaleDateString('en', { month: 'short' }), title: d.toLocaleDateString('en', { month: 'long', year: 'numeric' }) }
  })
}

/** Sum rows into day or month buckets. */
export function bucket(rows, buckets, dateOf, valueOf = () => 1) {
  const byMonth = buckets[0]?.key.length === 7
  const m = new Map(buckets.map((b) => [b.key, 0]))
  for (const r of rows) {
    const at = dateOf(r)
    if (!at) continue
    const k = byMonth ? monthKey(at) : dayKey(at)
    if (m.has(k)) m.set(k, m.get(k) + Number(valueOf(r)))
  }
  return buckets.map((b) => ({ ...b, value: m.get(b.key) }))
}
export const sum = (list) => list.reduce((t, x) => t + x.value, 0)

/** Revenue is reported in the currency most completed orders use (amounts are never mixed). */
export function revenueRows(orders) {
  const done = orders.filter((o) => o.status === 'completed' && Number(o.total) > 0)
  const n = {}
  for (const o of done) n[o.currency] = (n[o.currency] || 0) + 1
  const currency = Object.keys(n).sort((a, b) => n[b] - n[a])[0] || 'USD'
  return { currency, rows: done.filter((o) => o.currency === currency), mixed: Object.keys(n).length > 1 }
}
export const paidAt = (o) => o.completed_at || o.created_at

/** Count by name, biggest first; the fourth slice onwards becomes "Other". */
export function topGroups(rows, nameOf, valueOf = () => 1) {
  const m = new Map()
  for (const r of rows) m.set(nameOf(r), (m.get(nameOf(r)) || 0) + Number(valueOf(r)))
  const list = [...m].map(([name, value]) => ({ name, value })).filter((x) => x.value > 0).sort((a, b) => b.value - a.value)
  const top = list.slice(0, list.length > 4 ? 3 : 4).map((x, i) => ({ ...x, color: SERIES[i] }))
  const rest = list.slice(top.length).reduce((t, x) => t + x.value, 0)
  return rest ? [...top, { name: 'Other', value: rest, color: COLORS.grey }] : top
}

export const compact = (n) =>
  Math.abs(n) >= 10000 ? new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n) : new Intl.NumberFormat('en', { maximumFractionDigits: 2 }).format(n)
export const cash = (n, currency = 'USD') => {
  try {
    return new Intl.NumberFormat('en', { style: 'currency', currency, maximumFractionDigits: n % 1 ? 2 : 0 }).format(n)
  } catch {
    return `${currency} ${n}`
  }
}

/** "12 min ago" style time for activity lists. */
export function ago(iso) {
  const s = Math.max(0, (Date.now() - Date.parse(iso)) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  if (s < 7 * 86400) return `${Math.floor(s / 86400)} d ago`
  return new Date(iso).toLocaleDateString('en', { day: 'numeric', month: 'short' })
}

/** Download rows as CSV. Cells that a spreadsheet would run as a formula are neutralised. */
export function downloadCsv(name, columns, rows) {
  const cell = (v) => {
    let s = v === null || v === undefined ? '' : String(v)
    if (typeof v !== 'number' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const csv = [columns.map((c) => cell(c.label)), ...rows.map((r) => columns.map((c) => cell(c.get(r))))].map((r) => r.join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
