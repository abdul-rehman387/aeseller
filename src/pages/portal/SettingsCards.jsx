import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { friendlyError } from '../../lib/useAuth'
import { SUPABASE_URL } from '../../lib/supabase'
import { SELLER_STATUS } from '../market/data'

export function ProfileCard({ supabase, user, profile, onSaved }) {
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

export function PasswordCard({ supabase }) {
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

/** Who is signed in on this account, and a way to end every other session. */
export function SessionsCard({ supabase, user }) {
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')
  const when = (d) => (d ? new Date(d).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '-')

  const signOutOthers = async () => {
    setBusy(true)
    setMsg('')
    setError('')
    const { error: e } = await supabase.auth.signOut({ scope: 'others' })
    setBusy(false)
    if (e) return setError(friendlyError(e))
    setMsg('Done. Other devices will be signed out within the hour.')
  }

  return (
    <div className="pt-card">
      <h2>Sign-in details</h2>
      <dl className="pt-facts">
        <div><dt>Email</dt><dd>{user.email}</dd></div>
        <div><dt>Last sign-in</dt><dd>{when(user.last_sign_in_at)}</dd></div>
        <div><dt>Account created</dt><dd>{when(user.created_at)}</dd></div>
      </dl>
      <p className="pt-small pt-muted">Used a shared computer or lost a phone? Sign out everywhere except this device, then change your password.</p>
      <div className="ds-btns">
        <button type="button" className="btn btn-sm btn-ghost" onClick={signOutOthers} disabled={busy}>{busy ? 'Please wait…' : 'Sign out other devices'}</button>
      </div>
      {msg && <p className="pt-ok" role="status">{msg}</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  )
}

/** Buyer / seller status. Both are approved automatically; only posts are checked. */
export function AccountTypeCard({ supabase, user, go }) {
  const [seller, setSeller] = useState()
  const [error, setError] = useState('')

  useEffect(() => {
    supabase.from('seller_profiles').select('slug, status, available').eq('id', user.id).maybeSingle().then(({ data, error: e }) => {
      if (e) setError(friendlyError(e))
      setSeller(data ?? null)
    })
  }, [supabase, user.id])

  const toggle = async (e) => {
    const available = e.target.checked
    setError('')
    setSeller((s) => ({ ...s, available }))
    const { error: e2 } = await supabase.from('seller_profiles').update({ available }).eq('id', user.id)
    if (e2) {
      setSeller((s) => ({ ...s, available: !available }))
      setError(friendlyError(e2))
    }
  }

  return (
    <div className="pt-card">
      <h2>Account type</h2>
      <dl className="pt-facts">
        <div><dt>Buyer</dt><dd><span className="pt-badge mk-post-approved">Approved</span></dd></div>
        <div>
          <dt>Seller</dt>
          <dd>
            {seller === undefined ? '…' : seller ? (
              <span className={`pt-badge mk-post-${seller.status === 'approved' ? 'approved' : 'rejected'}`}>{SELLER_STATUS[seller.status]}</span>
            ) : 'Not a seller yet'}
          </dd>
        </div>
      </dl>
      {seller && <label className="pt-check"><input type="checkbox" checked={seller.available} onChange={toggle} /> Available for new work</label>}
      {seller !== undefined && (
        <div className="ds-btns">
          <button type="button" className="btn btn-sm" onClick={() => go('seller')}>{seller ? 'Edit seller profile' : 'Start selling'}</button>
          {seller && <Link className="btn btn-sm btn-ghost" to={`/seller/${seller.slug}`}>View my public page</Link>}
        </div>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  )
}

export function DeleteAccountCard({ supabase, user, onDeleted }) {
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
        Permanently deletes your login ({user.email}), profile, seller profile, payment details, portfolio, services, images and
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
