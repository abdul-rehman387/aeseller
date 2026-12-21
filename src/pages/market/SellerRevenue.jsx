import { useState } from 'react'
import { Loading } from '../portal/ui'
import { COLORS, ago, bucket, cash, lastDays, lastMonths, paidAt, sum, topGroups, useLoad } from '../portal/dash/data'
import { Columns, Donut } from '../portal/dash/charts'
import { ORDER_STATUS } from './catalog'
import { StartSelling } from './SellerDashboard'
import { groupOrders, loadSales, payoutName } from './sales'

const RANGES = [['7', '7 days'], ['30', '30 days'], ['90', '90 days'], ['12m', '12 months']]

/** Account > Analytics & revenue: what this seller's orders brought in. */
export default function SellerRevenue({ supabase, profile, go }) {
  const { data, error, reload } = useLoad(supabase, loadSales)
  const [range, setRange] = useState('30')
  const [picked, setPicked] = useState('')
  if (!data) return error ? <p className="form-error">{error}</p> : <Loading />
  if (!data.seller) return <StartSelling supabase={supabase} profile={profile} onDone={reload} />

  // Amounts in different currencies are never added together.
  const currencies = [...new Set(data.sales.map((s) => s.currency))]
  const currency = currencies.includes(picked) ? picked : currencies[0] || 'USD'
  const money = (n) => cash(n, currency)
  const orders = groupOrders(data.sales.filter((s) => s.currency === currency))
  const buckets = range === '12m' ? lastMonths(12) : lastDays(Number(range))
  const start = new Date(`${range === '12m' ? `${buckets[0].key}-01` : buckets[0].key}T00:00:00`)
  const completed = orders.filter((o) => o.status === 'completed')
  const paid = completed.filter((o) => new Date(paidAt(o)) >= start)
  const total = (list) => list.reduce((t, o) => t + o.total, 0)
  const waiting = orders.filter((o) => o.status === 'pending')
  const revenue = bucket(completed, buckets, paidAt, (o) => o.total)
  const placed = bucket(orders, buckets, (o) => o.created_at)

  return (
    <>
      <div className="ds-seg ds-filter" role="group" aria-label="Period">
        {RANGES.map(([v, l]) => <button key={v} type="button" className={range === v ? 'on' : ''} aria-pressed={range === v} onClick={() => setRange(v)}>{l}</button>)}
      </div>
      {currencies.length > 1 && (
        <div className="ds-seg ds-filter" role="group" aria-label="Currency">
          {currencies.map((c) => <button key={c} type="button" className={c === currency ? 'on' : ''} aria-pressed={c === currency} onClick={() => setPicked(c)}>{c}</button>)}
        </div>
      )}
      {error && <p className="form-error">{error}</p>}
      <div className="ds-stats">
        <Stat label="Revenue in this period" value={money(sum(revenue))} />
        <Stat label="Revenue, all time" value={money(total(completed))} />
        <Stat label="Waiting for payment" value={money(total(waiting))} />
        <Stat label="Orders in this period" value={sum(placed)} />
      </div>
      <div className="pt-card st-payline">
        <div>
          <strong>{data.payout ? `Paid out to: ${payoutName(data.payout)}` : 'Where should we pay you?'}</strong>
          <p className="pt-small pt-muted">Revenue is the full price of your completed orders, before any AE Seller fee.</p>
        </div>
        <button type="button" className={`btn btn-sm${data.payout ? ' btn-ghost' : ''}`} onClick={() => go('settings')}>{data.payout ? 'Change' : 'Add payment details'}</button>
      </div>
      <div className="ds-two">
        <div className="pt-card"><h2>Revenue</h2><Columns data={revenue} color={COLORS.orange} name="Revenue" format={money} whole={false} /></div>
        <div className="pt-card"><h2>Orders</h2><Columns data={placed} color={COLORS.blue} name="Orders" /></div>
        <div className="pt-card">
          <h2>Revenue by product</h2>
          <Donut data={topGroups(paid.flatMap((o) => o.items), (i) => i.title, (i) => i.price)} caption="Revenue" format={money} />
        </div>
        <div className="pt-card">
          <div className="ds-card-head">
            <h2>Latest orders</h2>
            <button type="button" className="st-link" onClick={() => go('sales')}>View all</button>
          </div>
          <SalesList orders={orders} go={go} />
        </div>
      </div>
    </>
  )
}

/** Short list of the newest orders with their amounts (also on the dashboard). */
export function SalesList({ orders, go }) {
  if (!orders.length) return <p className="pt-muted">No orders yet.</p>
  return (
    <ul className="pt-list">
      {orders.slice(0, 5).map((o) => (
        <li key={o.order_no}>
          <button type="button" className="pt-row" onClick={() => go('sales')}>
            <span className="pt-row-main">
              <strong>{o.items.map((i) => i.title).join(', ')}</strong>
              <span className="pt-muted pt-small">#{o.order_no} · {cash(o.total, o.currency)} · {ago(o.created_at)}</span>
            </span>
            <span className={`pt-badge st-os-${o.status}`}>{ORDER_STATUS[o.status]}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

function Stat({ label, value }) {
  return <div className="pt-card ds-stat"><span>{label}</span><b>{value}</b></div>
}
