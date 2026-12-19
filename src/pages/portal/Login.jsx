import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import useAuth, { friendlyError } from '../../lib/useAuth'
import { getSupabase } from '../../lib/supabase'
import { Loading, PortalShell } from './ui'

const EMPTY = { identifier: '', fullName: '', username: '', phone: '', email: '', password: '', type: '' }

/** /login and /signup: sign in with email or username + password, or create an account. */
export default function Login() {
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { loading, user, isAdmin } = useAuth()
  // The mode follows the URL (/login vs /signup) until the visitor switches tabs on this page.
  const [picked, setPicked] = useState({ path: pathname, mode: null })
  const mode = (picked.path === pathname && picked.mode) || (pathname === '/signup' ? 'signup' : 'signin')
  const setMode = (m) => setPicked({ path: pathname, mode: m })
  const [f, setF] = useState(EMPTY)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const next = params.get('next')
  const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : null

  // "Become a seller" links lead here: preselect Seller. The visitor can still change it.
  const type = f.type || (params.get('type') === 'seller' || /tab=(seller|listings)/.test(safeNext || '') ? 'seller' : 'buyer')
  const home = isAdmin ? '/admin' : mode === 'signup' && type === 'seller' ? '/account?tab=seller' : '/account'

  // Already signed in: go straight to the right place.
  useEffect(() => {
    if (!loading && user) navigate(safeNext || home, { replace: true })
  }, [loading, user, home, safeNext, navigate])

  const on = (e) => setF((s) => ({ ...s, [e.target.name]: e.target.value }))
  const switchTo = (m) => {
    setMode(m)
    setError('')
    setNotice('')
  }

  const signIn = async (supabase) => {
    const { data: email, error: e1 } = await supabase.rpc('login_email', { identifier: f.identifier })
    if (e1) throw e1
    if (!email) throw new Error('Invalid login credentials')
    const { error: e2 } = await supabase.auth.signInWithPassword({ email, password: f.password })
    if (e2) throw e2
  }

  const signUp = async (supabase) => {
    const username = f.username.trim().toLowerCase()
    if (username) {
      if (!/^[a-z0-9_.]{3,30}$/.test(username))
        throw new Error('Username: 3-30 characters, letters, numbers, dot or underscore.')
      const { data: free } = await supabase.rpc('username_available', { name: username })
      if (!free) throw new Error('That username is taken. Please choose another.')
    }
    const { data, error: e } = await supabase.auth.signUp({
      email: f.email.trim(),
      password: f.password,
      options: {
        data: { full_name: f.fullName.trim(), username, phone: f.phone.trim(), account_type: type },
        emailRedirectTo: `${window.location.origin}/account`,
      },
    })
    if (e) throw e
    // Supabase hides "already registered" behind an empty identities list.
    if (data.user && data.user.identities?.length === 0) throw new Error('User already registered')
    if (!data.session) {
      setNotice('Account created. Check your email and click the confirmation link, then sign in.')
      setMode('signin')
      setF((s) => ({ ...EMPTY, identifier: s.email }))
    }
  }

  const forgot = async (supabase) => {
    const { data: email } = await supabase.rpc('login_email', { identifier: f.identifier })
    if (email) {
      const { error: e } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/account#password`,
      })
      if (e) throw e
    }
    // Same answer either way, so the form doesn't reveal which accounts exist.
    setNotice('If that account exists, we have emailed a password reset link.')
    setMode('signin')
  }

  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const supabase = await getSupabase()
      if (mode === 'signin') await signIn(supabase)
      else if (mode === 'signup') await signUp(supabase)
      else await forgot(supabase)
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setBusy(false)
    }
  }

  const title = mode === 'signup' ? 'Create your account' : mode === 'forgot' ? 'Reset your password' : 'Sign in'

  return (
    <PortalShell eyebrow="Client Portal" title={title}>
      {loading ? (
        <Loading />
      ) : user ? (
        <Loading text="Signing you in…" />
      ) : (
        <div className="pt-auth">
          <div className="form-card">
            {mode !== 'forgot' && (
              <div className="pt-tabs" role="tablist">
                <button type="button" role="tab" aria-selected={mode === 'signin'} className={mode === 'signin' ? 'on' : ''} onClick={() => switchTo('signin')}>Sign in</button>
                <button type="button" role="tab" aria-selected={mode === 'signup'} className={mode === 'signup' ? 'on' : ''} onClick={() => switchTo('signup')}>Create account</button>
              </div>
            )}
            {notice && <p className="pt-notice" role="status">{notice}</p>}
            <form onSubmit={submit}>
              {mode === 'signup' ? (
                <>
                  <fieldset className="pt-type">
                    <legend>I want to</legend>
                    {[['buyer', 'Buy', 'Products and services'], ['seller', 'Sell', 'My services and projects']].map(([v, label, text]) => (
                      <label key={v} className={type === v ? 'on' : ''}>
                        <input type="radio" name="type" value={v} checked={type === v} onChange={on} />
                        <span><strong>{label}</strong><small>{text}</small></span>
                      </label>
                    ))}
                  </fieldset>
                  <div className="fld"><input name="fullName" value={f.fullName} onChange={on} placeholder="Full name*" required autoComplete="name" /></div>
                  <div className="fld"><input name="username" value={f.username} onChange={on} placeholder="Username (to sign in without email)" autoComplete="username" /></div>
                  <div className="fld"><input name="phone" value={f.phone} onChange={on} placeholder="Phone / WhatsApp number" autoComplete="tel" /></div>
                  <div className="fld"><input name="email" type="email" value={f.email} onChange={on} placeholder="Email address*" required autoComplete="email" /></div>
                  <div className="fld"><input name="password" type="password" value={f.password} onChange={on} placeholder="Password* (min. 6 characters)" required minLength={6} autoComplete="new-password" /></div>
                </>
              ) : (
                <>
                  <div className="fld"><input name="identifier" value={f.identifier} onChange={on} placeholder="Email or username*" required autoComplete="username" /></div>
                  {mode === 'signin' && (
                    <div className="fld"><input name="password" type="password" value={f.password} onChange={on} placeholder="Password*" required autoComplete="current-password" /></div>
                  )}
                </>
              )}
              <button type="submit" className="btn" disabled={busy} style={{ width: '100%', justifyContent: 'center' }}>
                {busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : mode === 'forgot' ? 'Send reset link' : 'Sign in'}
              </button>
              {error && <p className="form-error" role="alert">{error}</p>}
            </form>
            <p className="pt-small pt-muted pt-center-text">
              {mode === 'signin' && <button type="button" className="pt-link" onClick={() => switchTo('forgot')}>Forgot password?</button>}
              {mode === 'forgot' && <button type="button" className="pt-link" onClick={() => switchTo('signin')}>Back to sign in</button>}
              {mode === 'signup' && type === 'seller' && (
                <>Your seller page goes live right away with your name. Your email and phone are shown to signed-in users only, and you can edit or remove them any time. </>
              )}
              {mode === 'signup' && <>By creating an account you agree to our <Link to="/privacy">Privacy Policy</Link>.</>}
            </p>
          </div>
          <div className="pt-auth-side">
            <h2>Your AE Seller client portal</h2>
            <ul>
              <li>See every message you've sent us and our replies</li>
              <li>Chat with our team about your project</li>
              <li>Send new requests any time</li>
              <li>Buy products, or sell your own services</li>
              <li>Accounts are approved instantly</li>
            </ul>
            <p className="pt-muted">Prefer not to sign up? <Link to="/contact">Contact us</Link> directly.</p>
          </div>
        </div>
      )}
    </PortalShell>
  )
}
