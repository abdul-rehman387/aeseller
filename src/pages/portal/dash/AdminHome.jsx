import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, Check, ExternalLink, Mail, MessageSquare, Package, Pencil, Plus, ShoppingBag, Trash2, X } from 'lucide-react'
import { friendlyError } from '../../../lib/useAuth'
import { ORDER_STATUS, effectivePrice, getCategory, priceLabel, productPath } from '../../market/catalog'
import { Loading, StatusBadge } from '../ui'
import { COLORS, ago, bucket, cash, dayKey, lastDays, lastMonths, loadBusiness, paidAt, revenueRows, sum, topGroups, useLoad } from './data'
import { Columns, Donut, Ring } from './charts'
import { IconBtn } from './DashShell'

async function loadHome(supabase) {
  const [biz, tasks, files, delivery] = await Promise.all([
    loadBusiness(supabase),
    supabase.from('admin_tasks').select('*').eq('done', false).order('due_date').order('due_time').limit(3),
    supabase.from('products').select('id').eq('status', 'published').is('file_name', null),
    supabase.from('product_delivery').select('product_id, note, link'),
  ])
  for (const r of [tasks, files, delivery]) if (r.error) throw r.error
  const covered = new Set(delivery.data.filter((d) => d.note || d.link).map((d) => d.product_id))
  return { ...biz, tasks: tasks.data, undeliverable: files.data.filter((p) => !covered.has(p.id)).length }
}

const FORM = { order: 'Marketplace order', portal: 'Client portal', contact: 'Contact page', home: 'Home page', quote: 'Get a Quote', consult: 'Consultation' }

function activity({ orders, leads, clients }) {
  return [
    ...orders.slice(0, 12).map((o) => ({ id: `o${o.id}`, at: o.created_at, color: COLORS.orange, text: `Order #${o.order_no} from ${o.name || o.email}`, tab: 'orders', params: { status: 'all', q: String(o.order_no) } })),
    ...leads.filter((l) => l.form !== 'order').slice(0, 12).map((l) => ({ id: `l${l.id}`, at: l.created_at, color: COLORS.blue, text: `Message from ${l.name}: ${l.service || 'General enquiry'}`, tab: 'messages', params: { id: String(l.id) } })),
    ...clients.slice(0, 12).map((c) => ({ id: `c${c.id}`, at: c.created_at, color: COLORS.green, text: `${c.full_name || c.email} created an account`, tab: 'clients', params: { q: c.email } })),
  ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 12)
}

export default function AdminHome({ supabase, go, onChanged }) {
  const { data, error, reload } = useLoad(supabase, loadHome)
  const [metric, setMetric] = useState('revenue')
  const [list, setList] = useState('orders')
  const [actionError, setActionError] = useState('')

  if (!data) return error ? <p className="form-error">{error}</p> : <Loading />
  const { orders, leads, clients, products, tasks, undeliverable } = data

  const run = async (query, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return
    const { error: e } = await query()
    setActionError(e ? friendlyError(e) : '')
    if (!e) {
      reload()
      onChanged()
    }
  }

  const { currency, rows: paid, mixed } = revenueRows(orders)
  const money = (n) => cash(n, currency)
  const months = lastMonths(12)
  const METRICS = {
    revenue: { label: 'Revenue', color: COLORS.orange, format: money, whole: false, data: bucket(paid, months, paidAt, (o) => o.total) },
    orders: { label: 'Orders', color: COLORS.blue, data: bucket(orders, months, (o) => o.created_at) },
    messages: { label: 'Messages', color: COLORS.green, data: bucket(leads, months, (l) => l.created_at) },
    clients: { label: 'New accounts', color: COLORS.purple, data: bucket(clients, months, (c) => c.created_at) },
  }
  const m = METRICS[metric]
  const between = (days, offset) => sum(bucket(paid, lastDays(days, offset), paidAt, (o) => o.total))
  const today = between(1, 0)
  const yesterday = between(1, 1)
  const week = between(7, 0)
  const before = between(7, 7)

  const done = orders.filter((o) => o.status === 'completed').length
  const answered = leads.filter((l) => l.status === 'replied' || l.status === 'closed').length
  const live = products.filter((p) => p.status === 'published').length
  const feed = activity(data)
  const lastLead = leads.find((l) => l.status === 'new') || leads[0]
  const todayKey = dayKey(new Date())

  return (
    <>
      {(error || actionError) && <p className="form-error">{error || actionError}</p>}
      {undeliverable > 0 && (
        <p className="pt-warn">
          {undeliverable} published {undeliverable === 1 ? 'product has' : 'products have'} no file or access link, so buyers would receive nothing.{' '}
          <button className="pt-link" onClick={() => go('products', { status: 'published' })}>Fix or unpublish</button>
        </p>
      )}
      <div className="ds-home">
        <div className="ds-home-main">
          <div className="ds-kpis">
            <Kpi icon={ShoppingBag} color={COLORS.orange} title="Orders" note={`${orders.length} in total`} value={done} total={orders.length} caption="Completed" onClick={() => go('orders', { status: 'all' })} />
            <Kpi icon={MessageSquare} color={COLORS.blue} title="Messages" note={`${leads.length} in total`} value={answered} total={leads.length} caption="Answered" onClick={() => go('messages')} />
            <Kpi icon={Package} color={COLORS.green} title="Products" note={`${products.length} in total`} value={live} total={products.length} caption="Published" onClick={() => go('products')} />
          </div>

          <div className="pt-card">
            <div className="ds-card-head">
              <h2>{m.label} analytics</h2>
              <div className="ds-seg" role="group" aria-label="Choose what to chart">
                {Object.entries(METRICS).map(([k, v]) => <button key={k} type="button" className={metric === k ? 'on' : ''} aria-pressed={metric === k} onClick={() => setMetric(k)}>{v.label}</button>)}
              </div>
            </div>
            <Columns data={m.data} color={m.color} name={m.label} format={m.format} whole={m.whole ?? true} height={300} />
            <div className="ds-tiles">
              <Tile label="Today" value={money(today)} now={today} then={yesterday} vs="yesterday" />
              <Tile label="Last 7 days" value={money(week)} now={week} then={before} vs="the 7 days before" />
              <Tile label="Previous 7 days" value={money(before)} />
            </div>
            <p className="pt-small pt-muted">Revenue counts completed orders{mixed ? ` in ${currency} only; other currencies are in Reports` : ''}.</p>
          </div>
        </div>

        <div>
          <div className="pt-card">
            <h2>Recent activity</h2>
            {feed.length === 0 ? <p className="pt-muted">Nothing has happened yet.</p> : (
              <ol className="ds-feed">
                {feed.map((a) => (
                  <li key={a.id}><time dateTime={a.at}>{ago(a.at)}</time><i style={{ borderColor: a.color }} /><button type="button" onClick={() => go(a.tab, a.params)}>{a.text}</button></li>
                ))}
              </ol>
            )}
          </div>
          <div className="pt-card">
            <h2>Message sources</h2>
            <Donut data={topGroups(leads, (l) => FORM[l.form] || 'Other')} caption="Messages" />
          </div>
        </div>
      </div>

      <div className="ds-three">
        <div className="pt-card">
          <div className="ds-card-head"><h2>{lastLead?.status === 'new' ? 'Needs a reply' : 'Latest message'}</h2>{lastLead && <StatusBadge status={lastLead.status} />}</div>
          {lastLead ? (
            <>
              <p className="ds-strong">{lastLead.name}</p>
              <p className="pt-muted">{lastLead.service || 'General enquiry'} · {ago(lastLead.created_at)}</p>
              <div className="ds-btns">
                <button className="btn btn-sm" onClick={() => go('messages', { id: String(lastLead.id) })}>Open</button>
                <a className="btn btn-sm btn-ghost ds-plain" href={`mailto:${lastLead.email}`}><Mail size={14} /> Email</a>
              </div>
            </>
          ) : <p className="pt-muted">No messages yet.</p>}
        </div>
        <div className="pt-card">
          <div className="ds-card-head"><h2>Next tasks</h2><button type="button" className="st-link" onClick={() => go('calendar')}><CalendarDays size={14} /> Calendar</button></div>
          {tasks.length === 0 ? (
            <><p className="pt-muted">No open tasks.</p><div className="ds-btns"><button className="btn btn-sm" onClick={() => go('calendar')}><Plus size={14} /> Add a task</button></div></>
          ) : (
            <ul className="ds-tasks">
              {tasks.map((t) => (
                <li key={t.id}>
                  <IconBtn icon={Check} label={`Mark "${t.title}" done`} tone="good" onClick={() => run(() => supabase.from('admin_tasks').update({ done: true }).eq('id', t.id))} />
                  <div><strong>{t.title}</strong><span className={t.due_date < todayKey ? 'late' : ''}>{t.due_date < todayKey ? 'Overdue · ' : t.due_date === todayKey ? 'Today · ' : ''}{t.due_date}{t.due_time ? ` ${t.due_time.slice(0, 5)}` : ''}</span></div>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="pt-card">
          <h2>Daily orders</h2>
          <Columns data={bucket(orders, lastDays(10), (o) => o.created_at)} color={COLORS.blue} name="Orders" height={130} labels={5} />
        </div>
      </div>

      <div className="pt-card">
        <div className="ds-card-head">
          <h2>{list === 'orders' ? 'Latest orders' : 'Latest products'}</h2>
          <div className="ds-seg" role="group" aria-label="Choose a list">
            <button type="button" className={list === 'orders' ? 'on' : ''} aria-pressed={list === 'orders'} onClick={() => setList('orders')}>Orders</button>
            <button type="button" className={list === 'products' ? 'on' : ''} aria-pressed={list === 'products'} onClick={() => setList('products')}>Products</button>
          </div>
        </div>
        <div className="pt-table-wrap">
          {list === 'orders' ? (
            orders.length === 0 ? <p className="pt-muted">No orders yet. They appear here as soon as someone checks out.</p> : (
              <table className="pt-table ds-table">
                <thead><tr><th>Order</th><th>Buyer</th><th>Total</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {orders.slice(0, 6).map((o) => (
                    <tr key={o.id}>
                      <td><strong>#{o.order_no}</strong><span>{ago(o.created_at)}</span></td>
                      <td><strong>{o.name || 'Buyer'}</strong><span>{o.email}</span></td>
                      <td>{priceLabel(o.total, o.currency)}</td>
                      <td><span className={`pt-badge st-os-${o.status}`}>{ORDER_STATUS[o.status]}</span></td>
                      <td>
                        <div className="ds-actions">
                          {o.status === 'pending' && <IconBtn icon={Check} tone="good" label={`Payment received for order #${o.order_no}`} onClick={() => run(() => supabase.from('orders').update({ status: 'completed' }).eq('id', o.id), `Confirm payment for order #${o.order_no}? The buyer gets access to the downloads.`)} />}
                          {o.status === 'pending' && <IconBtn icon={X} tone="bad" label={`Cancel order #${o.order_no}`} onClick={() => run(() => supabase.from('orders').update({ status: 'cancelled' }).eq('id', o.id), `Cancel order #${o.order_no}?`)} />}
                          {o.lead_id && <IconBtn icon={MessageSquare} label="Open conversation" onClick={() => go('messages', { id: String(o.lead_id) })} />}
                          <IconBtn icon={ExternalLink} label={`View order #${o.order_no}`} onClick={() => go('orders', { status: 'all', q: String(o.order_no) })} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          ) : products.length === 0 ? <p className="pt-muted">No products yet.</p> : (
            <table className="pt-table ds-table">
              <thead><tr><th>Product</th><th>Price</th><th>Sold / views</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {products.slice(0, 6).map((p) => (
                  <tr key={p.id}>
                    <td><strong>{p.title}</strong><span>{getCategory(p.category)?.name}</span></td>
                    <td>{priceLabel(effectivePrice(p), p.currency)}</td>
                    <td>{p.sales_count} / {p.view_count}</td>
                    <td><span className={`pt-badge ds-ps-${p.status}`}>{p.status[0].toUpperCase() + p.status.slice(1)}</span></td>
                    <td>
                      <div className="ds-actions">
                        {p.status === 'published' && <Link className="ds-icon-btn" to={productPath(p.slug)} target="_blank" aria-label={`View ${p.title}`} title="View in store"><ExternalLink size={15} /></Link>}
                        <IconBtn icon={Pencil} label={`Edit ${p.title}`} onClick={() => go('products', { edit: p.id })} />
                        {p.status !== 'archived' && <IconBtn icon={Trash2} tone="bad" label={`Archive ${p.title}`} onClick={() => run(() => supabase.from('products').update({ status: 'archived' }).eq('id', p.id), `Archive "${p.title}"? It leaves the store; buyers keep their downloads. You can restore it in Products.`)} />}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  )
}

export function Kpi({ icon: Icon, color, title, note, value, total, caption, onClick }) {
  return (
    <button type="button" className="pt-card ds-kpi" onClick={onClick}>
      <span><i style={{ background: color }}><Icon size={20} aria-hidden="true" /></i><strong>{title}</strong><small>{note}</small></span>
      <Ring value={value} total={total} color={color} caption={caption} />
    </button>
  )
}

export function Tile({ label, value, now, then, vs }) {
  const change = then > 0 ? Math.round(((now - then) / then) * 100) : null
  return (
    <div className="ds-tile">
      <b>{value}</b><span>{label}</span>
      {vs && <small className={change > 0 ? 'up' : change < 0 ? 'down' : ''}>{change === null ? `No sales ${vs}` : `${change > 0 ? '▲' : change < 0 ? '▼' : ''} ${Math.abs(change)}% vs ${vs}`}</small>}
    </div>
  )
}
