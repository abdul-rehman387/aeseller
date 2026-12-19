import { useState } from 'react'
import { Check, ChevronLeft, ChevronRight, RotateCcw, Trash2 } from 'lucide-react'
import { friendlyError } from '../../../lib/useAuth'
import { Loading } from '../ui'
import { COLORS, dayKey, fetchAll, useLoad } from './data'
import { IconBtn } from './DashShell'

async function loadCalendar(supabase) {
  const [tasks, orders, leads] = await Promise.all([
    fetchAll(() => supabase.from('admin_tasks').select('*').order('due_date').order('id')),
    fetchAll(() => supabase.from('orders').select('id, order_no, name, email, created_at').order('created_at').order('id')),
    fetchAll(() => supabase.from('leads').select('id, name, service, form, created_at').order('created_at').order('id')),
  ])
  const days = {}
  const add = (key, kind, row) => ((days[key] ||= { tasks: [], orders: [], messages: [] })[kind].push(row))
  tasks.forEach((t) => add(t.due_date, 'tasks', t))
  orders.forEach((o) => add(dayKey(o.created_at), 'orders', o))
  leads.filter((l) => l.form !== 'order').forEach((l) => add(dayKey(l.created_at), 'messages', l))
  return days
}
const KINDS = [['tasks', 'Tasks', COLORS.orange], ['orders', 'Orders', COLORS.blue], ['messages', 'Messages', COLORS.green]]
const NONE = { tasks: [], orders: [], messages: [] }
const thisMonth = () => {
  const d = new Date()
  return new Date(d.getFullYear(), d.getMonth(), 1)
}

/** Admin > Calendar: tasks and reminders, with the orders and messages of each day. */
export default function AdminCalendar({ supabase, go }) {
  const { data, error, reload } = useLoad(supabase, loadCalendar)
  const [month, setMonth] = useState(thisMonth)
  const [day, setDay] = useState(() => dayKey(new Date()))
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  if (!data) return error ? <p className="form-error">{error}</p> : <Loading />

  const run = async (query) => {
    setBusy(true)
    const { error: e } = await query
    setBusy(false)
    setProblem(e ? friendlyError(e) : '')
    if (!e) await reload()
    return !e
  }
  const addTask = async (e) => {
    e.preventDefault()
    const form = e.currentTarget
    const f = new FormData(form)
    const title = f.get('title').trim()
    if (!title) return
    if (await run(supabase.from('admin_tasks').insert({ title, due_date: day, due_time: f.get('time') || null, notes: f.get('notes').trim() || null }))) form.reset()
  }

  const start = new Date(month.getFullYear(), month.getMonth(), 1 - ((month.getDay() + 6) % 7))
  const cells = Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i))
  const today = dayKey(new Date())
  const sel = data[day] || NONE
  const step = (n) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + n, 1))

  return (
    <div className="ds-cal-wrap">
      <div className="pt-card">
        <div className="ds-card-head">
          <h2>{month.toLocaleDateString('en', { month: 'long', year: 'numeric' })}</h2>
          <div className="ds-actions">
            <IconBtn icon={ChevronLeft} label="Previous month" onClick={() => step(-1)} />
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => { setMonth(thisMonth()); setDay(today) }}>Today</button>
            <IconBtn icon={ChevronRight} label="Next month" onClick={() => step(1)} />
          </div>
        </div>
        <div className="ds-cal">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <span key={d} className="ds-cal-h">{d}</span>)}
          {cells.map((d) => {
            const k = dayKey(d)
            const x = data[k] || NONE
            const open = { ...x, tasks: x.tasks.filter((t) => !t.done) }
            const label = KINDS.filter(([id]) => open[id].length).map(([id, name]) => `${open[id].length} ${name.toLowerCase()}`).join(', ')
            return (
              <button key={k} type="button" className={`${d.getMonth() !== month.getMonth() ? 'out ' : ''}${k === day ? 'on ' : ''}${k === today ? 'today' : ''}`} aria-pressed={k === day} aria-label={`${d.toLocaleDateString('en', { day: 'numeric', month: 'long' })}${label ? `: ${label}` : ''}`} onClick={() => setDay(k)}>
                <b>{d.getDate()}</b>
                <span>{KINDS.map(([id, , color]) => open[id].length > 0 && <em key={id}><i style={{ background: color }} />{open[id].length}</em>)}</span>
              </button>
            )
          })}
        </div>
        <div className="ds-legend">{KINDS.map(([id, name, color]) => <span key={id}><i style={{ background: color }} />{id === 'tasks' ? 'Open tasks' : name}</span>)}</div>
      </div>

      <div className="pt-card">
        <h2>{new Date(`${day}T00:00:00`).toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
        {(problem || error) && <p className="form-error">{problem || error}</p>}
        {sel.tasks.length > 0 && (
          <ul className="ds-tasks">
            {sel.tasks.map((t) => (
              <li key={t.id} className={t.done ? 'done' : ''}>
                <IconBtn icon={t.done ? RotateCcw : Check} tone={t.done ? '' : 'good'} label={t.done ? `Reopen "${t.title}"` : `Mark "${t.title}" done`} disabled={busy} onClick={() => run(supabase.from('admin_tasks').update({ done: !t.done }).eq('id', t.id))} />
                <div><strong>{t.title}</strong>{(t.due_time || t.notes) && <span>{[t.due_time?.slice(0, 5), t.notes].filter(Boolean).join(' · ')}</span>}</div>
                <IconBtn icon={Trash2} tone="bad" label={`Delete "${t.title}"`} disabled={busy} onClick={() => window.confirm(`Delete the task "${t.title}"?`) && run(supabase.from('admin_tasks').delete().eq('id', t.id))} />
              </li>
            ))}
          </ul>
        )}
        {sel.orders.map((o) => <button key={o.id} type="button" className="ds-day-link" onClick={() => go('orders', { status: 'all', q: String(o.order_no) })}><i style={{ background: COLORS.blue }} />Order #{o.order_no} · {o.name || o.email}</button>)}
        {sel.messages.map((l) => <button key={l.id} type="button" className="ds-day-link" onClick={() => go('messages', { id: String(l.id) })}><i style={{ background: COLORS.green }} />{l.name} · {l.service || 'General enquiry'}</button>)}
        {!sel.tasks.length && !sel.orders.length && !sel.messages.length && <p className="pt-muted">Nothing on this day.</p>}
        <form className="ds-task-form" onSubmit={addTask}>
          <h3 className="pt-h3">Add a task</h3>
          <label className="pt-label">Task<input name="title" required maxLength={160} /></label>
          <label className="pt-label">Time (optional)<input name="time" type="time" /></label>
          <label className="pt-label">Notes (optional)<textarea name="notes" rows={2} maxLength={2000} /></label>
          <button className="btn btn-sm" disabled={busy}>{busy ? 'Saving…' : 'Add task'}</button>
        </form>
      </div>
    </div>
  )
}
