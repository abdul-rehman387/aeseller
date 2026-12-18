import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { friendlyError } from '../../lib/useAuth'
import { fmtDate } from '../portal/format'
import { digits } from './data'

const REQ_STATUS = { new: 'New', contacted: 'Contacted', closed: 'Closed' }

/** "Requests" tab in /account: requests received (sellers) and sent (buyers). */
export default function Requests({ supabase, user }) {
  const [received, setReceived] = useState(null)
  const [sent, setSent] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const [r, s] = await Promise.all([
      supabase
        .from('service_requests')
        .select('*, service:services(title)')
        .eq('seller_id', user.id)
        .order('created_at', { ascending: false }),
      supabase
        .from('service_requests')
        .select('id, created_at, status, message, budget, service:services(title), seller:seller_profiles(slug, display_name)')
        .eq('buyer_id', user.id)
        .order('created_at', { ascending: false }),
    ])
    if (r.error || s.error) setError(friendlyError(r.error || s.error))
    setReceived(r.data || [])
    setSent(s.data || [])
  }, [supabase, user.id])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load() only sets state after awaiting the network
    load()
  }, [load])

  const setStatus = async (id, status) => {
    const { error: e } = await supabase.from('service_requests').update({ status }).eq('id', id)
    if (e) return setError(friendlyError(e))
    load()
  }

  if (received === null) return <p className="pt-muted pt-pad">Loading…</p>

  return (
    <>
      {error && <p className="form-error">{error}</p>}
      {received.length > 0 && (
        <div className="pt-card">
          <h2>Requests from buyers ({received.length})</h2>
          <ul className="pt-list">
            {received.map((r) => {
              const wa = digits(r.buyer_phone)
              return (
                <li key={r.id} className="mk-req">
                  <div className="mk-req-head">
                    <div>
                      <strong>{r.buyer_name}</strong>
                      <span className="pt-small pt-muted"> · {r.service?.title || 'General request'} · {fmtDate(r.created_at)}</span>
                    </div>
                    <select value={r.status} onChange={(e) => setStatus(r.id, e.target.value)} aria-label="Request status">
                      {Object.entries(REQ_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </div>
                  <p className="mk-bio">{r.message}</p>
                  {r.budget && <p className="pt-small"><b>Budget:</b> {r.budget}</p>}
                  <p className="mk-req-contact">
                    <a href={`mailto:${r.buyer_email}?subject=${encodeURIComponent(`Your request on AE Seller Marketplace${r.service?.title ? `: ${r.service.title}` : ''}`)}`}>{r.buyer_email}</a>
                    {r.buyer_phone && <> · <a href={`tel:${r.buyer_phone}`}>{r.buyer_phone}</a></>}
                    {wa.length >= 8 && <> · <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer">WhatsApp</a></>}
                  </p>
                </li>
              )
            })}
          </ul>
        </div>
      )}
      <div className="pt-card">
        <h2>Requests I sent ({sent.length})</h2>
        {sent.length === 0 ? (
          <p className="pt-muted">
            You haven't contacted any sellers yet. <Link to="/marketplace/developers">Browse developers</Link>.
          </p>
        ) : (
          <ul className="pt-list">
            {sent.map((r) => (
              <li key={r.id} className="mk-req">
                <div className="mk-req-head">
                  <div>
                    {r.seller ? <Link to={`/marketplace/${r.seller.slug}`}><strong>{r.seller.display_name}</strong></Link> : <strong>Seller</strong>}
                    <span className="pt-small pt-muted"> · {r.service?.title || 'General request'} · {fmtDate(r.created_at)}</span>
                  </div>
                  <span className={`pt-badge pt-badge-${r.status === 'new' ? 'read' : r.status === 'contacted' ? 'replied' : 'closed'}`}>
                    {r.status === 'new' ? 'Sent' : REQ_STATUS[r.status]}
                  </span>
                </div>
                <p className="mk-bio pt-muted">{r.message}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}
