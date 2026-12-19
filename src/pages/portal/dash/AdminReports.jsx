import { useEffect, useState } from 'react'
import { Download, Printer } from 'lucide-react'
import { friendlyError } from '../../../lib/useAuth'
import { ORDER_STATUS, getCategory, getSub } from '../../market/catalog'
import { STATUS_LABELS, fmtDate } from '../format'
import { Loading } from '../ui'
import { dayKey, downloadCsv, fetchAll, lastDays } from './data'

const col = (label, get) => ({ label, get })
const REPORTS = {
  orders: {
    label: 'Orders and sales', table: 'orders', cols: '*, items:order_items(title)',
    columns: [
      col('Order', (r) => r.order_no), col('Date', (r) => fmtDate(r.created_at)), col('Buyer', (r) => r.name), col('Email', (r) => r.email), col('Phone', (r) => r.phone),
      col('Products', (r) => r.items.map((i) => i.title).join('; ')), col('Total', (r) => Number(r.total)), col('Currency', (r) => r.currency), col('Status', (r) => ORDER_STATUS[r.status]),
    ],
  },
  messages: {
    label: 'Messages and leads', table: 'leads', cols: 'id, created_at, name, email, phone, service, form, message, status',
    columns: [
      col('No.', (r) => r.id), col('Date', (r) => fmtDate(r.created_at)), col('Name', (r) => r.name), col('Email', (r) => r.email), col('Phone', (r) => r.phone),
      col('Service', (r) => r.service || 'General enquiry'), col('Source', (r) => r.form), col('Status', (r) => STATUS_LABELS[r.status] || r.status), col('Message', (r) => r.message),
    ],
  },
  clients: {
    label: 'Contacts', table: 'profiles', cols: 'id, created_at, full_name, username, email, phone, company, role',
    columns: [
      col('Joined', (r) => fmtDate(r.created_at)), col('Name', (r) => r.full_name), col('Username', (r) => r.username), col('Email', (r) => r.email),
      col('Phone', (r) => r.phone), col('Company', (r) => r.company), col('Role', (r) => r.role),
    ],
  },
  products: {
    label: 'Products', table: 'products', cols: '*',
    columns: [
      col('Added', (r) => fmtDate(r.created_at)), col('Product', (r) => r.title), col('Category', (r) => getCategory(r.category)?.name), col('Niche', (r) => getSub(getCategory(r.category), r.subcategory)?.name),
      col('Price', (r) => Number(r.price)), col('Discount price', (r) => (r.sale_price === null ? '' : Number(r.sale_price))), col('Currency', (r) => r.currency),
      col('Sold', (r) => r.sales_count), col('Views', (r) => r.view_count), col('Status', (r) => r.status),
    ],
  },
}
const PREVIEW = 50
const defaults = () => {
  const d = lastDays(30)
  return { from: d[0].key, to: d[29].key }
}

/** Admin > Reports: pick a list and dates, then download CSV (opens in Excel) or print. */
export default function AdminReports({ supabase }) {
  const [type, setType] = useState('orders')
  const [range, setRange] = useState(defaults)
  const [result, setResult] = useState({ key: '', rows: [], error: '' })
  const report = REPORTS[type]
  const key = `${type}|${range.from}|${range.to}`

  useEffect(() => {
    let on = true
    const { table, cols } = REPORTS[type]
    fetchAll(() => {
      let q = supabase.from(table).select(cols).order('created_at', { ascending: false }).order('id')
      if (range.from) q = q.gte('created_at', new Date(`${range.from}T00:00:00`).toISOString())
      if (range.to) q = q.lte('created_at', new Date(`${range.to}T23:59:59.999`).toISOString())
      return q
    })
      .then((rows) => on && setResult({ key, rows, error: '' }))
      .catch((e) => on && setResult({ key, rows: [], error: friendlyError(e) }))
    return () => {
      on = false
    }
  }, [supabase, type, range, key])

  const loading = result.key !== key
  const rows = loading ? [] : result.rows
  const totals = type === 'orders'
    ? Object.entries(rows.filter((r) => r.status === 'completed').reduce((m, r) => ({ ...m, [r.currency]: (m[r.currency] || 0) + Number(r.total) }), {}))
    : []

  return (
    <div className="pt-card ds-report">
      <div className="ds-form-row">
        <label className="pt-label">Report<select value={type} onChange={(e) => setType(e.target.value)}>{Object.entries(REPORTS).map(([k, r]) => <option key={k} value={k}>{r.label}</option>)}</select></label>
        <label className="pt-label">From<input type="date" value={range.from} max={range.to || undefined} onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))} /></label>
        <label className="pt-label">To<input type="date" value={range.to} min={range.from || undefined} onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))} /></label>
        <button type="button" className="btn btn-sm btn-ghost" onClick={() => setRange({ from: '', to: '' })}>All time</button>
        <button type="button" className="btn btn-sm" disabled={!rows.length} onClick={() => downloadCsv(`ae-seller-${type}-${dayKey(new Date())}.csv`, report.columns, rows)}><Download size={15} /> Download CSV</button>
        <button type="button" className="btn btn-sm btn-ghost" disabled={!rows.length} onClick={() => window.print()}><Printer size={15} /> Print</button>
      </div>
      {result.error && !loading && <p className="form-error">{result.error}</p>}
      {loading ? <Loading /> : (
        <>
          <p className="pt-muted pt-small ds-report-sum">
            {rows.length} {rows.length === 1 ? 'row' : 'rows'}
            {totals.map(([c, v]) => ` · completed sales ${c} ${v.toFixed(2)}`)}
            {rows.length > PREVIEW && ` · showing the first ${PREVIEW}; the CSV has all of them`}
          </p>
          {rows.length > 0 && (
            <div className="pt-table-wrap">
              <table className="pt-table ds-clip">
                <thead><tr>{report.columns.map((c) => <th key={c.label}>{c.label}</th>)}</tr></thead>
                <tbody>{rows.slice(0, PREVIEW).map((r) => <tr key={r.id}>{report.columns.map((c) => <td key={c.label}>{c.get(r) ?? ''}</td>)}</tr>)}</tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  )
}
