import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import icon from '../../../assets/AE-Seller-Icon.png'
import { FROM, PAGE_W, invoiceNo, money, totals } from './invoiceData'
import './invoice.css'

const day = (d) => (d ? new Date(`${d}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '')

function Party({ heading, name, title, rows }) {
  return (
    <div className="inv-party">
      <span className="inv-cap">{heading}</span>
      <strong className="inv-name">{name || '—'}</strong>
      {title && <span className="inv-role">{title}</span>}
      <dl className="inv-dl">
        {rows.filter(([, v]) => v).map(([k, v]) => (
          <div key={k}><dt>{k}</dt><dd>: {v}</dd></div>
        ))}
      </dl>
    </div>
  )
}

/** The printable invoice, laid out like the design (A4). */
export function InvoiceSheet({ inv }) {
  const t = totals(inv)
  const cur = inv.currency || 'USD'
  const payment = (inv.payment || []).filter((p) => p.label || p.value)
  return (
    <article className={`inv-sheet${inv.status === 'cancelled' ? ' is-void' : ''}`}>
      <div className="inv-bar inv-bar-top"><i /></div>
      <div className="inv-body">
        <div className="inv-head">
          <div className="inv-brand">
            <img src={icon} alt="" />
            <span><b>AE Seller</b><small>Advanced Enterprise</small></span>
          </div>
          <div className="inv-tag">
            <span>Invoice</span>
            <small>No. # {invoiceNo(inv.invoice_no)}</small>
          </div>
        </div>

        <section className="inv-parties">
          <Party heading="Invoice from:" name={FROM.name} title={FROM.title} rows={[['Phone', FROM.phone], ['Email', FROM.email], ['Web', FROM.web]]} />
          <Party
            heading="Invoice to:"
            name={inv.client_name}
            title={[inv.client_title, inv.client_company].filter(Boolean).join(', ')}
            rows={[['Phone', inv.client_phone], ['Email', inv.client_email], ['Address', inv.client_address]]}
          />
          <div className="inv-due">
            <span>{inv.status === 'paid' ? 'Paid in full:' : 'Total Due:'}</span>
            <strong>{money(t.total, cur)}</strong>
            <dl className="inv-dl">
              <div><dt>Invoice Date</dt><dd>: {day(inv.issue_date)}</dd></div>
              {inv.due_date && <div><dt>Due Date</dt><dd>: {day(inv.due_date)}</dd></div>}
              {inv.reference && <div><dt>Reference</dt><dd>: {inv.reference}</dd></div>}
            </dl>
          </div>
        </section>

        <table className="inv-table">
          <thead>
            <tr>
              <th className="c-desc" colSpan={2}><span>No.</span><span>Item Descriptions</span></th>
              <th>Unit Price</th>
              <th>Quantity</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {(inv.items || []).map((it, i) => (
              <tr key={i}>
                <td className="c-no">{String(i + 1).padStart(2, '0')}.</td>
                <td className="c-text">{it.description || '—'}</td>
                <td>{money(it.price, cur)}</td>
                <td>{Number(it.qty) || 0}</td>
                <td>{money((Number(it.price) || 0) * (Number(it.qty) || 0), cur)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <section className="inv-sums">
          <div className="inv-pay">
            {payment.length > 0 && (
              <>
                <h4>Payment Method</h4>
                <div className="inv-pay-cols">
                  {payment.map((p, i) => (
                    <div key={i}><b>{p.label}</b><span>{p.value}</span></div>
                  ))}
                </div>
              </>
            )}
          </div>
          <div className="inv-totals">
            <div className="inv-row dark"><span>Sub Total</span><span>{money(t.sub, cur)}</span></div>
            {t.discount > 0 && <div className="inv-row"><span>Discount</span><span>− {money(t.discount, cur)}</span></div>}
            <div className="inv-row"><span>Tax: {Number(inv.tax_rate) || 0}%</span><span>{money(t.tax, cur)}</span></div>
            <div className="inv-row orange"><span>Grand Total</span><span>{money(t.total, cur)}</span></div>
          </div>
        </section>

        <section className="inv-foot">
          <div className="inv-terms">
            {inv.terms && (
              <>
                <h5>Terms &amp; Conditions:</h5>
                {inv.terms.split(/\n+/).filter(Boolean).map((line, i) => <p key={i}>{line}</p>)}
              </>
            )}
          </div>
          <div className="inv-sign">
            <span className="inv-signature">{inv.signed_by || ''}</span>
            <span className="inv-sign-line">Authorised Sign</span>
          </div>
        </section>

        <div className="inv-contact">
          <div><b>Email</b><span>{FROM.email}</span></div>
          <div><b>Phone</b><span>{FROM.phone}</span></div>
          <div><b>Web</b><span>{FROM.web}</span></div>
        </div>
        {inv.status === 'paid' && <span className="inv-stamp">Paid</span>}
        {inv.status === 'cancelled' && <span className="inv-stamp void">Cancelled</span>}
      </div>
      <div className="inv-bar inv-bar-bottom"><i /></div>
    </article>
  )
}

/** Shows the A4 sheet shrunk to fit its box (phones, side panels). */
export function FitSheet({ inv }) {
  const box = useRef(null)
  const [scale, setScale] = useState(1)
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const fit = () => setScale(Math.min(1, el.clientWidth / PAGE_W))
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <div className="inv-fit" ref={box}>
      <div style={{ zoom: scale }}><InvoiceSheet inv={inv} /></div>
    </div>
  )
}

/** Prints one invoice (or "Save as PDF" in the print window), then calls onDone. */
export function PrintInvoice({ inv, onDone }) {
  useEffect(() => {
    const title = document.title
    document.title = `Invoice ${invoiceNo(inv.invoice_no)} - ${inv.client_name || 'AE Seller'}`
    const done = () => onDone()
    window.addEventListener('afterprint', done)
    const t = setTimeout(() => window.print(), 300) // let the logo load
    return () => {
      clearTimeout(t)
      window.removeEventListener('afterprint', done)
      document.title = title
    }
  }, [inv, onDone])
  return createPortal(<div className="inv-print-root"><InvoiceSheet inv={inv} /></div>, document.body)
}
