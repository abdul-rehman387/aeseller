import { useCallback, useEffect, useMemo, useState } from 'react'
import { Ban, CheckCircle2, Copy, Pencil, Plus, Printer, Send, Trash2, X } from 'lucide-react'
import { friendlyError } from '../../../lib/useAuth'
import { Kebab } from '../../../components/ViewTools'
import { Loading } from '../ui'
import { invoiceNo, money, shortDay, totals } from './invoiceData'
import { FitSheet, InvoiceSheet, PrintInvoice } from './invoiceSheet'

const STATUS = { draft: 'Draft', sent: 'Sent', paid: 'Paid', cancelled: 'Cancelled' }
const CURRENCIES = ['USD', 'EUR', 'GBP', 'AED', 'SAR', 'PKR', 'CAD', 'AUD']
const DEFAULTS_KEY = 'ae-invoice-defaults'
const today = () => new Date().toLocaleDateString('en-CA') // yyyy-mm-dd, local
const addDays = (d, n) => {
  const x = new Date(`${d}T12:00:00`)
  x.setDate(x.getDate() + n)
  return x.toLocaleDateString('en-CA')
}
const blankItem = () => ({ description: '', price: '', qty: 1 })

/** Payment boxes, terms and signer are remembered on this computer so they need typing once. */
function saved() {
  try {
    return JSON.parse(localStorage.getItem(DEFAULTS_KEY)) || {}
  } catch {
    return {}
  }
}
function blankInvoice() {
  const d = saved()
  const issue = today()
  return {
    status: 'draft',
    client_name: '', client_title: '', client_company: '', client_email: '', client_phone: '', client_address: '',
    issue_date: issue, due_date: addDays(issue, 7), reference: '',
    currency: d.currency || 'USD',
    items: [blankItem()],
    tax_rate: d.tax_rate ?? 0, discount: 0,
    payment: d.payment?.length ? d.payment : [{ label: 'Bank Transfer', value: '' }],
    terms: d.terms ?? 'Payment is due by the due date shown above.\nPlease write the invoice number with your payment.',
    signed_by: d.signed_by ?? 'AE Seller',
  }
}
const isOverdue = (r) => r.status === 'sent' && r.due_date && r.due_date < today()

/** Admin > Invoices: make, print and track invoices for AE Seller's services. */
export default function AdminInvoices({ supabase }) {
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(null)
  const [printing, setPrinting] = useState(null)
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')

  const load = useCallback(async () => {
    const { data, error: e } = await supabase.from('invoices').select('*').order('created_at', { ascending: false }).limit(1000)
    setError(e ? friendlyError(e) : '')
    setRows(data || [])
  }, [supabase])
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load() only sets state after awaiting the network
    load()
  }, [load])

  const setState = async (r, next) => {
    const { error: e } = await supabase.from('invoices').update({ status: next }).eq('id', r.id)
    if (e) return setError(friendlyError(e))
    load()
  }
  const remove = async (r) => {
    if (!window.confirm(`Delete invoice ${invoiceNo(r.invoice_no)} for ${r.client_name}? This cannot be undone.`)) return
    const { error: e } = await supabase.from('invoices').delete().eq('id', r.id)
    if (e) return setError(friendlyError(e))
    load()
  }
  const duplicate = (r) => {
    const issue = today()
    // eslint-disable-next-line no-unused-vars -- drop the fields a new invoice gets fresh
    const { id, invoice_no, created_at, updated_at, paid_at, created_by, total, ...rest } = r
    setEditing({ ...rest, status: 'draft', issue_date: issue, due_date: addDays(issue, 7) })
  }
  const donePrinting = useCallback(() => setPrinting(null), [])

  const term = q.trim().toLowerCase()
  const shown = useMemo(
    () =>
      (rows || []).filter(
        (r) =>
          (!status || (status === 'overdue' ? isOverdue(r) : r.status === status)) &&
          (!term || [invoiceNo(r.invoice_no), r.client_name, r.client_company, r.client_email, r.reference].join(' ').toLowerCase().includes(term)),
      ),
    [rows, status, term],
  )

  if (editing) return <InvoiceEditor supabase={supabase} initial={editing} onClose={(changed) => { setEditing(null); if (changed) load() }} />

  const count = (fn) => (rows || []).filter(fn).length
  return (
    <div className="pt-card">
      {printing && <PrintInvoice inv={printing} onDone={donePrinting} />}
      <div className="pt-toolbar">
        <button type="button" className="btn btn-sm" onClick={() => setEditing(blankInvoice())}><Plus size={15} /> New invoice</button>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by number, client or email" aria-label="Search invoices" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="">All invoices</option>
          {Object.entries(STATUS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          <option value="overdue">Overdue</option>
        </select>
        <button type="button" className="btn btn-sm btn-ghost" onClick={load} title="Refresh">↻</button>
      </div>
      {rows && rows.length > 0 && (
        <p className="pt-small pt-muted">
          {count((r) => r.status === 'draft')} draft · {count((r) => r.status === 'sent')} waiting for payment · {count(isOverdue)} overdue · {count((r) => r.status === 'paid')} paid
        </p>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
      {rows === null ? (
        <Loading />
      ) : shown.length === 0 ? (
        <p className="pt-muted">{rows.length ? 'No invoices match.' : 'No invoices yet. Click “New invoice” to make the first one.'}</p>
      ) : (
        <ul className="pt-list">
          {shown.map((r) => {
            const st = isOverdue(r) ? 'overdue' : r.status
            return (
              <li key={r.id} className="st-admin-row">
                <span className="inv-thumb" aria-hidden="true"><div><InvoiceSheet inv={r} /></div></span>
                <div className="st-admin-info">
                  <strong>#{invoiceNo(r.invoice_no)} · {r.client_name}{r.client_company ? ` (${r.client_company})` : ''}</strong>
                  <span className="pt-small pt-muted">
                    <span className={`inv-st inv-st-${st}`}>{st === 'overdue' ? 'Overdue' : STATUS[st]}</span> · {money(r.total, r.currency)} · issued {shortDay(r.issue_date)}
                    {r.due_date && ` · due ${shortDay(r.due_date)}`}
                    {r.paid_at && ` · paid ${shortDay(r.paid_at)}`}
                    {r.reference && ` · ref ${r.reference}`}
                  </span>
                </div>
                <div className="mk-row-btns">
                  <button type="button" className="btn btn-sm btn-ghost" onClick={() => setPrinting(r)}><Printer size={14} /> Print / PDF</button>
                  <Kebab
                    label={`Actions for invoice ${invoiceNo(r.invoice_no)}`}
                    items={[
                      { icon: Pencil, label: 'Edit', onClick: () => setEditing(r) },
                      { icon: Printer, label: 'Print or save as PDF', onClick: () => setPrinting(r) },
                      { icon: Copy, label: 'Duplicate', onClick: () => duplicate(r) },
                      r.status === 'draft' && { icon: Send, label: 'Mark as sent', onClick: () => setState(r, 'sent') },
                      r.status !== 'paid' && r.status !== 'cancelled' && { icon: CheckCircle2, label: 'Mark as paid', onClick: () => setState(r, 'paid') },
                      r.status === 'paid' && { icon: X, label: 'Mark as not paid', onClick: () => setState(r, 'sent') },
                      r.status !== 'cancelled' && r.status !== 'paid' && { icon: Ban, label: 'Cancel invoice', onClick: () => setState(r, 'cancelled') },
                      { icon: Trash2, label: 'Delete', tone: 'bad', onClick: () => remove(r) },
                    ]}
                  />
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ editor */

function InvoiceEditor({ supabase, initial, onClose }) {
  const [f, setF] = useState(() => ({ ...initial, items: initial.items.map((i) => ({ ...i })), payment: (initial.payment || []).map((p) => ({ ...p })) }))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [contacts, setContacts] = useState([])
  const [printing, setPrinting] = useState(false)
  const t = totals(f)

  useEffect(() => {
    supabase.from('profiles').select('full_name, email, phone, company').not('email', 'is', null).order('created_at', { ascending: false }).limit(500)
      .then(({ data }) => setContacts(data || []))
  }, [supabase])

  const on = (e) => setF((s) => ({ ...s, [e.target.name]: e.target.value }))
  const onEmail = (e) => {
    const email = e.target.value
    const c = contacts.find((x) => x.email?.toLowerCase() === email.trim().toLowerCase())
    setF((s) => ({
      ...s,
      client_email: email,
      ...(c && {
        client_name: s.client_name || c.full_name || '',
        client_phone: s.client_phone || c.phone || '',
        client_company: s.client_company || c.company || '',
      }),
    }))
  }
  const setList = (key, i, patch) => setF((s) => ({ ...s, [key]: s[key].map((x, j) => (j === i ? { ...x, ...patch } : x)) }))
  const dropFrom = (key, i) => setF((s) => ({ ...s, [key]: s[key].filter((_, j) => j !== i) }))

  const row = () => {
    const clean = (v) => (typeof v === 'string' ? v.trim() || null : v)
    return {
      status: f.status,
      client_name: f.client_name.trim(),
      client_title: clean(f.client_title), client_company: clean(f.client_company), client_email: clean(f.client_email),
      client_phone: clean(f.client_phone), client_address: clean(f.client_address),
      issue_date: f.issue_date, due_date: f.due_date || null, reference: clean(f.reference),
      currency: f.currency,
      items: f.items.map((i) => ({ description: i.description.trim(), price: Number(i.price) || 0, qty: Number(i.qty) || 0 })),
      tax_rate: Number(f.tax_rate) || 0,
      discount: t.discount,
      total: t.total,
      payment: f.payment.map((p) => ({ label: p.label.trim(), value: p.value.trim() })).filter((p) => p.label || p.value),
      terms: clean(f.terms), signed_by: clean(f.signed_by),
    }
  }

  const save = async (e) => {
    e?.preventDefault()
    setError('')
    if (f.items.some((i) => !i.description.trim())) return setError('Please write a description for each line, or remove empty lines.')
    if (f.due_date && f.due_date < f.issue_date) return setError('The due date cannot be before the invoice date.')
    setBusy(true)
    const data = row()
    const query = f.id ? supabase.from('invoices').update(data).eq('id', f.id) : supabase.from('invoices').insert(data)
    const { data: back, error: e2 } = await query.select('*').single()
    setBusy(false)
    if (e2) return setError(friendlyError(e2))
    localStorage.setItem(DEFAULTS_KEY, JSON.stringify({ payment: data.payment, terms: data.terms, signed_by: data.signed_by, currency: data.currency, tax_rate: data.tax_rate }))
    return back
  }
  const saveAndClose = async (e) => {
    if (await save(e)) onClose(true)
  }
  const saveAndPrint = async () => {
    const back = await save()
    if (back) {
      setF((s) => ({ ...s, id: back.id, invoice_no: back.invoice_no }))
      setPrinting(true)
    }
  }
  const stopPrinting = useCallback(() => setPrinting(false), [])

  return (
    <div className="inv-layout">
      {printing && <PrintInvoice inv={f} onDone={stopPrinting} />}
      <form className="pt-card form-card inv-form" onSubmit={saveAndClose}>
        <div className="mk-section-head">
          <h2>{f.id ? `Invoice #${invoiceNo(f.invoice_no)}` : 'New invoice'}</h2>
        </div>

        <fieldset>
          <legend>Client</legend>
          <label className="pt-label">Email
            <input name="client_email" type="email" value={f.client_email} onChange={onEmail} list="inv-contacts" maxLength={200} placeholder="Pick a contact or type an email" />
            <datalist id="inv-contacts">{contacts.map((c) => <option key={c.email} value={c.email}>{c.full_name || ''}</option>)}</datalist>
          </label>
          <label className="pt-label">Name*<input name="client_name" value={f.client_name} onChange={on} required minLength={2} maxLength={120} /></label>
          <div className="pt-two">
            <label className="pt-label">Job title<input name="client_title" value={f.client_title} onChange={on} maxLength={120} placeholder="Director" /></label>
            <label className="pt-label">Company<input name="client_company" value={f.client_company} onChange={on} maxLength={120} /></label>
          </div>
          <div className="pt-two">
            <label className="pt-label">Phone<input name="client_phone" value={f.client_phone} onChange={on} maxLength={40} /></label>
            <label className="pt-label">Address<input name="client_address" value={f.client_address} onChange={on} maxLength={300} /></label>
          </div>
        </fieldset>

        <fieldset>
          <legend>Invoice details</legend>
          <div className="pt-two">
            <label className="pt-label">Invoice date*<input type="date" name="issue_date" value={f.issue_date} onChange={on} required /></label>
            <label className="pt-label">Due date<input type="date" name="due_date" value={f.due_date || ''} min={f.issue_date} onChange={on} /></label>
          </div>
          <div className="pt-two">
            <label className="pt-label">Reference (optional)<input name="reference" value={f.reference} onChange={on} maxLength={60} placeholder="Order or project no." /></label>
            <label className="pt-label">Currency
              <select name="currency" value={f.currency} onChange={on}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select>
            </label>
          </div>
          <label className="pt-label">Status
            <select name="status" value={f.status} onChange={on}>{Object.entries(STATUS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </label>
        </fieldset>

        <fieldset>
          <legend>Services</legend>
          <div className="inv-lines">
            <div className="inv-line inv-line-head"><span>Description</span><span>Unit price</span><span>Qty</span><span /></div>
            {f.items.map((it, i) => (
              <div className="inv-line" key={i}>
                <input value={it.description} onChange={(e) => setList('items', i, { description: e.target.value })} maxLength={200} placeholder="Web site design" aria-label={`Line ${i + 1} description`} />
                <input type="number" min="0" step="0.01" value={it.price} onChange={(e) => setList('items', i, { price: e.target.value })} aria-label={`Line ${i + 1} unit price`} />
                <input type="number" min="0" step="1" value={it.qty} onChange={(e) => setList('items', i, { qty: e.target.value })} aria-label={`Line ${i + 1} quantity`} />
                <button type="button" className="inv-x" onClick={() => dropFrom('items', i)} disabled={f.items.length === 1} aria-label={`Remove line ${i + 1}`}><X size={14} /></button>
              </div>
            ))}
          </div>
          {f.items.length < 50 && <button type="button" className="pt-link" onClick={() => setF((s) => ({ ...s, items: [...s.items, blankItem()] }))}>+ Add a line</button>}
          <div className="pt-two" style={{ marginTop: 10 }}>
            <label className="pt-label">Tax %<input type="number" name="tax_rate" min="0" max="100" step="0.01" value={f.tax_rate} onChange={on} /></label>
            <label className="pt-label">Discount ({f.currency})<input type="number" name="discount" min="0" step="0.01" value={f.discount} onChange={on} /></label>
          </div>
          <div className="inv-sumline"><span>Sub total</span><span>{money(t.sub, f.currency)}</span></div>
          {t.discount > 0 && <div className="inv-sumline"><span>Discount</span><span>− {money(t.discount, f.currency)}</span></div>}
          <div className="inv-sumline"><span>Tax</span><span>{money(t.tax, f.currency)}</span></div>
          <div className="inv-sumline big"><span>Grand total</span><span>{money(t.total, f.currency)}</span></div>
        </fieldset>

        <fieldset>
          <legend>Payment method</legend>
          <p className="pt-small pt-muted" style={{ marginTop: 0 }}>How the client can pay you, e.g. Bank Transfer → account name and IBAN. Shown in the grey box. Remembered for your next invoice.</p>
          <div className="inv-lines">
            {f.payment.map((p, i) => (
              <div className="inv-line pay" key={i}>
                <input value={p.label} onChange={(e) => setList('payment', i, { label: e.target.value })} maxLength={40} placeholder="PayPal" aria-label={`Payment ${i + 1} name`} />
                <input value={p.value} onChange={(e) => setList('payment', i, { value: e.target.value })} maxLength={120} placeholder="Account or details" aria-label={`Payment ${i + 1} details`} />
                <button type="button" className="inv-x" onClick={() => dropFrom('payment', i)} aria-label={`Remove payment ${i + 1}`}><X size={14} /></button>
              </div>
            ))}
          </div>
          {f.payment.length < 4 && <button type="button" className="pt-link" onClick={() => setF((s) => ({ ...s, payment: [...s.payment, { label: '', value: '' }] }))}>+ Add a payment method</button>}
        </fieldset>

        <fieldset>
          <legend>Terms and signature</legend>
          <label className="pt-label">Terms &amp; conditions<textarea name="terms" value={f.terms || ''} onChange={on} rows={3} maxLength={2000} /></label>
          <label className="pt-label">Signed by (written as a signature)<input name="signed_by" value={f.signed_by || ''} onChange={on} maxLength={80} /></label>
        </fieldset>

        <div className="ds-btns">
          <button className="btn btn-sm" disabled={busy}>{busy ? 'Saving…' : 'Save invoice'}</button>
          <button type="button" className="btn btn-sm btn-ghost" disabled={busy} onClick={saveAndPrint}><Printer size={14} /> Save and print / PDF</button>
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => onClose(false)}>Cancel</button>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
      </form>

      <div className="inv-preview">
        <FitSheet inv={f} />
      </div>
    </div>
  )
}
