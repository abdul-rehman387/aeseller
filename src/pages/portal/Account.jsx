import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import useAuth, { friendlyError } from '../../lib/useAuth'
import useLeadForm from '../../lib/useLeadForm'
import { SERVICE_OPTIONS } from '../../data/contact'
import { Loading, NeedLogin, PortalShell, StatusBadge, Thread } from './ui'
import { fmtDate } from './format'
import { SUPABASE_URL } from '../../lib/supabase'
import SellerDashboard from '../market/SellerDashboard'
import Requests from '../market/Requests'
import Purchases from '../market/Purchases'

const TABS = [
  { id: 'messages', label: 'Messages to AE Seller' },
  { id: 'purchases', label: 'My purchases' },
  { id: 'seller', label: 'Seller profile' },
  { id: 'requests', label: 'Marketplace requests' },
  { id: 'settings', label: 'Settings' },
]

/** /account: the client portal. */
export default function Account() {
  const auth = useAuth()
  const navigate = useNavigate()
  const { loading, user, profile, supabase, isAdmin } = auth
  const [params, setParams] = useSearchParams()
  const tab = TABS.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'messages'

  const logout = async () => {
    await auth.signOut()
    navigate('/login', { replace: true })
  }

  const name = profile?.full_name || profile?.username || user?.email

  return (
    <PortalShell
      eyebrow="Client Portal"
      title={user ? `Welcome, ${name}` : 'My Account'}
      actions={
        user && (
          <>
            {isAdmin && <Link className="btn btn-sm" to="/admin">Admin panel</Link>}
            <button className="btn btn-sm btn-ghost" onClick={logout}>Sign out</button>
          </>
        )
      }
    >
      {loading ? (
        <Loading />
      ) : !user ? (
        <NeedLogin next={`/account${tab !== 'messages' ? `?tab=${tab}` : ''}`} />
      ) : (
        <>
          <nav className="pt-tabs pt-tabs-bar" aria-label="Account sections">
            {TABS.map((t) => (
              <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setParams({ tab: t.id })} aria-current={tab === t.id ? 'page' : undefined}>
                {t.label}
              </button>
            ))}
          </nav>
          {tab === 'messages' && <MyMessages supabase={supabase} user={user} profile={profile} />}
          {tab === 'purchases' && <Purchases supabase={supabase} />}
          {tab === 'seller' && <SellerDashboard supabase={supabase} user={user} profile={profile} />}
          {tab === 'requests' && <Requests supabase={supabase} user={user} />}
          {tab === 'settings' && (
            <div className="pt-grid pt-grid-even">
              <div>
                <ProfileCard supabase={supabase} user={user} profile={profile} onSaved={auth.reload} />
              </div>
              <div>
                <PasswordCard supabase={supabase} />
                <DeleteAccountCard supabase={supabase} user={user} onDeleted={() => navigate('/', { replace: true })} />
              </div>
            </div>
          )}
        </>
      )}
    </PortalShell>
  )
}

function MyMessages({ supabase, user, profile }) {
  const [leads, setLeads] = useState(null)
  const [openId, setOpenId] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const { data, error: e } = await supabase
      .from('leads')
      .select('id, created_at, updated_at, service, message, status, user_id')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
    if (e) setError(friendlyError(e))
    setLeads(data || [])
  }, [supabase, user.id])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load() only sets state after awaiting the network
    load()
  }, [load])

  return (
    <>
      <NewMessage profile={profile} user={user} onSent={load} />
      <div className="pt-card">
        <h2>My messages</h2>
        {error && <p className="form-error">{error}</p>}
        {leads === null ? (
          <Loading />
        ) : leads.length === 0 ? (
          <p className="pt-muted">No messages yet. Send us one above and our replies will appear here.</p>
        ) : (
          <ul className="pt-list">
            {leads.map((l) => (
              <li key={l.id} className={openId === l.id ? 'open' : ''}>
                <button className="pt-row" onClick={() => setOpenId(openId === l.id ? null : l.id)} aria-expanded={openId === l.id}>
                  <span className="pt-row-main">
                    <strong>{l.service || 'General enquiry'}</strong>
                    <span className="pt-muted pt-small">{fmtDate(l.created_at)}</span>
                  </span>
                  <StatusBadge status={l.status} />
                </button>
                {openId === l.id && (
                  <div className="pt-detail">
                    <div className="pt-msg pt-msg-client">
                      <div className="pt-msg-meta">You · {fmtDate(l.created_at)}</div>
                      <div className="pt-msg-body">{l.message || '(no message)'}</div>
                    </div>
                    <Thread supabase={supabase} lead={l} userId={user.id} asAdmin={false} onChange={load} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}

function NewMessage({ profile, user, onSent }) {
  const initial = {
    name: profile?.full_name || profile?.username || '',
    email: user.email || '',
    phone: profile?.phone || '',
    service: '',
    message: '',
  }
  const { form, onChange, onSubmit, sending, sent, error, honeypotField, reset } = useLeadForm('portal', initial, {
    page: '/account',
  })

  useEffect(() => {
    if (sent) onSent()
  }, [sent, onSent])

  return (
    <div className="pt-card form-card">
      <h2>Send a new message</h2>
      {sent ? (
        <div>
          <p className="pt-notice" role="status">Thanks! Your message has been sent. Our reply will appear below.</p>
          <button className="btn btn-sm" onClick={() => reset(initial)}>Write another</button>
        </div>
      ) : (
        <form onSubmit={onSubmit}>
          <div {...honeypotField.wrapperProps}><input {...honeypotField.inputProps} /></div>
          <div className="pt-two">
            <div className="fld"><input name="name" value={form.name} onChange={onChange} placeholder="Your name*" required /></div>
            <div className="fld"><input name="phone" value={form.phone} onChange={onChange} placeholder="Phone" /></div>
          </div>
          <div className="fld"><input name="email" type="email" value={form.email} onChange={onChange} placeholder="Email*" required /></div>
          <div className="fld">
            <select name="service" value={form.service} onChange={onChange}>
              <option value="">General enquiry</option>
              {SERVICE_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="fld"><textarea name="message" value={form.message} onChange={onChange} placeholder="How can we help?*" rows={4} required /></div>
          <button type="submit" className="btn" disabled={sending}>{sending ? 'Sending…' : 'Send message →'}</button>
          {error && <p className="form-error" role="alert">{error}</p>}
        </form>
      )}
    </div>
  )
}

function ProfileCard({ supabase, user, profile, onSaved }) {
  const [f, setF] = useState({
    full_name: profile?.full_name || '',
    username: profile?.username || '',
    phone: profile?.phone || '',
    company: profile?.company || '',
  })
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')
  const on = (e) => setF((s) => ({ ...s, [e.target.name]: e.target.value }))

  const save = async (e) => {
    e.preventDefault()
    setBusy(true)
    setMsg('')
    setError('')
    const username = f.username.trim().toLowerCase() || null
    if (username && !/^[a-z0-9_.]{3,30}$/.test(username)) {
      setBusy(false)
      return setError('Username: 3-30 characters, letters, numbers, dot or underscore.')
    }
    const { error: e2 } = await supabase
      .from('profiles')
      .update({
        full_name: f.full_name.trim() || null,
        username,
        phone: f.phone.trim() || null,
        company: f.company.trim() || null,
      })
      .eq('id', user.id)
    setBusy(false)
    if (e2) return setError(/duplicate|unique/i.test(e2.message) ? 'That username is taken.' : friendlyError(e2))
    setMsg('Saved.')
    onSaved()
  }

  return (
    <div className="pt-card form-card">
      <h2>My profile</h2>
      <form onSubmit={save}>
        <label className="pt-label">Email<input value={user.email} disabled /></label>
        <label className="pt-label">Full name<input name="full_name" value={f.full_name} onChange={on} /></label>
        <label className="pt-label">Username<input name="username" value={f.username} onChange={on} placeholder="for signing in" /></label>
        <label className="pt-label">Phone<input name="phone" value={f.phone} onChange={on} /></label>
        <label className="pt-label">Company<input name="company" value={f.company} onChange={on} /></label>
        <button className="btn btn-sm" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button>
        {msg && <span className="pt-ok"> {msg}</span>}
        {error && <p className="form-error" role="alert">{error}</p>}
      </form>
    </div>
  )
}

function PasswordCard({ supabase }) {
  const [pw, setPw] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')

  const save = async (e) => {
    e.preventDefault()
    setBusy(true)
    setMsg('')
    setError('')
    const { error: e2 } = await supabase.auth.updateUser({ password: pw })
    setBusy(false)
    if (e2) return setError(friendlyError(e2))
    setPw('')
    setMsg('Password changed.')
  }

  return (
    <div className="pt-card form-card" id="password">
      <h2>Change password</h2>
      <form onSubmit={save}>
        <div className="fld">
          <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="New password (min. 6 characters)" minLength={6} required autoComplete="new-password" />
        </div>
        <button className="btn btn-sm" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</button>
        {msg && <span className="pt-ok"> {msg}</span>}
        {error && <p className="form-error" role="alert">{error}</p>}
      </form>
    </div>
  )
}

function DeleteAccountCard({ supabase, user, onDeleted }) {
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const del = async (e) => {
    e.preventDefault()
    if (confirm.trim().toLowerCase() !== 'delete') return
    setBusy(true)
    setError('')
    try {
      const { data } = await supabase.auth.getSession()
      const res = await fetch(`${SUPABASE_URL}/functions/v1/delete-account`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${data.session?.access_token}` },
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok || !body.ok) throw new Error(body.error || 'Could not delete the account.')
      await supabase.auth.signOut()
      onDeleted()
    } catch (err) {
      setError(friendlyError(err))
      setBusy(false)
    }
  }

  return (
    <div className="pt-card form-card">
      <h2>Delete my account</h2>
      <p className="pt-small pt-muted" style={{ marginBottom: 14 }}>
        Permanently deletes your login ({user.email}), profile, seller profile, portfolio, services, images and
        marketplace requests. This cannot be undone.
      </p>
      <form onSubmit={del}>
        <div className="fld">
          <input value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder='Type "delete" to confirm' aria-label='Type "delete" to confirm' />
        </div>
        <button className="btn btn-sm btn-ghost pt-danger" disabled={busy || confirm.trim().toLowerCase() !== 'delete'}>
          {busy ? 'Deleting…' : 'Delete my account permanently'}
        </button>
        {error && <p className="form-error" role="alert">{error}</p>}
      </form>
    </div>
  )
}
