import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { friendlyError } from '../../lib/useAuth'
import { STATUS_LABELS, fmtDate } from './format'

export function StatusBadge({ status }) {
  return <span className={`pt-badge pt-badge-${status}`}>{STATUS_LABELS[status] || status}</span>
}

/** Page frame for the portal screens (keeps clear of the fixed site header). */
export function PortalShell({ title, eyebrow, actions, children, wide }) {
  return (
    <section className="portal">
      <div className={`wrap${wide ? ' portal-wide' : ''}`}>
        <div className="portal-head">
          <div>
            {eyebrow && <p className="eyebrow orange">{eyebrow}</p>}
            <h1>{title}</h1>
          </div>
          {actions && <div className="portal-actions">{actions}</div>}
        </div>
        {children}
      </div>
    </section>
  )
}

/** Empty space while data arrives. A thin line shows only when it takes longer than a moment. */
export function Loading() {
  return <div className="pt-wait" role="status" aria-label="Loading" />
}

export function NeedLogin({ next }) {
  return (
    <div className="pt-card pt-center">
      <h2>Please sign in</h2>
      <p className="pt-muted">You need to be signed in to see this page.</p>
      <Link className="btn" to={`/login?next=${encodeURIComponent(next)}`}>Sign in</Link>
    </div>
  )
}

/** Conversation on one lead + reply box. */
export function Thread({ supabase, lead, userId, asAdmin, onChange }) {
  const [messages, setMessages] = useState(null)
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const { data, error: e } = await supabase
      .from('lead_messages')
      .select('id, body, from_admin, created_at')
      .eq('lead_id', lead.id)
      .order('created_at')
    if (e) setError(friendlyError(e))
    setMessages(data || [])
  }, [supabase, lead.id])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load() only sets state after awaiting the network
    load()
  }, [load])

  const send = async (e) => {
    e.preventDefault()
    const text = body.trim()
    if (!text || busy) return
    setBusy(true)
    setError('')
    const { error: e2 } = await supabase
      .from('lead_messages')
      .insert({ lead_id: lead.id, sender_id: userId, from_admin: asAdmin, body: text })
    setBusy(false)
    if (e2) return setError(friendlyError(e2))
    setBody('')
    await load()
    onChange?.()
  }

  const canReply = asAdmin ? Boolean(lead.user_id) : lead.status !== 'closed'

  return (
    <div className="pt-thread">
      {messages === null ? (
        <Loading />
      ) : messages.length === 0 ? (
        <p className="pt-muted">No replies yet.</p>
      ) : (
        messages.map((m) => (
          <div key={m.id} className={`pt-msg ${m.from_admin ? 'pt-msg-admin' : 'pt-msg-client'}`}>
            <div className="pt-msg-meta">
              {m.from_admin ? 'AE Seller' : asAdmin ? lead.name : 'You'} · {fmtDate(m.created_at)}
            </div>
            <div className="pt-msg-body">{m.body}</div>
          </div>
        ))
      )}
      {canReply ? (
        <form className="pt-reply" onSubmit={send}>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={3}
            maxLength={5000}
            placeholder={asAdmin ? 'Write a reply to the client…' : 'Write a reply…'}
            aria-label="Reply"
          />
          <button className="btn btn-sm" disabled={busy || !body.trim()}>{busy ? 'Sending…' : 'Send reply'}</button>
        </form>
      ) : asAdmin ? (
        <p className="pt-muted pt-small">
          This visitor has no account, so they can't see portal replies. Reply by email instead.
        </p>
      ) : (
        <p className="pt-muted pt-small">This conversation is closed. Send a new message if you need more help.</p>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  )
}
