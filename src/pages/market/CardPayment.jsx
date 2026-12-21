import { useEffect, useRef, useState } from 'react'
import { CheckCircle2, Lock, XCircle } from 'lucide-react'
import { priceLabel } from './catalog'
import { TEST_BALANCE, TEST_CARDS, cardBrand, expiryError, formatExpiry, groupCard, luhnOk } from '../../lib/payments'

/** Visa / Mastercard acceptance marks. */
export function CardBrands({ active = null, only = false }) {
  const show = (b) => !only || active === b
  return (
    <span className="st-brands" aria-label="Visa and Mastercard">
      {show('visa') && <span className={`st-brand st-visa${active && active !== 'visa' ? ' dim' : ''}`} aria-hidden="true">VISA</span>}
      {show('mastercard') && <span className={`st-brand st-mc${active && active !== 'mastercard' ? ' dim' : ''}`} aria-hidden="true">
        <svg viewBox="0 0 38 24" width="30" height="19"><circle cx="14" cy="12" r="9" fill="#eb001b" /><circle cx="24" cy="12" r="9" fill="#f79e1b" /><path d="M19 4.4a9 9 0 0 1 0 15.2 9 9 0 0 1 0-15.2Z" fill="#ff5f00" /></svg>
      </span>}
    </span>
  )
}

/**
 * Card form shown in the cart. Test mode for now (see src/lib/payments.js): only the test cards
 * work, no money moves, no order is created and nothing typed is sent anywhere.
 */
export default function CardPayment({ total, currency }) {
  const [name, setName] = useState('')
  const [digits, setDigits] = useState('')
  const [exp, setExp] = useState('')
  const [cvc, setCvc] = useState('')
  const [errors, setErrors] = useState({})
  const [balance, setBalance] = useState(TEST_BALANCE)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])

  const brand = cardBrand(digits)
  const money = (v) => priceLabel(Math.round(v * 100) / 100, currency)
  const left = Math.round((balance - total) * 100) / 100

  const fill = (c) => {
    setDigits(c.number)
    setName((n) => n || 'Test Buyer')
    setExp((e) => e || '12/30')
    setCvc((v) => v || '123')
    setErrors({})
    setResult(null)
  }
  const edit = (set) => (v) => {
    set(v)
    setErrors({})
    setResult(null)
  }

  const pay = (e) => {
    e.preventDefault()
    const errs = {}
    if (!name.trim()) errs.name = 'Enter the name on the card.'
    if (!brand) errs.number = 'Only Visa and Mastercard are accepted.'
    else if (!luhnOk(digits) || digits.length !== 16) errs.number = 'This card number is not valid.'
    else if (!TEST_CARDS.some((c) => c.number === digits)) errs.number = 'Test mode: use one of the test cards above. Real cards cannot be charged yet.'
    const expErr = expiryError(exp)
    if (expErr) errs.exp = expErr
    if (!/^\d{3}$/.test(cvc)) errs.cvc = 'Enter the 3 digits on the back.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setBusy(true)
    setResult(null)
    timer.current = setTimeout(() => {
      setBusy(false)
      if (!TEST_CARDS.find((c) => c.number === digits).ok) return setResult({ ok: false, why: 'The bank declined this card.' })
      if (left < 0) return setResult({ ok: false, why: 'There is not enough money on the test card.' })
      setBalance(left)
      setResult({ ok: true, before: balance, after: left })
    }, 1300)
  }

  const err = (k) => errors[k] && <span className="st-cc-err" id={`cc-${k}-err`}>{errors[k]}</span>
  const aria = (k) => (errors[k] ? { 'aria-invalid': true, 'aria-describedby': `cc-${k}-err` } : {})
  const shown = groupCard(digits.padEnd(16, '•').slice(0, 16))

  if (result?.ok) {
    return (
      <div className="st-cc">
        <div className="st-demo-result ok" role="status">
          <strong><CheckCircle2 size={18} /> Test payment approved</strong>
          <div className="st-sum-row"><span>Card balance before</span><span>{money(result.before)}</span></div>
          <div className="st-sum-row"><span>Amount cut</span><span>-{money(total)}</span></div>
          <div className="st-sum-row st-sum-total"><span>Card balance now</span><strong>{money(result.after)}</strong></div>
        </div>
        <p className="pt-small pt-muted">Test mode: no real money was taken and no order was created.</p>
        <button type="button" className="btn btn-ghost st-full" onClick={() => { setBalance(TEST_BALANCE); setResult(null) }}>Start again</button>
      </div>
    )
  }

  return (
    <form className="st-cc" onSubmit={pay} noValidate autoComplete="off">
      <div className={`st-plastic${brand ? ` is-${brand}` : ''}`} aria-hidden="true">
        <b>AE Seller</b>
        <span className="st-plastic-brand">{brand ? <CardBrands active={brand} only /> : null}</span>
        <em>{shown}</em>
        <span>{name.trim().toUpperCase() || 'NAME ON CARD'}</span>
        <span>{exp || 'MM/YY'}</span>
      </div>

      <div className="st-testcards">
        <span>Test cards:</span>
        {TEST_CARDS.map((c) => <button key={c.number} type="button" onClick={() => fill(c)} disabled={busy}>{c.label}</button>)}
      </div>

      <label>
        Name on card
        <input value={name} maxLength={60} disabled={busy} onChange={(e) => edit(setName)(e.target.value)} {...aria('name')} />
        {err('name')}
      </label>
      <label>
        Card number
        <span className="st-cc-num">
          <input value={groupCard(digits)} inputMode="numeric" placeholder="1234 5678 9012 3456" disabled={busy}
            onChange={(e) => edit(setDigits)(e.target.value.replace(/\D/g, '').slice(0, 16))} {...aria('number')} />
          <CardBrands active={brand} />
        </span>
        {err('number')}
      </label>
      <div className="st-demo-two">
        <label>
          Expiry (MM/YY)
          <input value={exp} inputMode="numeric" placeholder="MM/YY" disabled={busy} onChange={(e) => edit(setExp)(formatExpiry(e.target.value))} {...aria('exp')} />
          {err('exp')}
        </label>
        <label>
          CVC
          <input value={cvc} inputMode="numeric" placeholder="123" disabled={busy} onChange={(e) => edit(setCvc)(e.target.value.replace(/\D/g, '').slice(0, 3))} {...aria('cvc')} />
          {err('cvc')}
        </label>
      </div>

      <div className="st-sum-row"><span>Test card balance</span><span>{money(balance)}</span></div>
      <div className="st-sum-row"><span>Amount to cut</span><span>-{money(total)}</span></div>
      {result && <p className="st-demo-result bad" role="alert"><strong><XCircle size={18} /> Payment declined</strong>{result.why} Nothing was cut from the card.</p>}

      <button className="btn st-full" disabled={busy}><Lock size={15} /> {busy ? 'Checking card…' : `Pay ${money(total)}`}</button>
      <p className="pt-small pt-muted">Test mode: only the test cards work. No real money is taken and nothing you type leaves this page.</p>
    </form>
  )
}
