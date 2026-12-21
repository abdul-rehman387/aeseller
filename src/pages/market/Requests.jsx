import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Mail, MessageCircle, Phone } from 'lucide-react'
import { Kebab, ViewToggle, useView } from '../../components/ViewTools'
import { friendlyError } from '../../lib/useAuth'
import { fmtDate } from '../portal/format'
import { Loading } from '../portal/ui'
import { Stars } from './ProductCard'
import { digits, sellerPath } from './data'

const REQ_STATUS = { new: 'New', contacted: 'Contacted', closed: 'Closed' }

/** "Requests" tab in /account: requests received (sellers) and sent (buyers). */
export default function Requests({ supabase, user }) {
  const [view, setView] = useView('my-requests')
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
        .select('id, created_at, status, message, budget, service:services(title), seller:seller_profiles(slug, display_name), review:seller_reviews(rating, comment)')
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

  const mailto = (r) => `mailto:${r.buyer_email}?subject=${encodeURIComponent(`Your request on AE Seller Marketplace${r.service?.title ? `: ${r.service.title}` : ''}`)}`

  if (received === null) return <Loading />

  return (
    <>
      {error && <p className="form-error">{error}</p>}
      {received.length > 0 && (
        <div className="pt-card">
          <div className="mk-section-head">
            <h2>Requests from buyers ({received.length})</h2>
            <ViewToggle view={view} onChange={setView} />
          </div>
          <ul className={`pt-list${view === 'grid' ? ' vt-grid' : ''}`}>
            {received.map((r) => {
              const wa = digits(r.buyer_phone)
              return (
                <li key={r.id} className="mk-req">
                  <div className="mk-req-head">
                    <div>
                      <strong>{r.buyer_name}</strong>
                      <span className="pt-small pt-muted"> · {r.service?.title || 'General request'} · {fmtDate(r.created_at)}</span>
                    </div>
                    <div className="mk-row-btns">
                    <select value={r.status} onChange={(e) => setStatus(r.id, e.target.value)} aria-label="Request status">
                      {Object.entries(REQ_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                    <Kebab
                      label={`Actions for the request by ${r.buyer_name}`}
                      items={[
                        { icon: Mail, label: 'Email buyer', href: mailto(r) },
                        wa.length >= 8 && { icon: MessageCircle, label: 'WhatsApp buyer', href: `https://wa.me/${wa}` },
                        r.buyer_phone && { icon: Phone, label: 'Call buyer', href: `tel:${r.buyer_phone}` },
                      ]}
                    />
                    </div>
                  </div>
                  <p className="mk-bio">{r.message}</p>
                  {r.budget && <p className="pt-small"><b>Budget:</b> {r.budget}</p>}
                  <p className="mk-req-contact">
                    <a href={mailto(r)}>{r.buyer_email}</a>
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
            You haven't contacted any sellers yet. <Link to="/seller/developers">Browse developers</Link>.
          </p>
        ) : (
          <ul className="pt-list">
            {sent.map((r) => (
              <li key={r.id} className="mk-req">
                <div className="mk-req-head">
                  <div>
                    {r.seller ? <Link to={sellerPath(r.seller.slug)}><strong>{r.seller.display_name}</strong></Link> : <strong>Seller</strong>}
                    <span className="pt-small pt-muted"> · {r.service?.title || 'General request'} · {fmtDate(r.created_at)}</span>
                  </div>
                  <span className={`pt-badge pt-badge-${r.status === 'new' ? 'read' : r.status === 'contacted' ? 'replied' : 'closed'}`}>
                    {r.status === 'new' ? 'Sent' : REQ_STATUS[r.status]}
                  </span>
                </div>
                <p className="mk-bio pt-muted">{r.message}</p>
                {r.status !== 'new' && <Review supabase={supabase} user={user} request={r} onSaved={load} />}
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}

/** The buyer's public review of this job; possible once the seller has answered the request. */
function Review({ supabase, user, request, onSaved }) {
  const mine = Array.isArray(request.review) ? request.review[0] : request.review
  const [open, setOpen] = useState(false)
  const [rating, setRating] = useState(mine?.rating || 5)
  const [comment, setComment] = useState(mine?.comment || '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const save = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    const row = { rating, comment: comment.trim() || null }
    const { error: e2 } = mine
      ? await supabase.from('seller_reviews').update(row).eq('request_id', request.id)
      : await supabase.from('seller_reviews').insert({ request_id: request.id, buyer_id: user.id, ...row })
    setBusy(false)
    if (e2) return setError(friendlyError(e2))
    setOpen(false)
    onSaved()
  }

  if (!open) {
    return (
      <div className="mk-post-state">
        {mine && <Stars value={mine.rating} size={15} />}
        <button type="button" className="pt-link pt-small" onClick={() => setOpen(true)}>{mine ? 'Edit my review' : 'Leave a review'}</button>
      </div>
    )
  }
  return (
    <form className="mk-subform" onSubmit={save}>
      <label className="pt-label">
        Rating
        <select value={rating} onChange={(e) => setRating(Number(e.target.value))}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} star{n > 1 ? 's' : ''}</option>)}</select>
      </label>
      <label className="pt-label">How was the work?<textarea rows={3} maxLength={2000} value={comment} onChange={(e) => setComment(e.target.value)} /></label>
      <p className="pt-small pt-muted">Shown on the seller's profile with your first name and initial.</p>
      <div className="mk-row-btns">
        <button className="btn btn-sm" disabled={busy}>{busy ? 'Saving…' : 'Post review'}</button>
        <button type="button" className="btn btn-sm btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
    </form>
  )
}
