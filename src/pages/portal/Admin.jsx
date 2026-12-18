import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import useAuth, { friendlyError } from '../../lib/useAuth'
import { Loading, NeedLogin, PortalShell, StatusBadge, Thread } from './ui'
import { STATUS_LABELS, fmtDate } from './format'
import AdminMarketplace from '../market/AdminMarketplace'
import AdminProducts from '../market/AdminProducts'
import AdminOrders from '../market/AdminOrders'

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'messages', label: 'Messages' },
  { id: 'products', label: 'Products' },
  { id: 'orders', label: 'Orders' },
  { id: 'marketplace', label: 'Sellers' },
  { id: 'clients', label: 'Clients & admins' },
]
const FORM_LABELS = {
  contact: 'Contact page',
  home: 'Home page',
  quote: 'Get a Quote',
  consult: 'Consultation',
  portal: 'Client portal',
  order: 'Marketplace order',
  unknown: 'Other',
}

/** /admin: AE Seller admin panel. Everything here is also enforced by RLS in the database. */
export default function Admin() {
  const auth = useAuth()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const { loading, user, isAdmin, supabase } = auth
  const tab = TABS.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'overview'

  const go = (next, extra = {}) => setParams({ tab: next, ...extra })

  const logout = async () => {
    await auth.signOut()
    navigate('/login', { replace: true })
  }

  return (
    <PortalShell
      wide
      eyebrow="AE Seller"
      title="Admin Panel"
      actions={
        user && (
          <>
            <Link className="btn btn-sm btn-ghost" to="/account">My account</Link>
            <button className="btn btn-sm btn-ghost" onClick={logout}>Sign out</button>
          </>
        )
      }
    >
      {loading ? (
        <Loading />
      ) : !user ? (
        <NeedLogin next="/admin" />
      ) : !isAdmin ? (
        <div className="pt-card pt-center">
          <h2>No admin access</h2>
          <p className="pt-muted">You're signed in as {user.email}, which is not an admin account.</p>
          <Link className="btn" to="/account">Go to my account</Link>
        </div>
      ) : (
        <>
          <nav className="pt-tabs pt-tabs-bar" aria-label="Admin sections">
            {TABS.map((t) => (
              <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => go(t.id)} aria-current={tab === t.id ? 'page' : undefined}>
                {t.label}
              </button>
            ))}
          </nav>
          {tab === 'overview' && <Overview supabase={supabase} go={go} />}
          {tab === 'messages' && <Messages supabase={supabase} me={user} params={params} go={go} />}
          {tab === 'products' && <AdminProducts supabase={supabase} user={user} />}
          {tab === 'orders' && <AdminOrders supabase={supabase} go={go} />}
          {tab === 'marketplace' && <AdminMarketplace supabase={supabase} />}
          {tab === 'clients' && <Clients supabase={supabase} me={user} go={go} />}
        </>
      )}
    </PortalShell>
  )
}

/* ---------------------------------------------------------------- Overview */

function Overview({ supabase, go }) {
  const [stats, setStats] = useState(null)
  const [recent, setRecent] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    const count = (q) => q.then((r) => (r.error ? Promise.reject(r.error) : r.count))
    const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString()
    Promise.all([
      count(supabase.from('leads').select('id', { count: 'exact', head: true }).eq('status', 'new')),
      count(supabase.from('leads').select('id', { count: 'exact', head: true }).gte('created_at', weekAgo)),
      count(supabase.from('leads').select('id', { count: 'exact', head: true })),
      count(supabase.from('profiles').select('id', { count: 'exact', head: true })),
      count(supabase.from('leads').select('id', { count: 'exact', head: true }).eq('email_status', 'failed')),
      count(supabase.from('seller_profiles').select('id', { count: 'exact', head: true }).eq('status', 'pending')),
      count(supabase.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'pending')),
      supabase.from('leads').select('id, created_at, name, service, status').order('created_at', { ascending: false }).limit(6),
    ])
      .then(([fresh, week, total, users, failed, pendingSellers, pendingOrders, r]) => {
        setStats({ fresh, week, total, users, failed, pendingSellers, pendingOrders })
        setRecent(r.data || [])
      })
      .catch((e) => setError(friendlyError(e)))
  }, [supabase])

  if (error) return <p className="form-error">{error}</p>
  if (!stats) return <Loading />

  return (
    <>
      <div className="pt-stats">
        <button className="pt-stat pt-stat-hot" onClick={() => go('messages', { status: 'new' })}><b>{stats.fresh}</b><span>New messages</span></button>
        <button className="pt-stat" onClick={() => go('messages')}><b>{stats.week}</b><span>Last 7 days</span></button>
        <button className="pt-stat" onClick={() => go('messages')}><b>{stats.total}</b><span>All messages</span></button>
        <button className="pt-stat" onClick={() => go('clients')}><b>{stats.users}</b><span>Accounts</span></button>
      </div>
      {stats.pendingOrders > 0 && (
        <p className="pt-warn">
          {stats.pendingOrders} marketplace order{stats.pendingOrders === 1 ? '' : 's'} awaiting payment confirmation.{' '}
          <button className="pt-link" onClick={() => go('orders')}>View orders</button>
        </p>
      )}
      {stats.pendingSellers > 0 && (
        <p className="pt-warn">
          {stats.pendingSellers} seller{stats.pendingSellers === 1 ? '' : 's'} waiting for approval.{' '}
          <button className="pt-link" onClick={() => go('marketplace')}>Review now</button>
        </p>
      )}
      {stats.failed > 0 && (
        <p className="pt-warn">
          {stats.failed} message{stats.failed === 1 ? '' : 's'} could not be emailed to contact@aeseller.com (check the SMTP
          settings). They are all saved here.
        </p>
      )}
      <div className="pt-card">
        <h2>Latest messages</h2>
        {recent.length === 0 ? (
          <p className="pt-muted">No messages yet.</p>
        ) : (
          <ul className="pt-list">
            {recent.map((l) => (
              <li key={l.id}>
                <button className="pt-row" onClick={() => go('messages', { id: String(l.id) })}>
                  <span className="pt-row-main">
                    <strong>{l.name}</strong>
                    <span className="pt-muted pt-small">{l.service || 'General enquiry'} · {fmtDate(l.created_at)}</span>
                  </span>
                  <StatusBadge status={l.status} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}

/* ---------------------------------------------------------------- Messages */

const LIST_COLUMNS = 'id, created_at, name, email, service, status, form, user_id'

function Messages({ supabase, me, params, go }) {
  const status = params.get('status') || ''
  const userFilter = params.get('user') || ''
  const selectedId = Number(params.get('id')) || null
  const [q, setQ] = useState('')
  const [search, setSearch] = useState('')
  const [leads, setLeads] = useState(null)
  const [error, setError] = useState('')

  const setFilter = (patch) => {
    const next = { status, user: userFilter, ...patch }
    go('messages', Object.fromEntries(Object.entries(next).filter(([, v]) => v)))
  }

  const load = useCallback(async () => {
    let query = supabase.from('leads').select(LIST_COLUMNS).order('created_at', { ascending: false }).limit(300)
    if (status) query = query.eq('status', status)
    if (userFilter) query = query.eq('user_id', userFilter)
    const term = search.replace(/[,()%*\\]/g, ' ').trim()
    if (term) query = query.or(`name.ilike.%${term}%,email.ilike.%${term}%,service.ilike.%${term}%,message.ilike.%${term}%,phone.ilike.%${term}%`)
    const { data, error: e } = await query
    if (e) setError(friendlyError(e))
    else setError('')
    setLeads(data || [])
  }, [supabase, status, userFilter, search])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load() only sets state after awaiting the network
    load()
  }, [load])

  const open = (id) => {
    const next = { status, user: userFilter, id: id ? String(id) : '' }
    go('messages', Object.fromEntries(Object.entries(next).filter(([, v]) => v)))
  }

  return (
    <div className="pt-inbox">
      <div className="pt-card pt-inbox-list">
        <form
          className="pt-toolbar"
          onSubmit={(e) => {
            e.preventDefault()
            setSearch(q)
          }}
        >
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, text…" aria-label="Search messages" />
          <select value={status} onChange={(e) => setFilter({ status: e.target.value })} aria-label="Filter by status">
            <option value="">All statuses</option>
            {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <button type="button" className="btn btn-sm btn-ghost" onClick={load} title="Refresh">↻</button>
        </form>
        {userFilter && (
          <p className="pt-small">
            Showing one client's messages. <button className="pt-link" onClick={() => setFilter({ user: '' })}>Show all</button>
          </p>
        )}
        {error && <p className="form-error">{error}</p>}
        {leads === null ? (
          <Loading />
        ) : leads.length === 0 ? (
          <p className="pt-muted">No messages found.</p>
        ) : (
          <ul className="pt-list">
            {leads.map((l) => (
              <li key={l.id} className={`${selectedId === l.id ? 'open' : ''}${l.status === 'new' ? ' unread' : ''}`}>
                <button className="pt-row" onClick={() => open(l.id)}>
                  <span className="pt-row-main">
                    <strong>{l.name}</strong>
                    <span className="pt-muted pt-small">{l.service || 'General enquiry'} · {fmtDate(l.created_at)}</span>
                  </span>
                  <StatusBadge status={l.status} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="pt-inbox-detail">
        {selectedId ? (
          <LeadDetail key={selectedId} supabase={supabase} me={me} id={selectedId} onChanged={load} onClose={() => open(null)} />
        ) : (
          <div className="pt-card pt-center pt-muted">Select a message to read it.</div>
        )}
      </div>
    </div>
  )
}

function LeadDetail({ supabase, me, id, onChanged, onClose }) {
  const [lead, setLead] = useState(null)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [saved, setSaved] = useState('')

  const load = useCallback(async () => {
    const { data, error: e } = await supabase.from('leads').select('*').eq('id', id).maybeSingle()
    if (e) return setError(friendlyError(e))
    if (!data) return setError('This message no longer exists.')
    setLead(data)
    setNote(data.admin_note || '')
    return data
  }, [supabase, id])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load() only sets state after awaiting the network
    load().then((data) => {
      // Opening a new message marks it as read.
      if (data?.status === 'new') {
        supabase.from('leads').update({ status: 'read' }).eq('id', id).then(() => {
          setLead((l) => (l ? { ...l, status: 'read' } : l))
          onChanged()
        })
      }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const update = async (patch, label) => {
    setError('')
    setSaved('')
    const { error: e } = await supabase.from('leads').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', id)
    if (e) return setError(friendlyError(e))
    setLead((l) => ({ ...l, ...patch }))
    setSaved(label)
    onChanged()
  }

  const remove = async () => {
    if (!window.confirm('Delete this message and its replies permanently?')) return
    const { error: e } = await supabase.from('leads').delete().eq('id', id)
    if (e) return setError(friendlyError(e))
    onChanged()
    onClose()
  }

  if (error && !lead) return <div className="pt-card"><p className="form-error">{error}</p></div>
  if (!lead) return <div className="pt-card"><Loading /></div>

  const subject = encodeURIComponent(`Re: your enquiry${lead.service ? ` about ${lead.service}` : ''} - AE Seller`)
  const quoted = encodeURIComponent(`\n\n---\nOn ${fmtDate(lead.created_at)} you wrote:\n${lead.message || ''}`)
  const waNumber = (lead.phone || '').replace(/[^\d]/g, '')

  return (
    <div className="pt-card">
      <div className="pt-detail-head">
        <div>
          <h2>{lead.name}</h2>
          <p className="pt-muted pt-small">
            #{lead.id} · {fmtDate(lead.created_at)} · {FORM_LABELS[lead.form] || lead.form}
            {lead.user_id ? ' · registered client' : ' · website visitor'}
          </p>
        </div>
        <button className="pt-link" onClick={onClose} aria-label="Close">✕</button>
      </div>

      <dl className="pt-fields">
        <dt>Email</dt><dd><a href={`mailto:${lead.email}`}>{lead.email}</a></dd>
        <dt>Phone</dt>
        <dd>
          {lead.phone ? (
            <>
              <a href={`tel:${lead.phone}`}>{lead.phone}</a>
              {waNumber.length >= 8 && <> · <a href={`https://wa.me/${waNumber}`} target="_blank" rel="noopener noreferrer">WhatsApp</a></>}
            </>
          ) : '-'}
        </dd>
        <dt>Service</dt><dd>{lead.service || 'General enquiry'}</dd>
        <dt>Page</dt><dd>{lead.page || '-'}</dd>
        <dt>Email alert</dt>
        <dd>
          {lead.email_status === 'sent' ? 'Sent to contact@aeseller.com' : lead.email_status === 'failed' ? `Failed: ${lead.email_error || 'unknown error'}` : lead.email_status === 'skipped' ? 'Not sent (SMTP not set up)' : lead.email_status}
        </dd>
      </dl>

      <div className="pt-msg pt-msg-client">
        <div className="pt-msg-meta">Original message</div>
        <div className="pt-msg-body">{lead.message || '(no message)'}</div>
      </div>

      <div className="pt-detail-actions">
        <a className="btn btn-sm" href={`mailto:${lead.email}?subject=${subject}&body=${quoted}`}>Reply by email</a>
        <label className="pt-inline">
          Status
          <select value={lead.status} onChange={(e) => update({ status: e.target.value }, 'Status updated.')}>
            {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <button className="btn btn-sm btn-ghost pt-danger" onClick={remove}>Delete</button>
      </div>

      <h3 className="pt-h3">Conversation in client portal</h3>
      <Thread supabase={supabase} lead={lead} userId={me.id} asAdmin onChange={load} />

      <h3 className="pt-h3">Internal note (only admins see this)</h3>
      <textarea className="pt-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={5000} aria-label="Internal note" />
      <button className="btn btn-sm btn-ghost" onClick={() => update({ admin_note: note.trim() || null }, 'Note saved.')}>Save note</button>
      {saved && <span className="pt-ok"> {saved}</span>}
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  )
}

/* ---------------------------------------------------------------- Clients */

function Clients({ supabase, me, go }) {
  const [rows, setRows] = useState(null)
  const [counts, setCounts] = useState({})
  const [q, setQ] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const [p, l] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('leads').select('user_id').not('user_id', 'is', null),
    ])
    if (p.error) setError(friendlyError(p.error))
    setRows(p.data || [])
    const c = {}
    for (const r of l.data || []) c[r.user_id] = (c[r.user_id] || 0) + 1
    setCounts(c)
  }, [supabase])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load() only sets state after awaiting the network
    load()
  }, [load])

  const setRole = async (row, role) => {
    const verb = role === 'admin' ? 'Make' : 'Remove admin rights from'
    if (!window.confirm(`${verb} ${row.full_name || row.email}${role === 'admin' ? ' an admin' : ''}?`)) return
    const { error: e } = await supabase.from('profiles').update({ role }).eq('id', row.id)
    if (e) return setError(friendlyError(e))
    load()
  }

  const term = q.trim().toLowerCase()
  const shown = (rows || []).filter(
    (r) => !term || [r.full_name, r.email, r.username, r.phone, r.company].some((v) => v?.toLowerCase().includes(term)),
  )

  return (
    <div className="pt-card">
      <div className="pt-toolbar">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search accounts…" aria-label="Search accounts" />
        <button className="btn btn-sm btn-ghost" onClick={load} title="Refresh">↻</button>
      </div>
      <p className="pt-small pt-muted">
        Clients create their own accounts at /signup. To add a login yourself or delete one, use Supabase &gt; Authentication &gt; Users.
      </p>
      {error && <p className="form-error">{error}</p>}
      {rows === null ? (
        <Loading />
      ) : (
        <div className="pt-table-wrap">
          <table className="pt-table">
            <thead>
              <tr><th>Name</th><th>Email / username</th><th>Phone</th><th>Joined</th><th>Messages</th><th>Role</th></tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id}>
                  <td>{r.full_name || '-'}{r.company && <div className="pt-small pt-muted">{r.company}</div>}</td>
                  <td>{r.email}{r.username && <div className="pt-small pt-muted">@{r.username}</div>}</td>
                  <td>{r.phone || '-'}</td>
                  <td>{fmtDate(r.created_at)}</td>
                  <td>
                    {counts[r.id] ? (
                      <button className="pt-link" onClick={() => go('messages', { user: r.id })}>{counts[r.id]} →</button>
                    ) : '0'}
                  </td>
                  <td>
                    {r.id === me.id ? (
                      <span className="pt-badge pt-badge-replied">Admin (you)</span>
                    ) : r.role === 'admin' ? (
                      <button className="pt-link" onClick={() => setRole(r, 'user')}>Admin · remove</button>
                    ) : (
                      <button className="pt-link" onClick={() => setRole(r, 'admin')}>Client · make admin</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
