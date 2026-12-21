import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ViewToggle, useView } from '../../components/ViewTools'
import { fmtDate } from '../portal/format'
import { Loading } from '../portal/ui'
import { useLoad } from '../portal/dash/data'
import { ORDER_STATUS, imgSrc, priceLabel, productPath } from './catalog'
import { StartSelling } from './SellerDashboard'
import { groupOrders, loadSales } from './sales'

/** Account > Orders received: what buyers ordered from this seller, with the amounts. */
export default function SellerOrders({ supabase, profile, go }) {
  const { data, error, reload } = useLoad(supabase, loadSales)
  const [status, setStatus] = useState('')
  const [q, setQ] = useState('')
  const [view, setView] = useView('seller-orders')
  if (!data) return error ? <p className="form-error">{error}</p> : <Loading />
  if (!data.seller) return <StartSelling supabase={supabase} profile={profile} onDone={reload} />

  const orders = groupOrders(data.sales)
  const term = q.trim().toLowerCase().replace(/^#/, '')
  const shown = orders.filter(
    (o) => (!status || o.status === status) && (!term || String(o.order_no) === term || [o.buyer_name, ...o.items.map((i) => i.title)].some((v) => v?.toLowerCase().includes(term))),
  )

  return (
    <div className="pt-card">
      <div className="pt-toolbar">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Order number, buyer, product…" aria-label="Search orders" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter orders">
          <option value="">All orders</option>
          {Object.entries(ORDER_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <button type="button" className="btn btn-sm btn-ghost" onClick={reload} title="Refresh">↻</button>
        <ViewToggle view={view} onChange={setView} />
      </div>
      <p className="pt-muted pt-small">
        Buyers pay AE Seller. When a payment is confirmed the order shows as completed and counts in your{' '}
        <button type="button" className="pt-link" onClick={() => go('revenue')}>revenue</button>. Need to reach a buyer?{' '}
        <button type="button" className="pt-link" onClick={() => go('messages')}>Message our team</button>.
      </p>
      {error && <p className="form-error">{error}</p>}
      {shown.length === 0 ? (
        <p className="pt-muted" style={{ marginTop: 12 }}>{orders.length ? 'No orders in this list.' : 'No orders yet. When a buyer orders your product, it appears here.'}</p>
      ) : (
        <ul className={`pt-list st-orders${view === 'grid' ? ' vt-grid wide' : ''}`}>
          {shown.map((o) => (
            <li key={o.order_no}>
              <div className="st-order-head">
                <strong>Order #{o.order_no}</strong>
                <span className={`pt-badge st-os-${o.status}`}>{ORDER_STATUS[o.status]}</span>
              </div>
              <ul className="st-order-items">
                {o.items.map((i) => (
                  <li key={i.item_id} className="st-sale-line">
                    {i.thumbnail_url && <img src={imgSrc(i.thumbnail_url)} alt="" width="56" height="40" loading="lazy" />}
                    {i.slug ? <Link to={productPath(i.slug)}>{i.title}</Link> : <span>{i.title}</span>}
                    <b>{priceLabel(i.price, i.currency)}</b>
                  </li>
                ))}
              </ul>
              <dl className="pt-facts">
                <div><dt>Buyer</dt><dd>{o.buyer_name || 'Buyer'}</dd></div>
                <div><dt>Ordered</dt><dd>{fmtDate(o.created_at)}</dd></div>
                {o.status === 'completed' && o.completed_at && <div><dt>Paid</dt><dd>{fmtDate(o.completed_at)}</dd></div>}
                <div><dt>Your amount</dt><dd><strong>{priceLabel(o.total, o.currency)}</strong></dd></div>
              </dl>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
