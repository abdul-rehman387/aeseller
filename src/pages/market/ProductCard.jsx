import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Building2, Code2, Download, Heart, ImageIcon, ShoppingCart, Sparkles, Star, Workflow, Check } from 'lucide-react'
import { friendlyError } from '../../lib/useAuth'
import { discountPercent, effectivePrice, getCategory, getSub, imgSrc, isDiscounted, priceLabel, productPath } from './catalog'
import { shop } from './shop'

const ICONS = { download: Download, workflow: Workflow, code: Code2, building: Building2, sparkles: Sparkles }

export function CategoryIcon({ name, size = 18 }) {
  const Icon = ICONS[name] || Sparkles
  return <Icon size={size} strokeWidth={1.9} aria-hidden="true" />
}

export function Stars({ value = 0, count, size = 14 }) {
  const v = Number(value) || 0
  return (
    <span className="st-stars" role="img" aria-label={v ? `Rated ${v.toFixed(1)} out of 5${count ? ` from ${count} review${count === 1 ? '' : 's'}` : ''}` : 'No reviews yet'}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} size={size} strokeWidth={1.8} className={v >= i - 0.25 ? 'on' : ''} aria-hidden="true" />
      ))}
      {count !== undefined && <span className="st-stars-n">{count ? `${v.toFixed(1)} (${count})` : 'No reviews'}</span>}
    </span>
  )
}

export function Price({ p, big }) {
  const cur = p.currency || 'USD'
  return (
    <span className={`st-price${big ? ' big' : ''}`}>
      <strong>{priceLabel(effectivePrice(p), cur)}</strong>
      {isDiscounted(p) && (
        <>
          <del>{priceLabel(p.price, cur)}</del>
          <em>-{discountPercent(p)}%</em>
        </>
      )}
    </span>
  )
}

/** Add-to-cart + wishlist buttons (work for guests too). */
export function BuyButtons({ p, state, compact }) {
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const inCart = state.cart.includes(p.id)
  const inWish = state.wish.includes(p.id)
  const run = (fn) => fn().then(() => setError('')).catch((e) => setError(friendlyError(e)))

  return (
    <>
      <div className="st-buy">
        {inCart ? (
          <button type="button" className="btn btn-sm st-incart" onClick={() => navigate('/cart')}>
            <Check size={15} /> In cart
          </button>
        ) : (
          <button type="button" className="btn btn-sm" onClick={() => run(() => shop.toggleCart(p.id, true))}>
            <ShoppingCart size={15} /> {compact ? 'Add' : 'Add to Cart'}
          </button>
        )}
        <button
          type="button"
          className={`st-wish${inWish ? ' on' : ''}`}
          onClick={() => run(() => shop.toggleWish(p.id))}
          aria-pressed={inWish}
          aria-label={inWish ? 'Remove from wishlist' : 'Add to wishlist'}
          title={inWish ? 'Remove from wishlist' : 'Add to wishlist'}
        >
          <Heart size={17} />
        </button>
      </div>
      {error && <p className="form-error st-err">{error}</p>}
    </>
  )
}

export default function ProductCard({ p, state, view = 'grid' }) {
  const cat = getCategory(p.category)
  const sub = getSub(cat, p.subcategory)
  const badge = p.featured ? 'Featured' : p.bestseller ? 'Best Seller' : null
  const href = productPath(p.slug)

  return (
    <article className={`st-card${view === 'list' ? ' st-card-list' : ''}`}>
      <Link to={href} className="st-thumb" tabIndex={-1} aria-hidden="true">
        {p.thumbnail_url ? (
          <img src={imgSrc(p.thumbnail_url)} alt="" loading="lazy" width="640" height="400" />
        ) : (
          <span className="st-thumb-empty">
            {cat ? <CategoryIcon name={cat.icon} size={34} /> : <ImageIcon size={34} />}
          </span>
        )}
        {badge && <span className={`st-badge${p.featured ? '' : ' alt'}`}>{badge}</span>}
        {isDiscounted(p) && <span className="st-off">-{discountPercent(p)}%</span>}
      </Link>
      <div className="st-body">
        <span className="st-cat">{sub?.name || cat?.name || 'Digital product'}</span>
        <h3>
          <Link to={href}>{p.title}</Link>
        </h3>
        {p.short_description && <p className="st-desc">{p.short_description}</p>}
        <div className="st-meta">
          <Stars value={p.rating_avg} count={p.rating_count} />
          <span className="st-seller">by {p.seller_name || 'AE Seller'}</span>
        </div>
        <div className="st-foot">
          <Price p={p} />
          <Link to={href} className="st-details">View Details</Link>
        </div>
        <BuyButtons p={p} state={state} />
      </div>
    </article>
  )
}
