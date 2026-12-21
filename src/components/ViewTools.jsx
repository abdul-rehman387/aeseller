import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { EllipsisVertical, LayoutGrid, List } from 'lucide-react'

const listeners = new Set()
const subscribe = (fn) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
const memory = {} // used when the browser blocks localStorage

/** 'grid' or 'list' for one page, remembered in this browser. */
// eslint-disable-next-line react-refresh/only-export-components -- the hook belongs to the toggle below
export function useView(page, fallback = 'grid') {
  const key = `aes-view-${page}`
  const read = () => {
    let v = memory[key]
    try {
      v = window.localStorage.getItem(key) || v
    } catch {
      /* storage blocked */
    }
    return v === 'grid' || v === 'list' ? v : fallback
  }
  const view = useSyncExternalStore(subscribe, read, () => fallback)
  const setView = (v) => {
    memory[key] = v
    try {
      window.localStorage.setItem(key, v)
    } catch {
      /* storage blocked */
    }
    listeners.forEach((fn) => fn())
  }
  return [view, setView]
}

export function ViewToggle({ view, onChange, label = 'Layout' }) {
  return (
    <div className="st-viewtoggle vt-toggle" role="group" aria-label={label}>
      <button type="button" className={view === 'grid' ? 'on' : ''} onClick={() => onChange('grid')} aria-pressed={view === 'grid'} aria-label="Grid view" title="Grid view"><LayoutGrid size={17} /></button>
      <button type="button" className={view === 'list' ? 'on' : ''} onClick={() => onChange('list')} aria-pressed={view === 'list'} aria-label="List view" title="List view"><List size={18} /></button>
    </div>
  )
}

/**
 * Three-dot menu. `items`: { icon, label, onClick | href | to, tone: 'bad' }; falsy items are skipped.
 * The menu is drawn on <body>, so tables and cards cannot cut it off.
 */
export function Kebab({ label, items }) {
  const [open, setOpen] = useState(false)
  const btn = useRef(null)
  const menu = useRef(null)
  const list = items.filter(Boolean)

  useLayoutEffect(() => {
    if (!open) return
    const b = btn.current.getBoundingClientRect()
    const m = menu.current
    const below = b.bottom + 6 + m.offsetHeight <= window.innerHeight - 8
    m.style.top = `${below ? b.bottom + 6 : Math.max(8, b.top - 6 - m.offsetHeight)}px`
    m.style.left = `${Math.max(8, Math.min(b.right - m.offsetWidth, window.innerWidth - m.offsetWidth - 8))}px`
    m.querySelector('a,button')?.focus({ preventScroll: true })
  }, [open])

  useEffect(() => {
    if (!open) return
    const shut = () => setOpen(false)
    const outside = (e) => !menu.current?.contains(e.target) && !btn.current?.contains(e.target) && shut()
    document.addEventListener('mousedown', outside)
    window.addEventListener('scroll', shut, true)
    window.addEventListener('resize', shut)
    return () => {
      document.removeEventListener('mousedown', outside)
      window.removeEventListener('scroll', shut, true)
      window.removeEventListener('resize', shut)
    }
  }, [open])

  const onKeyDown = (e) => {
    const all = [...menu.current.querySelectorAll('a,button')]
    const i = all.indexOf(document.activeElement)
    const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: all.length - 1 }[e.key]
    if (to !== undefined) {
      e.preventDefault()
      all[(to + all.length) % all.length].focus()
    } else if (e.key === 'Escape' || e.key === 'Tab') {
      if (e.key === 'Escape') e.preventDefault()
      setOpen(false)
      btn.current.focus()
    }
  }

  if (!list.length) return null
  return (
    <>
      <button ref={btn} type="button" className="vt-kebab" aria-haspopup="menu" aria-expanded={open} aria-label={label} title="More actions" onClick={() => setOpen((v) => !v)}>
        <EllipsisVertical size={18} />
      </button>
      {open && createPortal(
        <div ref={menu} className="vt-menu" role="menu" aria-label={label} onKeyDown={onKeyDown}>
          {list.map(({ icon: Icon, label: text, tone, to, href, onClick }) => {
            const props = { role: 'menuitem', tabIndex: -1, className: tone || undefined, onClick: () => { setOpen(false); onClick?.() } }
            const inner = <>{Icon && <Icon size={16} aria-hidden="true" />}{text}</>
            if (to) return <Link key={text} to={to} {...props}>{inner}</Link>
            if (href) return <a key={text} href={href} {...(/^https?:/.test(href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})} {...props}>{inner}</a>
            return <button key={text} type="button" {...props}>{inner}</button>
          })}
        </div>,
        document.body,
      )}
    </>
  )
}
