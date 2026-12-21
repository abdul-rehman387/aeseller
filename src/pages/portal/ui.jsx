import { Link } from 'react-router-dom'
import { STATUS_LABELS } from './format'

export function StatusBadge({ status }) {
  return <span className={`pt-badge pt-badge-${status}`}>{STATUS_LABELS[status] || status}</span>
}

/** Page frame for the portal screens (keeps clear of the fixed site header). */
export function PortalShell({ title, eyebrow, actions, children, wide }) {
  return (
    <section className="portal">
      <div className={`wrap${wide ? ' portal-wide' : ''}`}>
        <div className="portal-head">
          <div>
            {eyebrow && <p className="eyebrow orange">{eyebrow}</p>}
            <h1>{title}</h1>
          </div>
          {actions && <div className="portal-actions">{actions}</div>}
        </div>
        {children}
      </div>
    </section>
  )
}

/** Empty space while data arrives. A thin line shows only when it takes longer than a moment. */
export function Loading() {
  return <div className="pt-wait" role="status" aria-label="Loading" />
}

export function NeedLogin({ next }) {
  return (
    <div className="pt-card pt-center">
      <h2>Please sign in</h2>
      <p className="pt-muted">You need to be signed in to see this page.</p>
      <Link className="btn" to={`/login?next=${encodeURIComponent(next)}`}>Sign in</Link>
    </div>
  )
}
