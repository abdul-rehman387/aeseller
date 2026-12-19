import { useState } from 'react'
import { getCategory, getSub, productPath } from '../../market/catalog'
import { Link } from 'react-router-dom'
import { Loading } from '../ui'
import { COLORS, bucket, cash, lastDays, lastMonths, loadBusiness, paidAt, revenueRows, sum, topGroups, useLoad } from './data'
import { Columns, Donut } from './charts'

const RANGES = [['7', '7 days'], ['30', '30 days'], ['90', '90 days'], ['12m', '12 months']]

const nicheOf = (p) => {
  const cat = getCategory(p?.category)
  return getSub(cat, p?.subcategory)?.name || cat?.name || 'Removed products'
}

/** Admin > Analytics: sales, orders, messages and sign-ups for a chosen period. */
export default function AdminAnalytics({ supabase }) {
  const { data, error } = useLoad(supabase, loadBusiness)
  const [range, setRange] = useState('30')
  if (!data) return error ? <p className="form-error">{error}</p> : <Loading />

  const buckets = range === '12m' ? lastMonths(12) : lastDays(Number(range))
  const from = range === '12m' ? `${buckets[0].key}-01` : buckets[0].key
  const start = new Date(`${from}T00:00:00`)
  const inRange = (iso) => new Date(iso) >= start
  const { currency, rows, mixed } = revenueRows(data.orders)
  const money = (n) => cash(n, currency)

  const revenue = bucket(rows, buckets, paidAt, (o) => o.total)
  const orders = bucket(data.orders, buckets, (o) => o.created_at)
  const messages = bucket(data.leads, buckets, (l) => l.created_at)
  const clients = bucket(data.clients, buckets, (c) => c.created_at)
  const paid = rows.filter((o) => inRange(paidAt(o)))
  const total = sum(revenue)
  const placed = data.orders.filter((o) => inRange(o.created_at))

  const byId = new Map(data.products.map((p) => [p.id, p]))
  const paidIds = new Set(paid.map((o) => o.id))
  const sold = data.items.filter((i) => paidIds.has(i.order_id))
  const viewed = [...data.products].sort((a, b) => b.view_count - a.view_count).filter((p) => p.view_count > 0).slice(0, 6)
  const most = Math.max(1, ...viewed.map((p) => p.view_count))

  return (
    <>
      <div className="ds-seg ds-filter" role="group" aria-label="Period">
        {RANGES.map(([v, l]) => <button key={v} type="button" className={range === v ? 'on' : ''} aria-pressed={range === v} onClick={() => setRange(v)}>{l}</button>)}
      </div>
      {error && <p className="form-error">{error}</p>}
      <div className="ds-stats">
        <Stat label="Revenue" value={money(total)} />
        <Stat label="Average order" value={paid.length ? money(total / paid.length) : '-'} />
        <Stat label="Orders placed" value={placed.length} />
        <Stat label="Orders completed" value={placed.length ? `${Math.round((placed.filter((o) => o.status === 'completed').length / placed.length) * 100)}%` : '-'} />
      </div>
      {mixed && <p className="pt-small pt-muted">Revenue is shown in {currency}. Orders in other currencies are in Reports.</p>}
      <div className="ds-two">
        <div className="pt-card"><h2>Revenue</h2><Columns data={revenue} color={COLORS.orange} name="Revenue" format={money} whole={false} /></div>
        <div className="pt-card"><h2>Orders</h2><Columns data={orders} color={COLORS.blue} name="Orders" /></div>
        <div className="pt-card"><h2>Messages</h2><Columns data={messages} color={COLORS.green} name="Messages" /></div>
        <div className="pt-card"><h2>New accounts</h2><Columns data={clients} color={COLORS.purple} name="New accounts" /></div>
        <div className="pt-card">
          <h2>Sales by category</h2>
          <Donut data={topGroups(sold, (i) => nicheOf(byId.get(i.product_id)), (i) => i.price)} caption="Sales" format={money} />
        </div>
        <div className="pt-card">
          <h2>Most viewed products (all time)</h2>
          {viewed.length === 0 ? <p className="pt-muted">No product views yet.</p> : (
            <ul className="ds-bars">
              {viewed.map((p) => (
                <li key={p.id}>
                  {p.status === 'published' ? <Link to={productPath(p.slug)} target="_blank">{p.title}</Link> : <span>{p.title}</span>}
                  <div><i style={{ width: `${(p.view_count / most) * 100}%`, background: COLORS.orange }} /></div><b>{p.view_count}</b>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  )
}

function Stat({ label, value }) {
  return <div className="pt-card ds-stat"><span>{label}</span><b>{value}</b></div>
}
