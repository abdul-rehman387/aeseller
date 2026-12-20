import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { getSupabase } from '../../lib/supabase'
import { friendlyError } from '../../lib/useAuth'
import { BadgeCheck } from 'lucide-react'
import { CATEGORIES, money, sellerPath } from './data'

const SELLER_COLS =
  'slug, display_name, headline, skills, country, city, hourly_rate, currency, avatar_url, featured, available, years_experience, verified'
const SERVICE_COLS =
  'id, title, category, price_from, currency, delivery_days, seller:seller_profiles(slug, display_name, avatar_url)'

/** /seller/developers: public directory of sellers and their admin-checked services. */
export default function Marketplace() {
  const [view, setView] = useState('sellers')
  const [sellers, setSellers] = useState(null)
  const [services, setServices] = useState(null)
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getSupabase()
      .then((supabase) =>
        Promise.all([
          supabase
            .from('seller_profiles')
            .select(SELLER_COLS)
            .eq('status', 'approved')
            .order('featured', { ascending: false })
            .order('updated_at', { ascending: false })
            .limit(300),
          supabase.from('services').select(SERVICE_COLS).eq('active', true).eq('status', 'approved').order('created_at', { ascending: false }).limit(300),
        ]),
      )
      .then(([s, v]) => {
        if (!active) return
        if (s.error || v.error) setError(friendlyError(s.error || v.error))
        setSellers(s.data || [])
        setServices((v.data || []).filter((x) => x.seller))
      })
      .catch((e) => active && setError(friendlyError(e)))
    return () => {
      active = false
    }
  }, [])

  const term = q.trim().toLowerCase()
  const shownSellers = useMemo(
    () =>
      (sellers || []).filter(
        (s) =>
          !term ||
          [s.display_name, s.headline, s.country, s.city, ...(s.skills || [])].some((v) => v?.toLowerCase().includes(term)),
      ),
    [sellers, term],
  )
  const shownServices = useMemo(
    () =>
      (services || []).filter(
        (s) =>
          (!category || s.category === category) &&
          (!term || [s.title, s.category, s.seller?.display_name].some((v) => v?.toLowerCase().includes(term))),
      ),
    [services, term, category],
  )

  const loading = sellers === null

  return (
    <>
      <section className="intro">
        <div className="wrap">
          <span className="ghost">DEVELOPERS</span>
          <div className="intro-grid">
            <div>
              <p className="crumb">
                <Link to="/">Home</Link>
                <span className="sep">/</span>
                <Link to="/marketplace">Marketplace</Link>
                <span className="sep">/</span>
                <span className="cur">Hire Developers</span>
              </p>
              <p className="eyebrow orange" style={{ marginBottom: 14 }}>AE Seller Marketplace</p>
              <h1>Hire Developers &amp; IT Experts</h1>
              <p className="lead">
                Browse developers and agencies, see their portfolios and service prices, and contact them
                directly. The AE Seller team checks every service and project before it is shown.
              </p>
              <div className="mk-hero-ctas">
                <Link className="btn" to="/account?tab=seller">Become a seller</Link>
                <Link className="btn btn-ghost" to="/contact">Not sure? Ask AE Seller</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mk">
        <div className="wrap">
          <div className="mk-bar">
            <div className="pt-tabs mk-switch" role="tablist">
              <button role="tab" aria-selected={view === 'sellers'} className={view === 'sellers' ? 'on' : ''} onClick={() => setView('sellers')}>
                Developers{sellers ? ` (${shownSellers.length})` : ''}
              </button>
              <button role="tab" aria-selected={view === 'services'} className={view === 'services' ? 'on' : ''} onClick={() => setView('services')}>
                Services{services ? ` (${shownServices.length})` : ''}
              </button>
            </div>
            <input
              className="mk-search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={view === 'sellers' ? 'Search name, skill, country…' : 'Search services…'}
              aria-label="Search the marketplace"
            />
            {view === 'services' && (
              <select className="mk-select" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category">
                <option value="">All categories</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            )}
          </div>

          {error && <p className="form-error">{error}</p>}

          {loading ? (
            <p className="pt-muted pt-pad" role="status">Loading the marketplace…</p>
          ) : view === 'sellers' ? (
            shownSellers.length === 0 ? (
              <Empty />
            ) : (
              <div className="mk-grid">
                {shownSellers.map((s) => <SellerCard key={s.slug} s={s} />)}
              </div>
            )
          ) : shownServices.length === 0 ? (
            <Empty />
          ) : (
            <div className="mk-grid">
              {shownServices.map((s) => <ServiceCard key={s.id} s={s} />)}
            </div>
          )}
        </div>
      </section>
    </>
  )
}

function Empty() {
  return (
    <div className="pt-card pt-center">
      <h2>Nothing here yet</h2>
      <p className="pt-muted">Be one of the first sellers on the AE Seller Marketplace.</p>
      <Link className="btn" to="/account?tab=seller">Create a seller profile</Link>
    </div>
  )
}

export function Avatar({ url, name, size = 64 }) {
  const initials = (name || '?')
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
  return url ? (
    <img className="mk-avatar" src={url} alt="" width={size} height={size} loading="lazy" style={{ width: size, height: size }} />
  ) : (
    <span className="mk-avatar mk-avatar-empty" style={{ width: size, height: size, fontSize: size / 2.6 }} aria-hidden="true">{initials}</span>
  )
}

function SellerCard({ s }) {
  return (
    <Link className="mk-card" to={sellerPath(s.slug)}>
      <div className="mk-card-head">
        <Avatar url={s.avatar_url} name={s.display_name} />
        <div className="mk-card-title">
          <strong>{s.display_name}{s.verified && <BadgeCheck className="sp-verified" size={17} role="img" aria-label="Verified by AE Seller" />}</strong>
          {s.headline && <span>{s.headline}</span>}
        </div>
        {s.featured && <span className="mk-featured">Featured</span>}
      </div>
      {s.skills?.length > 0 && (
        <div className="mk-tags">
          {s.skills.slice(0, 6).map((k) => <span key={k}>{k}</span>)}
        </div>
      )}
      <div className="mk-card-foot">
        <span>{[s.city, s.country].filter(Boolean).join(', ') || 'Remote'}</span>
        <span>
          {s.hourly_rate ? `${money(s.hourly_rate, s.currency)}/hr` : ''}
          {!s.available && <em className="mk-busy"> · Busy</em>}
        </span>
      </div>
    </Link>
  )
}

function ServiceCard({ s }) {
  return (
    <Link className="mk-card" to={`${sellerPath(s.seller.slug)}#service-${s.id}`}>
      {s.category && <span className="mk-cat">{s.category}</span>}
      <strong className="mk-service-title">{s.title}</strong>
      <div className="mk-card-head mk-card-head-sm">
        <Avatar url={s.seller.avatar_url} name={s.seller.display_name} size={32} />
        <span>{s.seller.display_name}</span>
      </div>
      <div className="mk-card-foot">
        <span>{s.price_from ? `From ${money(s.price_from, s.currency)}` : 'Price on request'}</span>
        <span>{s.delivery_days ? `${s.delivery_days} day${s.delivery_days === 1 ? '' : 's'}` : ''}</span>
      </div>
    </Link>
  )
}
