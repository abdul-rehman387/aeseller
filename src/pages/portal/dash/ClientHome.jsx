import { Link } from 'react-router-dom'
import { MessageSquare, Package, Send } from 'lucide-react'
import { ORDER_STATUS, priceLabel } from '../../market/catalog'
import { Loading, StatusBadge } from '../ui'
import { COLORS, ago, fetchAll, useLoad } from './data'
import { Kpi } from './AdminHome'

// An admin can read everyone's rows, so every query filters on the signed-in user.
async function loadMine(supabase) {
  const { data } = await supabase.auth.getSession()
  const id = data.session?.user.id
  const mine = (table, cols, column) =>
    fetchAll(() => supabase.from(table).select(cols).eq(column, id).order('created_at', { ascending: false }).order('id'))
  const [orders, leads, received, sent] = await Promise.all([
    mine('orders', 'id, order_no, status, total, currency, created_at, items:order_items(title)', 'user_id'),
    mine('leads', 'id, service, status, created_at', 'user_id'),
    mine('service_requests', 'id, status, created_at', 'seller_id'),
    mine('service_requests', 'id, status, created_at', 'buyer_id'),
  ])
  return { orders, leads, requests: [...received, ...sent] }
}

/** /account dashboard. */
export default function ClientHome({ supabase, go }) {
  const { data, error } = useLoad(supabase, loadMine)
  if (!data) return error ? <p className="form-error">{error}</p> : <Loading />
  const { orders, leads, requests } = data
  const n = (list, ...status) => list.filter((x) => status.includes(x.status)).length
  const unpaid = n(orders, 'pending')

  return (
    <>
      {unpaid > 0 && (
        <p className="pt-warn">
          {unpaid} order{unpaid === 1 ? ' is' : 's are'} waiting for payment confirmation. Downloads unlock as soon as it's confirmed.{' '}
          <button className="pt-link" onClick={() => go('purchases')}>View</button>
        </p>
      )}
      <div className="ds-kpis">
        <Kpi icon={Package} color={COLORS.orange} title="Orders" note={`${orders.length} in total`} value={n(orders, 'completed')} total={orders.length} caption="Completed" onClick={() => go('purchases')} />
        <Kpi icon={MessageSquare} color={COLORS.blue} title="Messages" note={`${leads.length} in total`} value={n(leads, 'replied', 'closed')} total={leads.length} caption="Answered" onClick={() => go('messages')} />
        <Kpi icon={Send} color={COLORS.green} title="Requests" note={`${requests.length} in total`} value={n(requests, 'contacted', 'closed')} total={requests.length} caption="Handled" onClick={() => go('requests')} />
      </div>
      <div className="ds-two">
        <div className="pt-card">
          <div className="ds-card-head">
            <h2>Latest orders</h2>
            <button type="button" className="st-link" onClick={() => go('purchases')}>View all</button>
          </div>
          {orders.length === 0 ? (
            <>
              <p className="pt-muted">You haven't bought anything yet.</p>
              <div className="ds-btns"><Link className="btn btn-sm" to="/marketplace">Browse products</Link></div>
            </>
          ) : (
            <ul className="pt-list">
              {orders.slice(0, 5).map((o) => (
                <li key={o.id}>
                  <button className="pt-row" onClick={() => go('purchases')}>
                    <span className="pt-row-main">
                      <strong>{o.items.map((i) => i.title).join(', ') || `Order #${o.order_no}`}</strong>
                      <span className="pt-muted pt-small">#{o.order_no} · {priceLabel(o.total, o.currency)} · {ago(o.created_at)}</span>
                    </span>
                    <span className={`pt-badge st-os-${o.status}`}>{ORDER_STATUS[o.status]}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="pt-card">
          <div className="ds-card-head">
            <h2>Latest messages</h2>
            <button type="button" className="st-link" onClick={() => go('messages')}>New message</button>
          </div>
          {leads.length === 0 ? (
            <p className="pt-muted">No messages yet. Ask us anything and our reply appears here.</p>
          ) : (
            <ul className="pt-list">
              {leads.slice(0, 5).map((l) => (
                <li key={l.id}>
                  <button className="pt-row" onClick={() => go('messages', { id: String(l.id) })}>
                    <span className="pt-row-main">
                      <strong>{l.service || 'General enquiry'}</strong>
                      <span className="pt-muted pt-small">{ago(l.created_at)}</span>
                    </span>
                    <StatusBadge status={l.status} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  )
}
