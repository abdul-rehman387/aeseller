import { useState } from 'react'
import { friendlyError } from '../../lib/useAuth'
import { SUPABASE_URL } from '../../lib/supabase'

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
