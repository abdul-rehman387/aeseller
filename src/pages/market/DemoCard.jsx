import { useEffect, useRef, useState } from 'react'
import { CheckCircle2, CreditCard, XCircle } from 'lucide-react'
import { priceLabel } from './catalog'

const START = 500
const CARDS = {
  ok: { label: 'Card that works', number: '4242 4242 4242 4242' },
  bad: { label: 'Card that is declined', number: '4000 0000 0000 0002' },
}

/**
 * Practice card payment, to show how paying by card will look. Everything happens on this page:
 * no money moves, no order is created and nothing is sent anywhere. The card fields are fixed
 * on purpose, so nobody can type a real card number.
 */
export default function DemoCard({ total, currency }) {
  const [card, setCard] = useState('ok')
  const [balance, setBalance] = useState(START)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])

  const money = (v) => priceLabel(Math.round(v * 100) / 100, currency)
  const left = Math.round((balance - total) * 100) / 100

  const pay = () => {
    setBusy(true)
    setResult(null)
    timer.current = setTimeout(() => {
      setBusy(false)
      if (card === 'bad') return setResult({ ok: false, why: 'The bank declined this card.' })
      if (left < 0) return setResult({ ok: false, why: 'There is not enough money on the demo card.' })
      setBalance(left)
      setResult({ ok: true, before: balance, after: left })
    }, 1300)
  }

  return (
    <section className="pt-card st-democard" aria-label="Demo card payment">
      <div className="st-demo-head">
        <h2><CreditCard size={18} /> Pay by card</h2>
        <span>Demo only</span>
      </div>
      <p className="pt-small pt-muted">A practice payment. No real money is taken and no order is created.</p>

      <div className="st-plastic" aria-hidden="true">
        <b>AE Seller demo card</b>
        <em>{CARDS[card].number}</em>
        <span>DEMO BUYER</span><span>12/30</span>
      </div>

      <label>
        Test card
        <select value={card} disabled={busy} onChange={(e) => { setCard(e.target.value); setResult(null) }}>
          {Object.entries(CARDS).map(([k, c]) => <option key={k} value={k}>{c.label}</option>)}
        </select>
      </label>
      <label>Card number<input readOnly value={CARDS[card].number} /></label>
      <div className="st-demo-two">
        <label>Expiry<input readOnly value="12/30" /></label>
        <label>CVC<input readOnly value="123" /></label>
      </div>

      {result?.ok ? (
        <div className="st-demo-result ok" role="status">
          <strong><CheckCircle2 size={18} /> Demo payment approved</strong>
          <div className="st-sum-row"><span>Card balance before</span><span>{money(result.before)}</span></div>
          <div className="st-sum-row"><span>Amount cut</span><span>-{money(total)}</span></div>
          <div className="st-sum-row st-sum-total"><span>Card balance now</span><strong>{money(result.after)}</strong></div>
        </div>
      ) : (
        <>
          <div className="st-sum-row"><span>Demo card balance</span><span>{money(balance)}</span></div>
          <div className="st-sum-row"><span>Amount to cut</span><span>-{money(total)}</span></div>
          {result && <p className="st-demo-result bad" role="alert"><strong><XCircle size={18} /> Payment declined</strong>{result.why} Nothing was cut from the card.</p>}
        </>
      )}
      {result?.ok ? (
        <button type="button" className="btn btn-ghost st-full" onClick={() => { setBalance(START); setResult(null) }}>Start again</button>
      ) : (
        <button type="button" className="btn st-full" disabled={busy} onClick={pay}>{busy ? 'Checking card…' : `Pay ${money(total)} (demo)`}</button>
      )}
    </section>
  )
}
