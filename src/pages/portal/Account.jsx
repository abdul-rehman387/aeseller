import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { CircleUserRound, Heart, LayoutDashboard, ListPlus, MessageSquare, Package, Send, Settings, ShieldCheck, ShoppingCart, Store, UserCog, UserRound } from 'lucide-react'
import useAuth, { friendlyError } from '../../lib/useAuth'
import useLeadForm from '../../lib/useLeadForm'
import { SERVICE_OPTIONS } from '../../data/contact'
import { Loading, StatusBadge, Thread } from './ui'
import { fmtDate } from './format'
import { AccountTypeCard, DeleteAccountCard, PasswordCard, ProfileCard, SessionsCard } from './SettingsCards'
import DashShell from './dash/DashShell'
import DashGate from './dash/DashGate'
import ClientHome from './dash/ClientHome'
import SellerDashboard from '../market/SellerDashboard'
import Requests from '../market/Requests'
import Purchases from '../market/Purchases'
import MyListings from '../market/MyListings'
import { useShop } from '../market/shop'

const PAGES = {
  home: ['Dashboard', 'Your orders, messages and requests at a glance.'],
  messages: ['Messages', 'Write to the AE Seller team and read our replies.'],
  purchases: ['My purchases', 'Orders, downloads and access details.'],
  listings: ['My listings', 'Digital products you sell in the marketplace.'],
  seller: ['Seller profile', 'Your public profile, services and portfolio.'],
  requests: ['Marketplace requests', 'Requests you received and sent.'],
  profile: ['My profile', 'Your name and contact details. We use them to fill in forms for you.'],
  security: ['Security', 'Your password and signed-in devices.'],
  settings: ['Settings', 'Your account type and account removal.'],
}
const GROUPS = [
  { title: 'Main menu', items: [
    { tab: 'home', label: 'Dashboard', icon: LayoutDashboard },
    { tab: 'messages', label: 'Messages', icon: MessageSquare },
    { tab: 'purchases', label: 'My purchases', icon: Package },
  ] },
  { title: 'Shop', items: [
    { to: '/marketplace', label: 'Browse products', icon: Store },
    { to: '/wishlist', label: 'Wishlist', icon: Heart },
    { to: '/cart', label: 'Cart', icon: ShoppingCart },
  ] },
  { title: 'Sell', items: [
    { tab: 'listings', label: 'My listings', icon: ListPlus },
    { tab: 'seller', label: 'Seller profile', icon: UserRound },
    { tab: 'requests', label: 'Requests', icon: Send },
  ] },
  { title: 'Account', items: [
    { tab: 'profile', label: 'My profile', icon: CircleUserRound },
    { tab: 'security', label: 'Security', icon: ShieldCheck },
    { tab: 'settings', label: 'Settings', icon: Settings },
  ] },
]
const ADMIN_GROUP = { title: 'Admin', items: [{ to: '/admin', label: 'Admin panel', icon: UserCog }] }

/** /account: the client dashboard. */
export default function Account() {
  const auth = useAuth()
  const navigate = useNavigate()
  const shop = useShop()
  const { loading, user, profile, supabase, isAdmin } = auth
  const [params, setParams] = useSearchParams()
  // Password reset emails land here; open the page with the new-password form.
  const [reset] = useState(() => typeof window !== 'undefined' && /type=recovery|#password/.test(window.location.hash))
  const tab = PAGES[params.get('tab')] ? params.get('tab') : reset ? 'security' : 'home'
  const go = (next, extra = {}) => setParams({ tab: next, ...extra })

  if (loading || !user) return <DashGate loading={loading} title="My account" next={`/account${tab !== 'home' ? `?tab=${tab}${params.get('new') ? '&new=1' : ''}` : ''}`} />

  const logout = async () => {
    await auth.signOut()
    navigate('/login', { replace: true })
  }
  const name = profile?.full_name || profile?.username || user.email
  const [title, subtitle] = PAGES[tab]

  return (
    <DashShell
      name={name}
      role={isAdmin ? 'Admin' : 'Client'}
      groups={isAdmin ? [...GROUPS, ADMIN_GROUP] : GROUPS}
      tools={
        <Link className="ds-tool" to="/cart" aria-label={`Cart, ${shop.cart.length} items`} title="Cart">
          <ShoppingCart size={19} />{shop.cart.length > 0 && <em>{shop.cart.length}</em>}
        </Link>
      }
      menu={
        <>
          <button type="button" onClick={() => go('profile')}>My profile</button>
          <button type="button" onClick={() => go('security')}>Security</button>
          <button type="button" onClick={() => go('settings')}>Settings</button>
          {isAdmin && <Link to="/admin">Admin panel</Link>}
          <Link to="/">Back to website</Link>
          <button type="button" onClick={logout}>Sign out</button>
        </>
      }
      tab={tab}
      params={params}
      go={go}
      title={tab === 'home' ? `Welcome, ${name}` : title}
      subtitle={subtitle}
    >
      {tab === 'home' && <ClientHome supabase={supabase} go={go} />}
      {tab === 'messages' && <MyMessages supabase={supabase} user={user} profile={profile} initialId={Number(params.get('id')) || null} />}
      {tab === 'purchases' && <Purchases supabase={supabase} userId={user.id} />}
      {tab === 'listings' && <MyListings supabase={supabase} user={user} profile={profile} params={params} go={go} />}
      {tab === 'seller' && <SellerDashboard supabase={supabase} user={user} profile={profile} />}
      {tab === 'requests' && <Requests supabase={supabase} user={user} />}
      {tab === 'profile' && <ProfileCard supabase={supabase} user={user} profile={profile} onSaved={auth.reload} />}
      {tab === 'security' && (
        <div className="pt-grid pt-grid-even">
          <PasswordCard supabase={supabase} />
          <SessionsCard supabase={supabase} user={user} />
        </div>
      )}
      {tab === 'settings' && (
        <div className="pt-grid pt-grid-even">
          <div>
            <AccountTypeCard supabase={supabase} user={user} go={go} />
          </div>
          <div>
            <DeleteAccountCard supabase={supabase} user={user} onDeleted={() => navigate('/', { replace: true })} />
          </div>
        </div>
      )}
    </DashShell>
  )
}

function MyMessages({ supabase, user, profile, initialId }) {
  const [leads, setLeads] = useState(null)
  const [openId, setOpenId] = useState(initialId)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const { data, error: e } = await supabase
      .from('leads')
      .select('id, created_at, updated_at, service, message, status, user_id')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
    if (e) setError(friendlyError(e))
    setLeads(data || [])
  }, [supabase, user.id])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load() only sets state after awaiting the network
    load()
  }, [load])

  return (
    <>
      <NewMessage profile={profile} user={user} onSent={load} />
      <div className="pt-card">
        <h2>My messages</h2>
        {error && <p className="form-error">{error}</p>}
        {leads === null ? (
          <Loading />
        ) : leads.length === 0 ? (
          <p className="pt-muted">No messages yet. Send us one above and our replies will appear here.</p>
        ) : (
          <ul className="pt-list">
            {leads.map((l) => (
              <li key={l.id} className={openId === l.id ? 'open' : ''}>
                <button className="pt-row" onClick={() => setOpenId(openId === l.id ? null : l.id)} aria-expanded={openId === l.id}>
                  <span className="pt-row-main">
                    <strong>{l.service || 'General enquiry'}</strong>
                    <span className="pt-muted pt-small">{fmtDate(l.created_at)}</span>
                  </span>
                  <StatusBadge status={l.status} />
                </button>
                {openId === l.id && (
                  <div className="pt-detail">
                    <div className="pt-msg pt-msg-client">
                      <div className="pt-msg-meta">You · {fmtDate(l.created_at)}</div>
                      <div className="pt-msg-body">{l.message || '(no message)'}</div>
                    </div>
                    <Thread supabase={supabase} lead={l} userId={user.id} asAdmin={false} onChange={load} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}

function NewMessage({ profile, user, onSent }) {
  const initial = {
    name: profile?.full_name || profile?.username || '',
    email: user.email || '',
    phone: profile?.phone || '',
    service: '',
    message: '',
  }
  const { form, onChange, onSubmit, sending, sent, error, honeypotField, reset } = useLeadForm('portal', initial, {
    page: '/account',
  })

  useEffect(() => {
    if (sent) onSent()
  }, [sent, onSent])

  return (
    <div className="pt-card form-card">
      <h2>Send a new message</h2>
      {sent ? (
        <div>
          <p className="pt-notice" role="status">Thanks! Your message has been sent. Our reply will appear below.</p>
          <button className="btn btn-sm" onClick={() => reset(initial)}>Write another</button>
        </div>
      ) : (
        <form onSubmit={onSubmit}>
          <div {...honeypotField.wrapperProps}><input {...honeypotField.inputProps} /></div>
          <div className="pt-two">
            <div className="fld"><input name="name" value={form.name} onChange={onChange} placeholder="Your name*" required /></div>
            <div className="fld"><input name="phone" value={form.phone} onChange={onChange} placeholder="Phone" /></div>
          </div>
          <div className="fld"><input name="email" type="email" value={form.email} onChange={onChange} placeholder="Email*" required /></div>
          <div className="fld">
            <select name="service" value={form.service} onChange={onChange}>
              <option value="">General enquiry</option>
              {SERVICE_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="fld"><textarea name="message" value={form.message} onChange={onChange} placeholder="How can we help?*" rows={4} required /></div>
          <button type="submit" className="btn" disabled={sending}>{sending ? 'Sending…' : 'Send message →'}</button>
          {error && <p className="form-error" role="alert">{error}</p>}
        </form>
      )}
    </div>
  )
}
