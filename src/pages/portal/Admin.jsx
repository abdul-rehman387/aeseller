import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  BarChart3, CalendarDays, ClipboardCheck, FileText, ReceiptText, LayoutDashboard, Mail, MessageCircle, MessageSquare, Package, Plus, Send, Settings,
  Newspaper, ShieldCheck, ShieldOff, ShoppingBag, Star, Store, Users, UserRound,
} from 'lucide-react'
import useAuth, { friendlyError } from '../../lib/useAuth'
import { Loading, StatusBadge } from './ui'
import Chat from './Chat'
import { STATUS_LABELS, fmtDate } from './format'
import { PasswordCard, ProfileCard } from './SettingsCards'
import DashShell, { Avatar } from './dash/DashShell'
import { Kebab, ViewToggle, useView } from '../../components/ViewTools'
import DashGate from './dash/DashGate'
import AdminHome from './dash/AdminHome'
import AdminAnalytics from './dash/AdminAnalytics'
import AdminReports from './dash/AdminReports'
import AdminCalendar from './dash/AdminCalendar'
import AdminReviews from './dash/AdminReviews'
import AdminRequests from './dash/AdminRequests'
import AdminBlog from './dash/AdminBlog'
import AdminInvoices from './dash/AdminInvoices'
import AdminMarketplace from '../market/AdminMarketplace'
import AdminPosts from '../market/AdminPosts'
import AdminProducts from '../market/AdminProducts'
import AdminOrders from '../market/AdminOrders'

const PAGES = {
  overview: ['Dashboard', 'Sales, messages and products at a glance.'],
  analytics: ['Analytics', 'How sales, messages and sign-ups are changing.'],
  reports: ['Reports', 'Filter any list by date, then download or print it.'],
  calendar: ['Calendar', "Tasks and reminders next to each day's orders and messages."],
  messages: ['Messages', 'Enquiries from the website and client portal.'],
  clients: ['Contacts', 'Everyone with an account, and who is an admin.'],
  products: ['Products', 'Your digital products, and the ones sellers send you to check.'],
  invoices: ['Invoices', 'Make, print and track invoices for your services.'],
  orders: ['Orders', 'Confirm payments, cancel or refund.'],
  reviews: ['Reviews', 'What buyers say about your products.'],
  posts: ['Posts to check', 'Services and projects from sellers. They go live when you approve them.'],
  marketplace: ['Sellers', 'New sellers are approved automatically. Hide or feature them here.'],
  requests: ['Service requests', 'What buyers asked marketplace sellers.'],
  blog: ['Blog', 'Write and publish articles for the blog.'],
  settings: ['Settings', 'Your profile and password.'],
}
const GROUPS = [
  { title: 'Main menu', items: [
    { tab: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { tab: 'analytics', label: 'Analytics', icon: BarChart3 },
    { tab: 'reports', label: 'Reports', icon: FileText },
    { tab: 'calendar', label: 'Calendar', icon: CalendarDays },
    { tab: 'messages', label: 'Messages', icon: MessageSquare },
    { tab: 'clients', label: 'Contacts', icon: Users },
    { tab: 'invoices', label: 'Invoices', icon: ReceiptText },
  ] },
  { title: 'Store', items: [
    { tab: 'products', label: 'Products', icon: Package, children: [
      { label: 'All products' },
      { label: 'Add product', params: { new: '1' } },
      { label: 'Waiting for check', params: { status: 'pending' } },
      { label: 'Published', params: { status: 'published' } },
      { label: 'Drafts', params: { status: 'draft' } },
    ] },
    { tab: 'orders', label: 'Orders', icon: ShoppingBag, children: [
      { label: 'Awaiting payment' },
      { label: 'Completed', params: { status: 'completed' } },
      { label: 'All orders', params: { status: 'all' } },
    ] },
    { tab: 'reviews', label: 'Reviews', icon: Star },
  ] },
  { title: 'Marketplace', items: [
    { tab: 'posts', label: 'Posts to check', icon: ClipboardCheck },
    { tab: 'marketplace', label: 'Sellers', icon: UserRound },
    { tab: 'requests', label: 'Service requests', icon: Send },
  ] },
  { title: 'Content', items: [
    { tab: 'blog', label: 'Blog', icon: Newspaper },
  ] },
  { title: 'System', items: [
    { tab: 'settings', label: 'Settings', icon: Settings },
    { to: '/marketplace', label: 'View store', icon: Store },
  ] },
]
const SEARCH_IN = [
  { tab: 'messages', label: 'messages' },
  { tab: 'orders', label: 'orders', params: { status: 'all' } },
  { tab: 'products', label: 'products' },
  { tab: 'clients', label: 'contacts' },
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
  const { loading, user, profile, isAdmin, supabase } = auth
  const tab = PAGES[params.get('tab')] ? params.get('tab') : 'overview'
  const [waiting, setWaiting] = useState({})

  const refresh = useCallback(async () => {
    if (!isAdmin) return
    const count = (table, column, value) =>
      supabase.from(table).select('id', { count: 'exact', head: true }).eq(column, value).then((r) => r.count || 0)
    const [messages, orders, services, projects, requests, failed, products] = await Promise.all([
      count('leads', 'status', 'new'),
      count('orders', 'status', 'pending'),
      count('services', 'status', 'pending'),
      count('portfolio_items', 'status', 'pending'),
      count('service_requests', 'status', 'new'),
      count('leads', 'email_status', 'failed'),
      count('products', 'status', 'pending'),
    ])
    setWaiting({ messages, orders, posts: services + projects, requests, failed, products })
  }, [supabase, isAdmin])
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- refresh() only sets state after awaiting the network
    refresh()
  }, [refresh, tab])

  const go = (next, extra = {}) => setParams({ tab: next, ...extra })

  if (loading || !user || !isAdmin) return <DashGate loading={loading} title="Admin panel" next="/admin" denied={user?.email} />

  const logout = async () => {
    await auth.signOut()
    navigate('/login', { replace: true })
  }
  const name = profile?.full_name || profile?.username || user.email
  const [title, subtitle] = PAGES[tab]
  const q = params.get('q') || ''
  const view = params.toString()

  return (
    <DashShell
      name={name}
      role="Admin"
      groups={GROUPS}
      badges={waiting}
      alerts={[
        { text: 'new messages', count: waiting.messages, tab: 'messages', params: { status: 'new' } },
        { text: 'orders awaiting payment', count: waiting.orders, tab: 'orders' },
        { text: 'seller posts to check', count: waiting.posts, tab: 'posts' },
        { text: 'digital products from sellers to check', count: waiting.products, tab: 'products', params: { status: 'pending' } },
        { text: 'new service requests', count: waiting.requests, tab: 'requests' },
        { text: 'messages could not be emailed (check SMTP)', count: waiting.failed, tab: 'messages' },
      ]}
      searchIn={SEARCH_IN}
      tools={
        <>
          <button type="button" className="ds-tool ds-wide-only" onClick={() => go('messages')} aria-label="Messages" title="Messages"><MessageSquare size={19} /></button>
          <button type="button" className="ds-tool ds-wide-only" onClick={() => go('calendar')} aria-label="Calendar" title="Calendar"><CalendarDays size={19} /></button>
        </>
      }
      menu={
        <>
          <button type="button" onClick={() => go('settings')}>Settings</button>
          <Link to="/account?tab=profile">My profile</Link>
          <Link to="/account?tab=security">Security</Link>
          <Link to="/account">My client account</Link>
          <Link to="/">Back to website</Link>
          <button type="button" onClick={logout}>Sign out</button>
        </>
      }
      tab={tab}
      params={params}
      go={go}
      title={title}
      subtitle={subtitle}
      actions={tab === 'overview' && <button type="button" className="btn btn-sm" onClick={() => go('products', { new: '1' })}><Plus size={15} /> Add product</button>}
    >
      {tab === 'overview' && <AdminHome supabase={supabase} go={go} onChanged={refresh} />}
      {tab === 'analytics' && <AdminAnalytics supabase={supabase} />}
      {tab === 'reports' && <AdminReports supabase={supabase} />}
      {tab === 'calendar' && <AdminCalendar supabase={supabase} go={go} />}
      {tab === 'messages' && <Messages supabase={supabase} me={user} params={params} go={go} onChanged={refresh} />}
      {tab === 'clients' && <Clients key={q} supabase={supabase} me={user} go={go} initialQ={q} />}
      {tab === 'products' && <AdminProducts key={view} supabase={supabase} user={user} params={params} go={go} onChanged={refresh} />}
      {tab === 'orders' && <AdminOrders key={view} supabase={supabase} go={go} initialStatus={params.get('status')} initialQ={q} onChanged={refresh} />}
      {tab === 'reviews' && <AdminReviews supabase={supabase} />}
      {tab === 'posts' && <AdminPosts supabase={supabase} onChanged={refresh} />}
      {tab === 'marketplace' && <AdminMarketplace supabase={supabase} />}
      {tab === 'requests' && <AdminRequests supabase={supabase} />}
      {tab === 'invoices' && <AdminInvoices supabase={supabase} />}
      {tab === 'blog' && <AdminBlog supabase={supabase} user={user} />}
      {tab === 'settings' && (
        <div className="pt-grid pt-grid-even">
          <ProfileCard supabase={supabase} user={user} profile={profile} onSaved={auth.reload} />
          <PasswordCard supabase={supabase} />
        </div>
      )}
    </DashShell>
  )
}

/* ---------------------------------------------------------------- Messages */

const LIST_COLUMNS = 'id, created_at, name, email, service, status, form, user_id'

function Messages({ supabase, me, params, go, onChanged }) {
  const status = params.get('status') || ''
  const userFilter = params.get('user') || ''
  const selectedId = Number(params.get('id')) || null
  const search = params.get('q') || ''
  const [leads, setLeads] = useState(null)
  const [error, setError] = useState('')

  const setFilter = (patch) => {
    const next = { status, user: userFilter, q: search, ...patch }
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
    const next = { status, user: userFilter, q: search, id: id ? String(id) : '' }
    go('messages', Object.fromEntries(Object.entries(next).filter(([, v]) => v)))
  }

  return (
    <div className="pt-inbox">
      <div className="pt-card pt-inbox-list">
        <form
          className="pt-toolbar"
          onSubmit={(e) => {
            e.preventDefault()
            setFilter({ q: new FormData(e.currentTarget).get('q').trim() })
          }}
        >
          <input key={search} name="q" defaultValue={search} placeholder="Search name, email, text…" aria-label="Search messages" />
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
          <LeadDetail key={selectedId} supabase={supabase} me={me} id={selectedId} onChanged={() => { load(); onChanged() }} onClose={() => open(null)} />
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

      <h3 className="pt-h3">Chat</h3>
      <Chat supabase={supabase} lead={lead} userId={me.id} asAdmin onChange={load} />

      <h3 className="pt-h3">Internal note (only admins see this)</h3>
      <textarea className="pt-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={5000} aria-label="Internal note" />
      <button className="btn btn-sm btn-ghost" onClick={() => update({ admin_note: note.trim() || null }, 'Note saved.')}>Save note</button>
      {saved && <span className="pt-ok"> {saved}</span>}
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  )
}

/* ---------------------------------------------------------------- Clients */

function Clients({ supabase, me, go, initialQ }) {
  const [rows, setRows] = useState(null)
  const [counts, setCounts] = useState({})
  const [q, setQ] = useState(initialQ)
  const [view, setView] = useView('admin-clients')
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

  const menuFor = (r) => {
    const wa = (r.phone || '').replace(/\D/g, '')
    return (
      <Kebab
        label={`Actions for ${r.full_name || r.email}`}
        items={[
          { icon: Mail, label: 'Email', href: `mailto:${r.email}` },
          wa.length >= 8 && { icon: MessageCircle, label: 'WhatsApp', href: `https://wa.me/${wa}` },
          { icon: ShoppingBag, label: 'See orders', onClick: () => go('orders', { status: 'all', q: r.email }) },
          counts[r.id] && { icon: MessageSquare, label: 'See messages', onClick: () => go('messages', { user: r.id }) },
          r.id !== me.id && (r.role === 'admin'
            ? { icon: ShieldOff, label: 'Remove admin rights', tone: 'bad', onClick: () => setRole(r, 'user') }
            : { icon: ShieldCheck, label: 'Make admin', onClick: () => setRole(r, 'admin') }),
        ]}
      />
    )
  }
  const roleBadge = (r) => <span className={`pt-badge pt-badge-${r.role === 'admin' ? 'replied' : 'read'}`}>{r.role === 'admin' ? 'Admin' : 'Client'}{r.id === me.id ? ' (you)' : ''}</span>

  const term = q.trim().toLowerCase()
  const shown = (rows || []).filter(
    (r) => !term || [r.full_name, r.email, r.username, r.phone, r.company].some((v) => v?.toLowerCase().includes(term)),
  )

  return (
    <div className="pt-card">
      <div className="pt-toolbar">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search accounts…" aria-label="Search accounts" />
        <button className="btn btn-sm btn-ghost" onClick={load} title="Refresh">↻</button>
        <ViewToggle view={view} onChange={setView} />
      </div>
      <p className="pt-small pt-muted">
        Clients create their own accounts at /signup. To add a login yourself or delete one, use Supabase &gt; Authentication &gt; Users.
      </p>
      {error && <p className="form-error">{error}</p>}
      {rows === null ? (
        <Loading />
      ) : view === 'grid' ? (
        <ul className="pt-list vt-grid">
          {shown.map((r) => (
            <li key={r.id} className="vt-person">
              <div className="vt-person-top"><Avatar name={r.full_name || r.email} size={46} />{menuFor(r)}</div>
              <strong>{r.full_name || '-'}</strong>
              <span className="pt-small pt-muted">{r.email}</span>
              <span className="pt-small pt-muted">{[r.company, r.phone].filter(Boolean).join(' · ') || 'No phone'}</span>
              <span className="pt-small pt-muted">Joined {fmtDate(r.created_at)}</span>
              <div>{roleBadge(r)}</div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="pt-table-wrap">
          <table className="pt-table">
            <thead>
              <tr><th>Name</th><th>Email / username</th><th>Phone</th><th>Joined</th><th>Messages</th><th>Role</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id}>
                  <td><span className="ds-person"><Avatar name={r.full_name || r.email} size={34} />{r.full_name || '-'}</span>{r.company && <div className="pt-small pt-muted">{r.company}</div>}</td>
                  <td>{r.email}{r.username && <div className="pt-small pt-muted">@{r.username}</div>}</td>
                  <td>{r.phone || '-'}</td>
                  <td>{fmtDate(r.created_at)}</td>
                  <td>
                    {counts[r.id] ? (
                      <button className="pt-link" onClick={() => go('messages', { user: r.id })}>{counts[r.id]} →</button>
                    ) : '0'}
                  </td>
                  <td>{roleBadge(r)}</td>
                  <td>
                    {menuFor(r)}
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
