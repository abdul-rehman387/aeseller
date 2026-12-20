import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ChevronDown, Heart, LayoutGrid, List, Plus, Search, ShoppingCart, SlidersHorizontal, X, ArrowRight, Users } from 'lucide-react'
import { getSupabase } from '../../lib/supabase'
import { friendlyError } from '../../lib/useAuth'
import { industries as INDUSTRY_CARDS } from '../../data/industries'
import {
  CATALOG, DEVELOPERS_PATH, INDUSTRIES, PRODUCT_LIST_COLS, PRODUCT_TYPES, SHOWCASE, SORTS, STORE_PATH,
  categoryPath, effectivePrice, getCategory, getSub, isDiscounted, sortProducts,
} from './catalog'
import ProductCard, { CategoryIcon } from './ProductCard'
import { prerenderedList } from './prerendered'
import { useShop } from './shop'
import useStoreHome, { SIGNUP_TO_LIST } from './useStorePath'
import NotFound from '../NotFound'

const FLAGS = [
  { id: 'featured', name: 'Featured Products', test: (p) => p.featured },
  { id: 'bestseller', name: 'Best Sellers', test: (p) => p.bestseller || p.sales_count > 0 },
  { id: 'new', name: 'New Arrivals', test: (p) => isRecent(p) },
  { id: 'rated', name: 'Top Rated', test: (p) => p.rating_count > 0 && p.rating_avg >= 4 },
  { id: 'discount', name: 'Discounted Products', test: (p) => isDiscounted(p) },
]
const NEW_DAYS = 30
function isRecent(p) {
  const t = Date.parse(p.published_at || p.created_at)
  return Number.isFinite(t) && Date.now() - t < NEW_DAYS * 864e5
}

// Products are loaded once per visit and shared by every category page.
let cache = null
function loadProducts() {
  cache ||= getSupabase()
    .then((supabase) =>
      supabase.from('products').select(PRODUCT_LIST_COLS).eq('status', 'published').order('created_at', { ascending: false }).limit(1000),
    )
    .then(({ data, error }) => {
      if (error) throw error
      return data || []
    })
    .catch((e) => {
      cache = null
      throw e
    })
  return cache
}

const noSubscribe = () => () => {}
const NO_PARAMS = new URLSearchParams()

const listOf = (v) => (v ? v.split(',').filter(Boolean) : [])

/** /marketplace, /marketplace/category/:cat and /marketplace/category/:cat/:sub */
export default function Store() {
  const { cat: catSlug, sub: subSlug } = useParams()
  const cat = catSlug ? getCategory(catSlug) : null
  const sub = subSlug ? getSub(cat, subSlug) : null
  const { pathname } = useLocation()
  const [urlParams, setParams] = useSearchParams()
  // The built HTML has no filters, so the first render ignores ?q=, ?sort= and so on to match it.
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false)
  const params = hydrated ? urlParams : NO_PARAMS
  const navigate = useNavigate()
  const shopState = useShop()
  const { user, home } = useStoreHome()
  const [loaded, setLoaded] = useState(null)
  const [error, setError] = useState('')
  const [view, setView] = useState('grid')
  const [drawer, setDrawer] = useState(false)
  const [qInput, setQInput] = useState(params.get('q') || '')

  // Products written into the page at build time, shown until the live list arrives.
  const builtIn = useMemo(() => prerenderedList(pathname === '/buyer' || pathname === '/seller' ? STORE_PATH : pathname), [pathname])
  const products = loaded ?? builtIn

  useEffect(() => {
    let on = true
    loadProducts()
      .then((list) => on && setLoaded(list))
      .catch((e) => on && (setError(friendlyError(e)), setLoaded(builtIn || [])))
    try {
      const v = window.localStorage.getItem('aes-view')
      // eslint-disable-next-line react-hooks/set-state-in-effect -- read a browser-only preference after hydration
      if (v === 'list' || v === 'grid') setView(v)
    } catch {
      /* ignore */
    }
    return () => {
      on = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once; builtIn is only a fallback
  }, [])

  // Keep the search box in step with the URL (back/forward, category links).
  const urlQ = params.get('q') || ''
  const [lastQ, setLastQ] = useState(urlQ)
  if (urlQ !== lastQ) {
    setLastQ(urlQ)
    setQInput(urlQ)
  }

  // Close the mobile drawer when the category changes.
  const pageKey = `${catSlug || ''}/${subSlug || ''}`
  const [lastKey, setLastKey] = useState(pageKey)
  if (pageKey !== lastKey) {
    setLastKey(pageKey)
    setDrawer(false)
  }

  const sort = SORTS.some((s) => s.id === params.get('sort')) ? params.get('sort') : 'featured'
  const types = listOf(params.get('type'))
  const flags = listOf(params.get('flags'))
  const price = params.get('price') || ''
  const min = params.get('min') || ''
  const max = params.get('max') || ''
  const industry = params.get('industry') || ''
  const q = urlQ.trim().toLowerCase()

  const setParam = (patch) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(patch)) {
      if (v === '' || v === null || v === undefined || (Array.isArray(v) && !v.length)) next.delete(k)
      else next.set(k, Array.isArray(v) ? v.join(',') : v)
    }
    setParams(next, { replace: true })
  }
  const toggleIn = (key, list, id) => setParam({ [key]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] })
  const changeView = (v) => {
    setView(v)
    try {
      window.localStorage.setItem('aes-view', v)
    } catch {
      /* ignore */
    }
  }

  const filtersOn = Boolean(q || types.length || flags.length || price || min || max || industry)

  const shown = useMemo(() => {
    if (!products) return []
    const lo = min === '' ? null : Number(min)
    const hi = max === '' ? null : Number(max)
    const list = products.filter((p) => {
      if (cat && p.category !== cat.slug) return false
      if (sub && p.subcategory !== sub.slug) return false
      if (types.length && !types.includes(p.product_type)) return false
      const amount = effectivePrice(p)
      if (price === 'free' && amount > 0) return false
      if (price === 'paid' && amount === 0) return false
      if (lo !== null && amount < lo) return false
      if (hi !== null && amount > hi) return false
      if (industry && !(p.industries || []).includes(industry)) return false
      for (const f of flags) if (!FLAGS.find((x) => x.id === f)?.test(p)) return false
      if (q) {
        const c = getCategory(p.category)
        const hay = [p.title, p.short_description, p.seller_name, c?.name, getSub(c, p.subcategory)?.name, ...(p.tags || [])]
          .join(' ')
          .toLowerCase()
        if (!q.split(/\s+/).every((w) => hay.includes(w))) return false
      }
      return true
    })
    return sortProducts(list, sort)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- list/arrays are derived from the URL string params below
  }, [products, cat, sub, params])

  if (catSlug && (!cat || (subSlug && !sub))) return <NotFound />

  const heading = sub?.name || cat?.name || 'Digital Products Marketplace'
  const description = sub
    ? `Browse ${sub.name.toLowerCase()} in the AE Seller Marketplace: ${cat.short.toLowerCase()}, ready to download or deploy.`
    : cat?.description ||
      'Discover premium digital products, AI tools, business software, automation packages and development resources.'
  const showcase = !cat && !filtersOn && products?.length > 0
  const industryName = INDUSTRIES.find((i) => i.slug === industry)?.name

  const submitSearch = (e) => {
    e.preventDefault()
    setParam({ q: qInput.trim() })
  }

  return (
    <section className="st-page">
      <div className="wrap">
        <div className="st-top">
          <div className="st-title">
            <p className="eyebrow orange">{user?.ready ? (user.seller ? 'Seller marketplace' : 'Buyer marketplace') : 'AE Seller Marketplace'}</p>
            <h1>{heading}</h1>
            <p className="st-lead">{description}</p>
          </div>
          <div className="st-quick">
            <Link to={user ? '/account?tab=listings&new=1' : SIGNUP_TO_LIST} className="btn btn-sm st-add" rel="nofollow">
              <Plus size={17} /> Add listing
            </Link>
            <Link to="/wishlist" className="st-quick-btn" aria-label={`Wishlist, ${shopState.wish.length} items`}>
              <Heart size={18} /> Wishlist<span className="st-count">{shopState.wish.length}</span>
            </Link>
            <Link to="/cart" className="st-quick-btn" aria-label={`Cart, ${shopState.cart.length} items`}>
              <ShoppingCart size={18} /> Cart<span className="st-count">{shopState.cart.length}</span>
            </Link>
          </div>
        </div>

        <form className="st-toolbar" onSubmit={submitSearch} role="search">
          <div className="st-search">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              value={qInput}
              onChange={(e) => setQInput(e.target.value)}
              placeholder="Search products, software, templates and AI tools..."
              aria-label="Search products"
            />
            <button type="submit" className="btn btn-sm">Search</button>
          </div>
          <div className="st-tools">
            <button type="button" className="st-filter-btn" onClick={() => setDrawer(true)} aria-expanded={drawer}>
              <SlidersHorizontal size={16} /> Filters
            </button>
            <label className="st-select">
              <span>Category</span>
              <select
                value={cat ? cat.slug : ''}
                onChange={(e) => {
                  const qs = params.toString()
                  navigate((e.target.value ? categoryPath(e.target.value) : home) + (qs ? `?${qs}` : ''))
                }}
              >
                <option value="">All categories</option>
                {CATALOG.map((c) => (
                  <option key={c.slug} value={c.slug}>{c.name}</option>
                ))}
              </select>
            </label>
            <label className="st-select">
              <span>Sort by</span>
              <select value={sort} onChange={(e) => setParam({ sort: e.target.value === 'featured' ? '' : e.target.value })}>
                {SORTS.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </label>
            <div className="st-viewtoggle" role="group" aria-label="Layout">
              <button type="button" className={view === 'grid' ? 'on' : ''} onClick={() => changeView('grid')} aria-pressed={view === 'grid'} title="Grid view">
                <LayoutGrid size={17} />
              </button>
              <button type="button" className={view === 'list' ? 'on' : ''} onClick={() => changeView('list')} aria-pressed={view === 'list'} title="List view">
                <List size={17} />
              </button>
            </div>
          </div>
        </form>

        <div className="st-layout">
          {drawer && <div className="st-overlay" onClick={() => setDrawer(false)} aria-hidden="true" />}
          <aside className={`st-side${drawer ? ' open' : ''}`} aria-label="Marketplace categories and filters">
            <div className="st-side-head">
              <h2>Explore Marketplace</h2>
              <button type="button" className="st-side-close" onClick={() => setDrawer(false)} aria-label="Close filters">
                <X size={20} />
              </button>
            </div>

            <Group title="Categories" defaultOpen>
              <ul className="st-cats">
                <li>
                  <Link to={`${home}${params.toString() ? `?${params}` : ''}`} className={!cat ? 'on' : ''}>All Products</Link>
                </li>
                {CATALOG.map((c) => (
                  <CategoryItem key={c.slug} c={c} active={cat?.slug === c.slug} sub={sub} search={params.toString()} />
                ))}
              </ul>
            </Group>

            <Group title="Product Type" defaultOpen>
              {PRODUCT_TYPES.map((t) => (
                <label key={t.id} className="st-check">
                  <input type="checkbox" checked={types.includes(t.id)} onChange={() => toggleIn('type', types, t.id)} />
                  {t.name}
                </label>
              ))}
            </Group>

            <Group title="Price" defaultOpen>
              {[
                ['', 'Any price'],
                ['free', 'Free'],
                ['paid', 'Paid'],
              ].map(([v, l]) => (
                <label key={v || 'any'} className="st-check">
                  <input type="radio" name="st-price" checked={price === v} onChange={() => setParam({ price: v })} />
                  {l}
                </label>
              ))}
              <div className="st-range">
                <span>Price range</span>
                <div>
                  <input type="number" min="0" inputMode="decimal" placeholder="Min" value={min} onChange={(e) => setParam({ min: e.target.value })} aria-label="Minimum price" />
                  <span aria-hidden="true">–</span>
                  <input type="number" min="0" inputMode="decimal" placeholder="Max" value={max} onChange={(e) => setParam({ max: e.target.value })} aria-label="Maximum price" />
                </div>
              </div>
            </Group>

            <Group title="Other Filters" defaultOpen>
              {FLAGS.map((f) => (
                <label key={f.id} className="st-check">
                  <input type="checkbox" checked={flags.includes(f.id)} onChange={() => toggleIn('flags', flags, f.id)} />
                  {f.name}
                </label>
              ))}
            </Group>

            <Group title="Industry">
              {[{ slug: '', name: 'All industries' }, ...INDUSTRIES].map((i) => (
                <label key={i.slug || 'all'} className="st-check">
                  <input type="radio" name="st-industry" checked={industry === i.slug} onChange={() => setParam({ industry: i.slug })} />
                  {i.name}
                </label>
              ))}
            </Group>

            {filtersOn && (
              <button type="button" className="btn btn-sm btn-ghost st-clear" onClick={() => setParams(new URLSearchParams(), { replace: true })}>
                Clear all filters
              </button>
            )}
            <Link to={DEVELOPERS_PATH} className="st-side-dev">
              <Users size={16} /> Hire developers & IT services <ArrowRight size={14} />
            </Link>
          </aside>

          <div className="st-main">
            {cat && !sub && (
              <div className="st-chips" aria-label={`${cat.name} subcategories`}>
                {cat.subs.map((s) => (
                  <Link key={s.slug} to={categoryPath(cat.slug, s.slug)}>{s.name}</Link>
                ))}
              </div>
            )}
            {error && <p className="form-error">{error}</p>}

            {products === null ? (
              <div className={`st-grid ${view}`} aria-busy="true">
                {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="st-card st-skel" />)}
              </div>
            ) : showcase ? (
              <>
                {SHOWCASE.map((s) => {
                  const list = sortProducts(products.filter(s.test), s.sort).slice(0, 4)
                  if (!list.length) return null
                  return (
                    <div key={s.id} className="st-section">
                      <div className="st-section-head">
                        <h2>{s.title}</h2>
                        <button type="button" className="st-link" onClick={() => setParam({ sort: s.sort === 'featured' ? '' : s.sort, flags: s.id === 'featured' ? 'featured' : '' })}>
                          View all <ArrowRight size={14} />
                        </button>
                      </div>
                      <div className={`st-grid ${view}`}>
                        {list.map((p) => <ProductCard key={p.id} p={p} state={shopState} view={view} />)}
                      </div>
                    </div>
                  )
                })}
                <div className="st-section">
                  <div className="st-section-head">
                    <h2>All Products</h2>
                    <span className="pt-muted">{products.length} products</span>
                  </div>
                  <div className={`st-grid ${view}`}>
                    {shown.map((p) => <ProductCard key={p.id} p={p} state={shopState} view={view} />)}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="st-result-head">
                  <span>
                    {shown.length} {shown.length === 1 ? 'product' : 'products'}
                    {q && <> for “{urlQ.trim()}”</>}
                    {industryName && <> in {industryName}</>}
                  </span>
                </div>
                {shown.length ? (
                  <div className={`st-grid ${view}`}>
                    {shown.map((p) => <ProductCard key={p.id} p={p} state={shopState} view={view} />)}
                  </div>
                ) : (
                  <Empty any={filtersOn && products.length > 0} filtersOn={filtersOn} clear={() => setParams(new URLSearchParams(), { replace: true })} />
                )}
              </>
            )}

            {!cat && (
              <div className="st-section st-industries">
                <div className="st-section-head">
                  <h2>Explore by Industry</h2>
                  <Link to="/industries" className="st-link">Industries we serve <ArrowRight size={14} /></Link>
                </div>
                <div className="st-ind-grid">
                  {INDUSTRIES.map((i) => {
                    const card = INDUSTRY_CARDS.find((c) => c.h === i.name)
                    const n = (products || []).filter((p) => (p.industries || []).includes(i.slug)).length
                    return (
                      <button
                        key={i.slug}
                        type="button"
                        className={`st-ind${industry === i.slug ? ' on' : ''}`}
                        onClick={() => {
                          setParam({ industry: industry === i.slug ? '' : i.slug })
                          window.scrollTo({ top: 0, behavior: 'smooth' })
                        }}
                      >
                        {card?.img && <img src={card.img} alt="" loading="lazy" />}
                        <span className="st-ind-ov" />
                        <strong>{i.name}</strong>
                        <span>{products === null ? '' : n ? `${n} ${n === 1 ? 'product' : 'products'}` : 'Coming soon'}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

function Group({ title, defaultOpen = false, children }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className={`st-group${open ? ' open' : ''}`}>
      <button type="button" className="st-group-head" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        {title} <ChevronDown size={16} />
      </button>
      {open && <div className="st-group-body">{children}</div>}
    </div>
  )
}

function CategoryItem({ c, active, sub, search }) {
  const [open, setOpen] = useState(active)
  const [wasActive, setWasActive] = useState(active)
  if (active !== wasActive) {
    setWasActive(active)
    if (active) setOpen(true)
  }
  const qs = search ? `?${search}` : ''
  return (
    <li className={open ? 'open' : ''}>
      <div className="st-cat-row">
        <Link to={categoryPath(c.slug) + qs} className={active && !sub ? 'on' : active ? 'in' : ''}>
          <CategoryIcon name={c.icon} size={16} /> {c.name}
        </Link>
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label={`${open ? 'Collapse' : 'Expand'} ${c.name}`}>
          <ChevronDown size={15} />
        </button>
      </div>
      {open && (
        <ul>
          {c.subs.map((s) => (
            <li key={s.slug}>
              <Link to={categoryPath(c.slug, s.slug) + qs} className={active && sub?.slug === s.slug ? 'on' : ''}>{s.name}</Link>
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}

function Empty({ any, filtersOn, clear }) {
  return (
    <div className="st-empty">
      {any ? (
        <>
          <h3>No products match</h3>
          <p>Try another search term or category{filtersOn ? ', or clear the filters' : ''}.</p>
          {filtersOn && <button type="button" className="btn btn-sm" onClick={clear}>Clear filters</button>}
        </>
      ) : (
        <>
          <h3>New products are on the way</h3>
          <p>We're adding templates, software and AI tools to this category. Need something now? Our team can build it for you.</p>
          <div className="st-empty-ctas">
            <Link to="/contact" className="btn btn-sm">Request a product</Link>
            <Link to={DEVELOPERS_PATH} className="btn btn-sm btn-ghost">Hire a developer</Link>
          </div>
        </>
      )}
    </div>
  )
}
