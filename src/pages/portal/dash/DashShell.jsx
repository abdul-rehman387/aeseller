import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, ChevronDown, Maximize, Menu, Search, X } from 'lucide-react'
import logo from '../../../assets/AE-Seller-Logo.webp'

export function Avatar({ name, url, size = 42 }) {
  if (url) return <img className="ds-avatar" src={url} alt="" width={size} height={size} style={{ width: size, height: size }} />
  const initials = String(name || '?').split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('')
  return <span className="ds-avatar" style={{ width: size, height: size, fontSize: size * 0.36 }} aria-hidden="true">{initials || '?'}</span>
}

/** Round icon action used in tables and lists. Renders a link when `href` is given. */
export function IconBtn({ icon: Icon, label, tone = '', href, ...rest }) {
  const cls = `ds-icon-btn ${tone}`
  const inner = <Icon size={15} aria-hidden="true" />
  if (href) return <a className={cls} href={href} aria-label={label} title={label} {...(/^https?:/.test(href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})} {...rest}>{inner}</a>
  return <button type="button" className={cls} aria-label={label} title={label} {...rest}>{inner}</button>
}

/** Button + panel that closes on outside click, Escape, or choosing an item. */
export function Dropdown({ label, button, children, className = '' }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const close = (e) => {
      if (e.type === 'keydown' ? e.key === 'Escape' : !ref.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', close)
    }
  }, [open])
  return (
    <div className={`ds-drop ${className}`} ref={ref}>
      <button type="button" className="ds-drop-btn" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label={label} title={label}>{button}</button>
      {open && <div className="ds-panel" onClick={() => setOpen(false)}>{children}</div>}
    </div>
  )
}

const matches = (item, tab, params) =>
  item.tab === tab && Object.entries(item.params || {}).every(([k, v]) => params.get(k) === v)

function NavItem({ item, tab, params, go, badge }) {
  const active = item.tab === tab
  const [open, setOpen] = useState(active)
  const [was, setWas] = useState(active)
  if (active !== was) {
    setWas(active)
    if (active) setOpen(true)
  }
  const Icon = item.icon
  if (item.to) return <Link className="ds-nav-item" to={item.to} title={item.label}><Icon size={19} /><span>{item.label}</span></Link>
  // The most specific matching child wins ("All" has no params, so it only lights up alone).
  const kids = item.children || []
  const current = kids.filter((c) => matches({ tab: item.tab, ...c }, tab, params)).sort((a, b) => Object.keys(b.params || {}).length - Object.keys(a.params || {}).length)[0]
  return (
    <>
      <div className={`ds-nav-row${active ? ' on' : ''}`}>
        <button type="button" className="ds-nav-item" onClick={() => go(item.tab)} aria-current={active ? 'page' : undefined} title={item.label}>
          <Icon size={19} /><span>{item.label}</span>
          {badge > 0 && <em aria-label={`${badge} waiting`}>{badge > 99 ? '99+' : badge}</em>}
        </button>
        {kids.length > 0 && (
          <button type="button" className={`ds-nav-more${open ? ' open' : ''}`} onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label={`${open ? 'Hide' : 'Show'} ${item.label} pages`}>
            <ChevronDown size={15} />
          </button>
        )}
      </div>
      {open && kids.length > 0 && (
        <div className="ds-subnav">
          {kids.map((c) => (
            <button key={c.label} type="button" className={c === current ? 'on' : ''} onClick={() => go(item.tab, c.params)}>{c.label}</button>
          ))}
        </div>
      )}
    </>
  )
}

/**
 * Dashboard frame for /admin and /account: sidebar, top bar, page title.
 * groups: [{ title, items: [{ tab, label, icon, children?, to? }] }]
 * alerts: [{ text, count, tab, params }]; searchIn: [{ tab, label, params? }]
 */
export default function DashShell({ name, role, groups, badges = {}, alerts = [], searchIn = [], tools, menu, tab, params, go, title, subtitle, actions, children }) {
  const [drawer, setDrawer] = useState(false)
  const [mini, setMini] = useState(false)
  const [q, setQ] = useState('')
  const view = params.toString()

  // Navigating closes the mobile drawer.
  const [lastView, setLastView] = useState(view)
  if (view !== lastView) {
    setLastView(view)
    setDrawer(false)
  }
  // Braces matter: newer browsers return a promise from scrollTo, which React would call as a cleanup.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [tab])

  const toggleMenu = () => (window.matchMedia('(max-width: 980px)').matches ? setDrawer((v) => !v) : setMini((v) => !v))
  const fullscreen = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())?.catch?.(() => {})
  const runSearch = (s) => {
    if (!q.trim()) return
    go(s.tab, { ...s.params, q: q.trim() })
    setQ('')
  }
  const waiting = alerts.filter((a) => a.count > 0)

  return (
    <div className={`ds${mini ? ' mini' : ''}`}>
      {drawer && <div className="ds-overlay" onClick={() => setDrawer(false)} aria-hidden="true" />}
      <aside className={`ds-side${drawer ? ' open' : ''}`}>
        <Link to="/" className="ds-logo" title="Back to the website"><img src={logo} alt="AE Seller - Advanced Enterprise Seller" width="408" height="100" /></Link>
        <button type="button" className="ds-side-close" onClick={() => setDrawer(false)} aria-label="Close menu"><X size={20} /></button>
        <div className="ds-me"><Avatar name={name} /><div><strong>{name}</strong><span>{role}</span></div></div>
        <nav aria-label="Dashboard">
          {groups.map((g) => (
            <div key={g.title} className="ds-nav-group">
              <p>{g.title}</p>
              {g.items.map((i) => <NavItem key={i.label} item={i} tab={tab} params={params} go={go} badge={badges[i.tab]} />)}
            </div>
          ))}
        </nav>
      </aside>

      <div className="ds-body">
        <div className="ds-top">
          <button type="button" className="ds-tool" onClick={toggleMenu} aria-label="Toggle menu"><Menu size={20} /></button>
          {searchIn.length > 0 && (
            <form className="ds-search" role="search" onSubmit={(e) => { e.preventDefault(); runSearch(searchIn[0]) }}>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" aria-label="Search the dashboard" />
              <button aria-label="Search"><Search size={16} /></button>
              {q.trim() && (
                <div className="ds-panel ds-search-panel">
                  {searchIn.map((s) => <button key={s.label} type="button" onClick={() => runSearch(s)}>Search <b>{s.label}</b> for “{q.trim()}”</button>)}
                </div>
              )}
            </form>
          )}
          <div className="ds-tools">
            <Dropdown label={`Notifications${waiting.length ? `, ${waiting.length} need attention` : ''}`} button={<span className="ds-tool"><Bell size={19} />{waiting.length > 0 && <i />}</span>}>
              <p className="ds-panel-title">Notifications</p>
              {waiting.length === 0 ? (
                <p className="pt-muted pt-small ds-panel-empty">You're all caught up.</p>
              ) : (
                waiting.map((a) => <button key={a.text} type="button" onClick={() => go(a.tab, a.params)}><b>{a.count}</b> {a.text}</button>)
              )}
            </Dropdown>
            {tools}
            <button type="button" className="ds-tool ds-wide-only" onClick={fullscreen} aria-label="Full screen" title="Full screen"><Maximize size={18} /></button>
            <Dropdown className="ds-user" label="Account menu" button={<><span className="ds-user-name"><strong>{name}</strong><small>{role}</small></span><Avatar name={name} size={38} /></>}>
              {menu}
            </Dropdown>
          </div>
        </div>

        <div className="ds-title">
          <div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
          {actions && <div className="ds-title-actions">{actions}</div>}
        </div>
        {children}
        <p className="ds-foot">© {new Date().getFullYear()} AE Seller. All rights reserved. <Link to="/">Back to website</Link></p>
      </div>
    </div>
  )
}
