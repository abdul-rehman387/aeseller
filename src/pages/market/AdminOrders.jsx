import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Mail, MessageCircle, MessageSquare, RotateCcw, Trash2, Undo2, X } from 'lucide-react'
import { Kebab, ViewToggle, useView } from '../../components/ViewTools'
import { friendlyError } from '../../lib/useAuth'
import { fmtDate } from '../portal/format'
import { Loading } from '../portal/ui'
import { ORDER_STATUS, priceLabel, productPath } from './catalog'
import { digits } from './data'

const FILTERS = [['pending', 'Awaiting payment'], ['completed', 'Completed'], ['cancelled', 'Cancelled'], ['refunded', 'Refunded'], ['', 'All']]

/** Admin panel > Orders: confirm payment (unlocks downloads), cancel or refund. */
export default function AdminOrders({ supabase, go, initialStatus, initialQ = '', onChanged }) {
  const [status, setStatus] = useState(initialStatus === 'all' ? '' : initialStatus || 'pending')
  const [q, setQ] = useState(initialQ)
  const [rows, setRows] = useState(null)
  const [notes, setNotes] = useState({})
  const [error, setError] = useState('')
  const [view, setView] = useView('admin-orders')

  const load = useCallback(async () => {
    let query = supabase
      .from('orders')
      .select('*, items:order_items(id, title, price, currency, product:products(slug))')
      .order('created_at', { ascending: false })
      .limit(500)
    if (status) query = query.eq('status', status)
    const { data, error: e } = await query
    setError(e ? friendlyError(e) : '')
    setRows(data || [])
  }, [supabase, status])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load() only sets state after awaiting the network
    load()
  }, [load])

  const update = async (o, patch, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return
    const { error: e } = await supabase.from('orders').update(patch).eq('id', o.id)
    if (e) return setError(friendlyError(e))
    load()
    onChanged()
  }
  const remove = async (o) => {
    if (!window.confirm(`Delete order #${o.order_no} permanently? This cannot be undone.`)) return
    const { error: e } = await supabase.from('orders').delete().eq('id', o.id)
    if (e) return setError(friendlyError(e))
    load()
    onChanged()
  }

  const term = q.trim().toLowerCase().replace(/^#/, '')
  const shown = (rows || []).filter((o) => !term || String(o.order_no) === term || [o.name, o.email, o.phone, ...o.items.map((i) => i.title)].some((v) => v?.toLowerCase().includes(term)))
  const totalDone = shown.filter((o) => o.status === 'completed').reduce((m, o) => ((m[o.currency] = (m[o.currency] || 0) + Number(o.total)), m), {})

  return (
    <div className="pt-card">
      <div className="pt-toolbar">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Order number, buyer, product…" aria-label="Search orders" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter orders">
          {FILTERS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <button className="btn btn-sm btn-ghost" onClick={load} title="Refresh">↻</button>
        <ViewToggle view={view} onChange={setView} />
        {Object.entries(totalDone).map(([cur, v]) => (
          <span key={cur} className="pt-small pt-muted">Completed in this list: <strong>{priceLabel(v, cur)}</strong></span>
        ))}
      </div>
      {error && <p className="form-error">{error}</p>}
      {rows === null ? (
        <Loading />
      ) : shown.length === 0 ? (
        <p className="pt-muted">No orders in this list.</p>
      ) : (
        <ul className={`pt-list st-orders${view === 'grid' ? ' vt-grid wide' : ''}`}>
          {shown.map((o) => {
            const wa = digits(o.phone)
            const closed = ['cancelled', 'refunded'].includes(o.status)
            return (
              <li key={o.id}>
                <div className="st-order-head">
                  <strong>Order #{o.order_no}</strong>
                  <span className={`pt-badge st-os-${o.status}`}>{ORDER_STATUS[o.status]}</span>
                  <span className="pt-small pt-muted">{fmtDate(o.created_at)} · {priceLabel(o.total, o.currency)}</span>
                </div>
                <p className="pt-small">
                  {o.name || 'Buyer'} · <a href={`mailto:${o.email}?subject=${encodeURIComponent(`Your AE Seller order #${o.order_no}`)}`}>{o.email}</a>
                  {o.phone && <> · <a href={`tel:${o.phone}`}>{o.phone}</a>{wa && <> · <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer">WhatsApp</a></>}</>}
                  {o.lead_id && <> · <button className="pt-link" onClick={() => go('messages', { id: String(o.lead_id) })}>Open message thread</button></>}
                </p>
                <ul className="st-order-items">
                  {o.items.map((i) => (
                    <li key={i.id} className="st-order-line">
                      {i.product ? <Link to={productPath(i.product.slug)} target="_blank">{i.title}</Link> : <span>{i.title}</span>}
                      <span className="pt-muted">{priceLabel(i.price, i.currency)}</span>
                    </li>
                  ))}
                </ul>
                {o.note && <p className="st-note">Buyer note: {o.note}</p>}
                <div className="st-admin-note">
                  <input
                    value={notes[o.id] ?? o.admin_note ?? ''}
                    onChange={(e) => setNotes((n) => ({ ...n, [o.id]: e.target.value }))}
                    placeholder="Private note (payment reference…)"
                    aria-label="Private note"
                  />
                  {(notes[o.id] ?? o.admin_note ?? '') !== (o.admin_note ?? '') && (
                    <button className="btn btn-sm btn-ghost" onClick={() => update(o, { admin_note: notes[o.id] || null })}>Save note</button>
                  )}
                </div>
                <div className="mk-row-btns">
                  {o.status === 'pending' && (
                    <button className="btn btn-sm" onClick={() => update(o, { status: 'completed' }, `Confirm payment for order #${o.order_no}? The buyer gets access to the downloads.`)}>
                      Payment received - deliver
                    </button>
                  )}
                  <Kebab
                    label={`Actions for order #${o.order_no}`}
                    items={[
                      { icon: Mail, label: 'Email buyer', href: `mailto:${o.email}?subject=${encodeURIComponent(`Your AE Seller order #${o.order_no}`)}` },
                      wa.length >= 8 && { icon: MessageCircle, label: 'WhatsApp buyer', href: `https://wa.me/${wa}` },
                      o.lead_id && { icon: MessageSquare, label: 'Open messages', onClick: () => go('messages', { id: String(o.lead_id) }) },
                      closed && { icon: RotateCcw, label: 'Reopen', onClick: () => update(o, { status: 'pending' }) },
                      o.status === 'completed' && { icon: Undo2, label: 'Mark refunded', tone: 'bad', onClick: () => update(o, { status: 'refunded' }, `Mark order #${o.order_no} refunded? The buyer loses access to the downloads.`) },
                      o.status === 'pending' && { icon: X, label: 'Cancel order', tone: 'bad', onClick: () => update(o, { status: 'cancelled' }, `Cancel order #${o.order_no}?`) },
                      closed && { icon: Trash2, label: 'Delete', tone: 'bad', onClick: () => remove(o) },
                    ]}
                  />
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
