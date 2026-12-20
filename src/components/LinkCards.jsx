import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'

/** A section of linked cards. `items`: { to, h, p }. Renders nothing when empty. */
export default function LinkCards({ eyebrow, title, items, gray = false }) {
  if (!items.length) return null
  return (
    <section className="sec" style={gray ? { background: 'var(--gray-bg)' } : undefined}>
      <div className="wrap">
        <div className="head">
          <p className="eyebrow orange">{eyebrow}</p>
          <h2>{title}</h2>
        </div>
        <div className="mod-grid">
          {items.map((i) => (
            <Link key={i.to} to={i.to} className="mod" style={{ display: 'block' }}>
              <h3>
                {i.h}{' '}
                <ArrowRight size={15} strokeWidth={2} style={{ verticalAlign: 'middle', color: 'var(--orange)' }} />
              </h3>
              <p>{i.p}</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
