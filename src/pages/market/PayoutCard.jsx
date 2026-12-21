import { useEffect, useState } from 'react'
import { friendlyError } from '../../lib/useAuth'
import { fmtDate } from '../portal/format'
import { PAYOUT_METHODS } from './sales'

const BLANK = { method: 'bank', account_name: '', account_number: '', bank_name: '', swift: '', country: '' }
const toForm = (row) => Object.fromEntries(Object.keys(BLANK).map((k) => [k, row?.[k] || BLANK[k]]))

/** Account > Settings: where a seller's earnings are paid. Shown to sellers only. */
export default function PayoutCard({ supabase, user }) {
  const [saved, setSaved] = useState() // undefined = not known yet, false = not a seller, null = nothing saved
  const [f, setF] = useState(BLANK)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let on = true
    Promise.all([
      supabase.from('seller_profiles').select('id').eq('id', user.id).maybeSingle(),
      supabase.from('seller_payouts').select('*').eq('id', user.id).maybeSingle(),
    ]).then(([seller, payout]) => {
      if (!on) return
      const e = seller.error || payout.error
      if (e) return setError(friendlyError(e))
      setSaved(seller.data ? payout.data : false)
      setF(toForm(payout.data))
    })
    return () => {
      on = false
    }
  }, [supabase, user.id])

  if (error && saved === undefined) return <p className="form-error">{error}</p>
  if (saved === undefined || saved === false) return null

  const bank = f.method === 'bank'
  const on = (e) => {
    const { name, value } = e.target
    setMsg('')
    // A number typed for one method must not be saved for another.
    setF((s) => (name === 'method' ? { ...s, method: value, account_number: value === saved?.method ? saved.account_number : '' } : { ...s, [name]: value }))
  }
  const run = async (query, text) => {
    setBusy(true)
    setMsg('')
    setError('')
    const { data, error: e } = await query
    setBusy(false)
    if (e) return setError(friendlyError(e))
    setSaved(data)
    setF(toForm(data))
    setMsg(text)
  }
  const save = (e) => {
    e.preventDefault()
    const t = (v) => v.trim() || null
    run(
      supabase
        .from('seller_payouts')
        .upsert({
          id: user.id,
          method: f.method,
          account_name: f.account_name.trim(),
          account_number: f.account_number.trim(),
          bank_name: bank ? t(f.bank_name) : null,
          swift: bank ? t(f.swift) : null,
          country: t(f.country),
        })
        .select()
        .single(),
      'Saved.',
    )
  }
  const remove = () => {
    if (window.confirm('Remove your payment details?')) run(supabase.from('seller_payouts').delete().eq('id', user.id).then(({ error: e }) => ({ data: null, error: e })), 'Removed.')
  }

  return (
    <div className="pt-card form-card" id="payout">
      <h2>Payment profile</h2>
      <p className="pt-small pt-muted" style={{ marginBottom: 14 }}>
        Where we send your earnings. Only you and the AE Seller team can see this. Never enter a card number, PIN or password here.
      </p>
      <form onSubmit={save} autoComplete="off">
        <label className="pt-label">
          Pay me by
          <select name="method" value={f.method} onChange={on}>
            {Object.entries(PAYOUT_METHODS).map(([k, m]) => <option key={k} value={k}>{m.label}</option>)}
          </select>
        </label>
        <label className="pt-label">Account holder name*<input name="account_name" value={f.account_name} onChange={on} required minLength={2} maxLength={120} /></label>
        {bank && <label className="pt-label">Bank name*<input name="bank_name" value={f.bank_name} onChange={on} required minLength={2} maxLength={120} /></label>}
        <label className="pt-label">{PAYOUT_METHODS[f.method].number}*<input name="account_number" value={f.account_number} onChange={on} required minLength={3} maxLength={120} /></label>
        {bank && <label className="pt-label">SWIFT / BIC (for payments from abroad)<input name="swift" value={f.swift} onChange={on} maxLength={40} /></label>}
        <label className="pt-label">Country<input name="country" value={f.country} onChange={on} maxLength={80} /></label>
        <div className="ds-btns">
          <button className="btn btn-sm" disabled={busy}>{busy ? 'Saving…' : 'Save payment details'}</button>
          {saved && <button type="button" className="btn btn-sm btn-ghost pt-danger" onClick={remove} disabled={busy}>Remove</button>}
        </div>
        {msg && <p className="pt-ok" role="status">{msg}</p>}
        {saved && !msg && <p className="pt-small pt-muted">Last changed {fmtDate(saved.updated_at)}</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
      </form>
    </div>
  )
}
