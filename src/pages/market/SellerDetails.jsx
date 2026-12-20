import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { friendlyError } from '../../lib/useAuth'
import { IconBtn } from '../portal/dash/DashShell'

// Each list is a jsonb column on seller_profiles; `need` is the field an entry cannot go without.
const LISTS = [
  { key: 'languages', title: 'Languages', one: 'language', need: 'name', fields: [
    ['name', 'Language*', 'English', 60],
    ['level', 'Level', ['Basic', 'Conversational', 'Fluent', 'Native or bilingual']],
  ] },
  { key: 'education', title: 'Education', one: 'education', need: 'school', fields: [
    ['school', 'School or university*', '', 120], ['degree', 'Degree / subject', 'BSc Computer Science', 160], ['years', 'Years', '2018 - 2022', 40],
  ] },
  { key: 'certifications', title: 'Certifications', one: 'certification', need: 'name', fields: [
    ['name', 'Certificate*', 'Certified WordPress Developer', 120], ['provider', 'Provider', '', 120], ['date', 'Issued', 'February 2025', 40], ['link', 'Certificate link', 'https://…', 300],
  ] },
  { key: 'employment', title: 'Employment history', one: 'job', need: 'title', fields: [
    ['title', 'Job title*', 'Web developer', 120], ['company', 'Company', '', 120], ['dates', 'Dates', 'October 2019 - present', 60], ['text', 'What you did', null, 1500],
  ] },
  { key: 'experience', title: 'Other experience', one: 'experience', need: 'title', fields: [
    ['title', 'Title*', 'Shopify design', 120], ['text', 'Details', null, 1500],
  ] },
]
const HOURS = ['More than 30 hours a week', 'Less than 30 hours a week', 'As needed - open to offers']
const REPLIES = ['Within an hour', 'Within a few hours', 'Within a day', 'Within 2-3 days']

const browserZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || ''
  } catch {
    return ''
  }
}
const zones = () => {
  try {
    return Intl.supportedValuesOf('timeZone')
  } catch {
    return []
  }
}

/** Account > Seller profile: working details and background shown on the public profile. */
export default function SellerDetails({ supabase, seller, onSaved }) {
  return (
    <>
      <AboutWork supabase={supabase} seller={seller} onSaved={onSaved} />
      {LISTS.map((l) => <ListEditor key={l.key} list={l} supabase={supabase} seller={seller} onSaved={onSaved} />)}
    </>
  )
}

function useSave(supabase, seller, onSaved) {
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')
  const save = async (patch) => {
    setBusy(true)
    setMsg('')
    setError('')
    const { error: e } = await supabase.from('seller_profiles').update(patch).eq('id', seller.id)
    setBusy(false)
    if (e) return setError(/check constraint/i.test(e.message) ? 'This is too long. Please shorten it (20 entries at most).' : friendlyError(e))
    setMsg('Saved.')
    onSaved()
  }
  return { save, busy, msg, error, touch: () => setMsg('') }
}

function SaveRow({ s, children }) {
  return (
    <>
      <div className="mk-row-btns">
        <button className="btn btn-sm" disabled={s.busy}>{s.busy ? 'Saving…' : 'Save'}</button>
        {children}
        {s.msg && <span className="pt-ok" role="status">{s.msg}</span>}
      </div>
      {s.error && <p className="form-error" role="alert">{s.error}</p>}
    </>
  )
}

function AboutWork({ supabase, seller, onSaved }) {
  const s = useSave(supabase, seller, onSaved)
  const [f, setF] = useState({
    hours_per_week: seller.hours_per_week || '',
    response_time: seller.response_time || '',
    timezone: seller.timezone || browserZone(),
    video_url: seller.video_url || '',
  })
  const [allZones] = useState(zones)
  const on = (e) => {
    s.touch()
    setF((v) => ({ ...v, [e.target.name]: e.target.value }))
  }
  const submit = (e) => {
    e.preventDefault()
    s.save(Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.trim() || null])))
  }
  return (
    <div className="pt-card form-card" id="about-work">
      <h2>Working details</h2>
      <form onSubmit={submit}>
        <div className="pt-three">
          <label className="pt-label">Hours per week<select name="hours_per_week" value={f.hours_per_week} onChange={on}><option value="">Not set</option>{HOURS.map((h) => <option key={h}>{h}</option>)}</select></label>
          <label className="pt-label">Usually replies<select name="response_time" value={f.response_time} onChange={on}><option value="">Not set</option>{REPLIES.map((h) => <option key={h}>{h}</option>)}</select></label>
          <label className="pt-label">
            Time zone (shows your local time)
            <select name="timezone" value={f.timezone} onChange={on}>
              <option value="">Not set</option>
              {f.timezone && !allZones.includes(f.timezone) && <option>{f.timezone}</option>}
              {allZones.map((z) => <option key={z} value={z}>{z.replaceAll('_', ' ')}</option>)}
            </select>
          </label>
        </div>
        <label className="pt-label">Intro video (YouTube link)<input name="video_url" value={f.video_url} onChange={on} maxLength={300} placeholder="https://www.youtube.com/watch?v=…" /></label>
        <SaveRow s={s} />
      </form>
    </div>
  )
}

function ListEditor({ list, supabase, seller, onSaved }) {
  const s = useSave(supabase, seller, onSaved)
  const [rows, setRows] = useState(() => (Array.isArray(seller[list.key]) ? seller[list.key] : []))
  const set = (i, k, v) => {
    s.touch()
    setRows((r) => r.map((x, n) => (n === i ? { ...x, [k]: v } : x)))
  }
  const submit = (e) => {
    e.preventDefault()
    const clean = rows
      .map((r) => Object.fromEntries(list.fields.map(([k]) => [k, String(r[k] || '').trim()]).filter(([, v]) => v)))
      .filter((r) => r[list.need])
    setRows(clean)
    s.save({ [list.key]: clean })
  }
  return (
    <div className="pt-card form-card" id={list.key}>
      <h2>{list.title}</h2>
      <form onSubmit={submit}>
        {rows.map((r, i) => (
          <div key={i} className="sd-entry">
            <div>
              {list.fields.map(([k, label, hint, max]) => (
                <label key={k} className={`pt-label${hint === null ? ' wide' : ''}`}>
                  {label}
                  {Array.isArray(hint) ? (
                    <select value={r[k] || ''} onChange={(e) => set(i, k, e.target.value)}><option value="">-</option>{hint.map((o) => <option key={o}>{o}</option>)}</select>
                  ) : hint === null ? (
                    <textarea rows={3} value={r[k] || ''} onChange={(e) => set(i, k, e.target.value)} maxLength={max} />
                  ) : (
                    <input value={r[k] || ''} onChange={(e) => set(i, k, e.target.value)} placeholder={hint} maxLength={max} required={k === list.need} />
                  )}
                </label>
              ))}
            </div>
            <IconBtn icon={Trash2} tone="bad" label={`Remove this ${list.one}`} onClick={() => { s.touch(); setRows((x) => x.filter((_, n) => n !== i)) }} />
          </div>
        ))}
        <SaveRow s={s}>
          {rows.length < 20 && <button type="button" className="btn btn-sm btn-ghost" onClick={() => { s.touch(); setRows((x) => [...x, {}]) }}><Plus size={14} /> Add {list.one}</button>}
        </SaveRow>
      </form>
    </div>
  )
}
