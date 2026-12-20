import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CheckCircle2, ExternalLink, ShieldCheck, Zap, Headphones, Download } from 'lucide-react'
import { getSupabase } from '../../lib/supabase'
import useAuth, { friendlyError } from '../../lib/useAuth'
import { applyHead } from '../../lib/head'
import { getSeo, productSeo } from '../../seo/routes'
import { fmtDate } from '../portal/format'
import { INDUSTRIES, PRODUCT_LIST_COLS, PRODUCT_TYPES, categoryPath, effectivePrice, getCategory, getSub, imgSrc, sortProducts } from './catalog'
import ProductCard, { BuyButtons, CategoryIcon, Price, Stars } from './ProductCard'
import { shop, useShop } from './shop'
import { safeUrl, sellerPath } from './data'
import { prerenderedProduct } from './prerendered'

/** /marketplace/product/:slug */
export default function ProductPage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const auth = useAuth()
  const shopState = useShop()
  const [data, setData] = useState(() => {
    const product = prerenderedProduct(slug)
    return { slug: product ? slug : null, product: product || undefined, related: [], reviews: [] }
  })
  const [image, setImage] = useState(0)
  const [error, setError] = useState('')
  const [owned, setOwned] = useState(false)

  const loading = data.slug !== slug
  const p = loading ? undefined : data.product

  useEffect(() => {
    let on = true
    ;(async () => {
      const supabase = await getSupabase()
      const { data: row, error: e } = await supabase.from('products').select('*, seller:seller_profiles(slug)').eq('slug', slug).eq('status', 'published').maybeSingle()
      if (!on) return
      if (e) setError(friendlyError(e))
      if (!row) {
        setData({ slug, product: null, related: [], reviews: [] })
        const nf = getSeo('/__not-found__')
        applyHead({ ...nf, title: 'Product not found | AE Seller Marketplace' })
        return
      }
      applyHead(productSeo(row))
      supabase.rpc('product_viewed', { p_id: row.id }).then(() => {})
      const [rel, rev] = await Promise.all([
        supabase.from('products').select(PRODUCT_LIST_COLS).eq('status', 'published').eq('category', row.category).neq('id', row.id).limit(24),
        supabase.from('product_reviews').select('id, user_id, author_name, rating, comment, created_at').eq('product_id', row.id).order('created_at', { ascending: false }).limit(50),
      ])
      if (!on) return
      const related = sortProducts(rel.data || [], 'featured')
      // Same subcategory first.
      related.sort((a, b) => (b.subcategory === row.subcategory) - (a.subcategory === row.subcategory))
      setImage(0)
      setData({ slug, product: row, related: related.slice(0, 4), reviews: rev.data || [] })
    })().catch((e) => on && (setError(friendlyError(e)), setData({ slug, product: null, related: [], reviews: [] })))
    return () => {
      on = false
    }
  }, [slug])

  // Has the signed-in user bought it? (RLS-backed check, also used by the download policy.)
  const userId = auth.user?.id
  const productId = p?.id
  useEffect(() => {
    if (!userId || !productId || !auth.supabase) return
    let on = true
    auth.supabase.rpc('has_purchased', { p_product: productId }).then(({ data: yes }) => on && setOwned(Boolean(yes)))
    return () => {
      on = false
      setOwned(false)
    }
  }, [userId, productId, auth.supabase])

  if (loading) {
    return (
      <section className="st-page">
        <div className="wrap">
          <p className="pt-muted pt-pad" role="status">Loading product…</p>
        </div>
      </section>
    )
  }

  if (!p) {
    return (
      <section className="st-page">
        <div className="wrap pt-center">
          <h1 className="mk-h1-sm">Product not found</h1>
          <p className="pt-muted">{error || 'This product is not available any more.'}</p>
          <Link className="btn" to="/marketplace">Back to the marketplace</Link>
        </div>
      </section>
    )
  }

  const cat = getCategory(p.category)
  const sub = getSub(cat, p.subcategory)
  const images = [p.thumbnail_url, ...(p.gallery || [])].filter(Boolean).map(imgSrc)
  const free = effectivePrice(p) === 0
  const demo = safeUrl(p.demo_url)
  const type = PRODUCT_TYPES.find((t) => t.id === p.product_type)
  const inds = (p.industries || []).map((s) => INDUSTRIES.find((i) => i.slug === s)).filter(Boolean)

  const buyNow = async () => {
    try {
      await shop.toggleCart(p.id, true)
      navigate('/cart')
    } catch (e) {
      setError(friendlyError(e))
    }
  }

  return (
    <section className="st-page st-product">
      <div className="wrap">
        <p className="crumb">
          <Link to="/">Home</Link>
          <span className="sep">/</span>
          <Link to="/marketplace">Marketplace</Link>
          {cat && (
            <>
              <span className="sep">/</span>
              <Link to={categoryPath(cat.slug)}>{cat.name}</Link>
            </>
          )}
          {sub && (
            <>
              <span className="sep">/</span>
              <Link to={categoryPath(cat.slug, sub.slug)}>{sub.name}</Link>
            </>
          )}
        </p>

        <div className="st-pgrid">
          <div className="st-gallery">
            <div className="st-gallery-main">
              {images.length ? (
                <img src={images[image] || images[0]} alt={p.title} width="960" height="600" />
              ) : (
                <span className="st-thumb-empty">{cat && <CategoryIcon name={cat.icon} size={56} />}</span>
              )}
            </div>
            {images.length > 1 && (
              <div className="st-gallery-thumbs">
                {images.map((src, i) => (
                  <button key={src + i} type="button" className={i === image ? 'on' : ''} onClick={() => setImage(i)} aria-label={`Show image ${i + 1}`}>
                    <img src={src} alt="" loading="lazy" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="st-pinfo">
            <span className="st-cat">{sub?.name || cat?.name}</span>
            <h1>{p.title}</h1>
            {p.short_description && <p className="st-lead">{p.short_description}</p>}
            <div className="st-meta">
              <Stars value={p.rating_avg} count={p.rating_count} size={16} />
              <span className="st-seller">by <strong>{p.seller ? <Link to={sellerPath(p.seller.slug)}>{p.seller_name}</Link> : p.seller_name || 'AE Seller'}</strong></span>
              {p.sales_count > 0 && <span className="pt-muted">{p.sales_count} sold</span>}
            </div>
            <div className="st-buybox">
              <Price p={p} big />
              {owned ? (
                <div className="st-owned">
                  <CheckCircle2 size={18} /> You own this product.
                  <Link className="btn btn-sm" to="/account?tab=purchases"><Download size={15} /> Go to downloads</Link>
                </div>
              ) : (
                <>
                  <button type="button" className="btn st-buynow" onClick={buyNow}>
                    {free ? 'Get it free' : 'Buy now'}
                  </button>
                  <BuyButtons p={p} state={shopState} />
                </>
              )}
              {demo && (
                <a className="st-demo" href={demo} target="_blank" rel="noopener noreferrer nofollow">
                  <ExternalLink size={15} /> Live demo / preview
                </a>
              )}
              {error && <p className="form-error">{error}</p>}
              <ul className="st-assure">
                <li><Zap size={15} /> {free ? 'Instant download after sign-in' : 'Access in your account as soon as payment is confirmed'}</li>
                <li><ShieldCheck size={15} /> Secure checkout, files only for buyers</li>
                <li><Headphones size={15} /> Help from the AE Seller team</li>
              </ul>
            </div>
            <dl className="st-facts">
              {type && (<><dt>Type</dt><dd>{type.name}</dd></>)}
              {cat && (<><dt>Category</dt><dd><Link to={categoryPath(cat.slug)}>{cat.name}</Link></dd></>)}
              {inds.length > 0 && (<><dt>Industries</dt><dd>{inds.map((i) => i.name).join(', ')}</dd></>)}
              <dt>Updated</dt><dd>{new Date(p.updated_at).toLocaleDateString('en', { dateStyle: 'medium', timeZone: 'UTC' })}</dd>
            </dl>
          </div>
        </div>

        <div className="st-pbody">
          <div className="st-desc-full">
            <h2>About this product</h2>
            {(p.description || p.short_description || '').split(/\n{2,}/).map((para, i) => (
              <p key={i}>{para}</p>
            ))}
            {p.tags?.length > 0 && (
              <div className="mk-tags">
                {p.tags.map((t) => <Link key={t} to={`/marketplace?q=${encodeURIComponent(t)}`}>{t}</Link>)}
              </div>
            )}
          </div>

          <Reviews p={p} reviews={data.reviews} owned={owned} auth={auth} onSaved={(list) => setData((d) => ({ ...d, reviews: list }))} />
        </div>

        {data.related.length > 0 && (
          <div className="st-section">
            <div className="st-section-head">
              <h2>Related products</h2>
              {cat && <Link to={categoryPath(cat.slug)} className="st-link">More in {cat.name}</Link>}
            </div>
            <div className="st-grid grid">
              {data.related.map((r) => <ProductCard key={r.id} p={r} state={shopState} />)}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

function Reviews({ p, reviews, owned, auth, onSaved }) {
  const mine = reviews.find((r) => r.user_id === auth.user?.id)
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setMsg('')
    const { error } = await auth.supabase
      .from('product_reviews')
      .upsert({ product_id: p.id, user_id: auth.user.id, rating, comment: comment.trim() || null }, { onConflict: 'product_id,user_id' })
    setBusy(false)
    if (error) return setMsg(friendlyError(error))
    const { data } = await auth.supabase
      .from('product_reviews')
      .select('id, user_id, author_name, rating, comment, created_at')
      .eq('product_id', p.id)
      .order('created_at', { ascending: false })
      .limit(50)
    onSaved(data || [])
    setComment('')
    setMsg('Thanks, your review is posted.')
  }

  return (
    <div className="st-reviews" id="reviews">
      <h2>Reviews</h2>
      <Stars value={p.rating_avg} count={p.rating_count} size={18} />
      {owned && !mine && (
        <form className="st-review-form" onSubmit={submit}>
          <label>
            Your rating
            <select value={rating} onChange={(e) => setRating(Number(e.target.value))}>
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} star{n > 1 ? 's' : ''}</option>)}
            </select>
          </label>
          <textarea rows={3} maxLength={2000} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="What did you like? How did you use it?" />
          <button className="btn btn-sm" disabled={busy}>{busy ? 'Posting…' : 'Post review'}</button>
        </form>
      )}
      {msg && <p className="pt-small">{msg}</p>}
      {reviews.length === 0 ? (
        <p className="pt-muted">No reviews yet. Reviews come from verified buyers only.</p>
      ) : (
        <ul className="st-review-list">
          {reviews.map((r) => (
            <li key={r.id}>
              <div>
                <strong>{r.author_name || 'Verified buyer'}</strong>
                <Stars value={r.rating} />
                <span className="pt-small pt-muted">{fmtDate(r.created_at)}</span>
              </div>
              {r.comment && <p>{r.comment}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
