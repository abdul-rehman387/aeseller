import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Heart, ShoppingCart, X, CheckCircle2, MessageCircle, Landmark } from 'lucide-react'
import { getSupabase } from '../../lib/supabase'
import useAuth, { friendlyError } from '../../lib/useAuth'
import { WHATSAPP_HREF } from '../../data/contact'
import { ViewToggle, useView } from '../../components/ViewTools'
import { Loading, PortalShell } from '../portal/ui'
import { PRODUCT_LIST_COLS, effectivePrice, getCategory, imgSrc, priceLabel, productPath } from './catalog'
import { CategoryIcon, Price } from './ProductCard'
import { shop, useShop } from './shop'
import CardPayment, { CardBrands } from './CardPayment'
import { CARD_LIVE } from '../../lib/payments'

/** Loads the published products for a list of ids (keeps the list's order). */
function useProducts(ids, ready) {
  const key = ids.join(',')
  const [rows, setRows] = useState({ key: null, list: [] })
  useEffect(() => {
    if (!ready) return
    let on = true
    const list = key ? key.split(',') : []
    if (!list.length) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- empty list, nothing to fetch
      setRows({ key, list: [] })
      return
    }
    getSupabase()
      .then((supabase) => supabase.from('products').select(PRODUCT_LIST_COLS).in('id', list).eq('status', 'published'))
      .then(({ data }) => {
        if (!on) return
        const byId = new Map((data || []).map((p) => [p.id, p]))
        setRows({ key, list: list.map((id) => byId.get(id)).filter(Boolean) })
      })
      .catch(() => on && setRows({ key, list: [] }))
    return () => {
      on = false
    }
  }, [key, ready])
  return rows.key === key && ready ? rows.list : null
}

function Thumb({ p }) {
  const cat = getCategory(p.category)
  const [failed, setFailed] = useState(false)
  return (
    <Link to={productPath(p.slug)} className="st-line-thumb">
      {p.thumbnail_url && !failed ? <img src={imgSrc(p.thumbnail_url)} alt="" onError={() => setFailed(true)} /> : cat && <CategoryIcon name={cat.icon} size={26} />}
    </Link>
  )
}

function RemoveX({ title, from, onClick }) {
  return <button type="button" className="st-line-x" onClick={onClick} aria-label={`Remove ${title} from ${from}`} title="Remove"><X size={18} /></button>
}

/** /cart: cart + checkout. */
export function Cart() {
  const state = useShop()
  const auth = useAuth()
  const [params] = useSearchParams()
  const items = useProducts(state.cart, state.ready)
  const [typedPhone, setPhone] = useState(null)
  const phone = typedPhone ?? auth.profile?.phone ?? '' // filled in from the account until edited
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(null)

  const totals = useMemo(() => {
    const m = {}
    for (const p of items || []) m[p.currency || 'USD'] = (m[p.currency || 'USD'] || 0) + effectivePrice(p)
    return Object.entries(m)
  }, [items])
  const free = totals.length > 0 && totals.every(([, v]) => v === 0)
  // Card payment: test mode for admins and /cart?demo=1 until the payment company is connected
  // (src/lib/payments.js). Other buyers see it as Coming soon and pay after ordering.
  const cardOn = !free && totals.length === 1 && (CARD_LIVE || auth.isAdmin || params.get('demo') === '1')
  const [picked, setPicked] = useState(null)
  const method = cardOn ? picked ?? 'card' : 'later'

  const remove = (id) => shop.toggleCart(id, false).catch((e) => setError(friendlyError(e)))
  const saveForLater = async (id) => {
    try {
      await shop.toggleWish(id, true)
      await shop.toggleCart(id, false)
    } catch (e) {
      setError(friendlyError(e))
    }
  }

  const checkout = async (e) => {
    e.preventDefault()
    if (!items?.length) return
    setBusy(true)
    setError('')
    const ids = items.map((p) => p.id)
    const { data: orderId, error: err } = await auth.supabase.rpc('place_order', {
      p_product_ids: ids,
      p_phone: phone.trim() || null,
      p_note: note.trim() || null,
    })
    if (err) {
      setBusy(false)
      return setError(friendlyError(err))
    }
    const { data: order } = await auth.supabase.from('orders').select('order_no, status, total, currency').eq('id', orderId).maybeSingle()
    shop.dropFromCart(ids)
    setBusy(false)
    setDone(order || { status: free ? 'completed' : 'pending' })
  }

  if (done) {
    return (
      <PortalShell eyebrow="Marketplace" title={done.status === 'completed' ? 'Your products are ready' : 'Order received'}>
        <div className="pt-card pt-center st-done">
          <CheckCircle2 size={44} className="st-done-icon" />
          {done.status === 'completed' ? (
            <>
              <h2>Thanks! Your download is ready.</h2>
              <p className="pt-muted">Find your files and details under My purchases at any time.</p>
              <Link className="btn" to="/account?tab=purchases">Go to my downloads</Link>
            </>
          ) : (
            <>
              <h2>Order {done.order_no ? `#${done.order_no}` : ''} received</h2>
              <p className="pt-muted">
                Total {priceLabel(done.total, done.currency)}. Our team will contact you shortly by email
                {phone ? ' or WhatsApp' : ''} with payment options. As soon as payment is confirmed,
                your downloads appear under My purchases.
              </p>
              <div className="st-empty-ctas">
                <Link className="btn" to="/account?tab=purchases">View my orders</Link>
                <a className="btn btn-ghost" href={WHATSAPP_HREF} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} /> WhatsApp us</a>
              </div>
            </>
          )}
        </div>
      </PortalShell>
    )
  }

  return (
    <PortalShell eyebrow="Marketplace" title="Your cart" actions={<Link className="btn btn-sm btn-ghost" to="/marketplace">Continue shopping</Link>}>
      {items === null ? (
        <Loading />
      ) : items.length === 0 ? (
        <div className="pt-card pt-center">
          <ShoppingCart size={40} className="st-empty-icon" />
          <h2>Your cart is empty</h2>
          <p className="pt-muted">Browse templates, software, automations and AI tools.</p>
          <Link className="btn" to="/marketplace">Browse the marketplace</Link>
        </div>
      ) : (
        <div className="st-cart">
          <ul className="st-lines">
            {items.map((p) => (
              <li key={p.id} className="st-line">
                <Thumb p={p} />
                <div className="st-line-info">
                  <Link to={productPath(p.slug)}><strong>{p.title}</strong></Link>
                  <span className="pt-small pt-muted">by {p.seller_name || 'AE Seller'}</span>
                  <div className="st-line-btns">
                    <button type="button" onClick={() => saveForLater(p.id)}><Heart size={14} /> Save for later</button>
                  </div>
                </div>
                <Price p={p} />
                <RemoveX title={p.title} from="cart" onClick={() => remove(p.id)} />
              </li>
            ))}
          </ul>

          <div className="st-cart-side">
            <section className="pt-card st-summary" aria-label="Order summary">
              <h2>Order summary</h2>
              <div className="st-sum-row"><span>Items</span><span>{items.length}</span></div>
              {totals.map(([cur, v]) => (
                <div key={cur} className="st-sum-row st-sum-total"><span>Total</span><strong>{priceLabel(v, cur)}</strong></div>
              ))}
              {totals.length > 1 && <p className="form-error">Products in different currencies must be ordered separately.</p>}

              {auth.loading ? null : !auth.user ? (
                <>
                  <p className="pt-muted pt-small">Sign in or create a free account to check out. Your cart is kept.</p>
                  <Link className="btn st-full" to={`/login?next=${encodeURIComponent('/cart')}`}>Sign in to check out</Link>
                  <Link className="btn btn-ghost st-full" to={`/signup?next=${encodeURIComponent('/cart')}`}>Create account</Link>
                  <p className="st-accept pt-small pt-muted"><CardBrands /> Card payments coming soon</p>
                </>
              ) : free ? (
                <form onSubmit={checkout}>
                  <button className="btn st-full" disabled={busy}>{busy ? 'Placing order…' : 'Get free download'}</button>
                </form>
              ) : (
                <>
                  <fieldset className="st-pay">
                    <legend>Payment method</legend>
                    <label className={`st-pay-opt${method === 'card' ? ' on' : ''}${cardOn ? '' : ' off'}`}>
                      <input type="radio" name="st-pay" value="card" checked={method === 'card'} disabled={!cardOn} onChange={() => setPicked('card')} />
                      <span><b>Credit / debit card</b><small>{!cardOn ? 'Coming soon' : CARD_LIVE ? 'Visa and Mastercard' : 'Test mode'}</small></span>
                      <CardBrands />
                    </label>
                    <label className={`st-pay-opt${method === 'later' ? ' on' : ''}`}>
                      <input type="radio" name="st-pay" value="later" checked={method === 'later'} onChange={() => setPicked('later')} />
                      <span><b>Pay after ordering</b><small>Bank transfer, PayPal or WhatsApp</small></span>
                      <Landmark size={20} className="st-pay-ic" />
                    </label>
                  </fieldset>
                  {method === 'card' ? (
                    <CardPayment key={`${totals[0][0]}${totals[0][1]}`} total={totals[0][1]} currency={totals[0][0]} />
                  ) : (
                    <form className="st-later" onSubmit={checkout}>
                      <div className="fld">
                        <label htmlFor="st-phone">WhatsApp / phone (optional)</label>
                        <input id="st-phone" type="tel" maxLength={40} value={phone} placeholder="+1 555 000 0000" onChange={(e) => setPhone(e.target.value)} />
                      </div>
                      <div className="fld">
                        <label htmlFor="st-note">Note (optional)</label>
                        <textarea id="st-note" rows={2} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Preferred payment method, licence details…" />
                      </div>
                      <button className="btn st-full" disabled={busy || totals.length > 1}>{busy ? 'Placing order…' : 'Place order'}</button>
                      <p className="pt-small pt-muted">No payment is taken now. We confirm your order and send payment options (bank transfer, PayPal and more) by email.</p>
                    </form>
                  )}
                </>
              )}
              {error && <p className="form-error">{error}</p>}
            </section>
          </div>
        </div>
      )}
    </PortalShell>
  )
}

/** /wishlist */
export function Wishlist() {
  const state = useShop()
  const items = useProducts(state.wish, state.ready)
  const [view, setView] = useView('wishlist')
  const [error, setError] = useState('')
  const run = (fn) => fn().catch((e) => setError(friendlyError(e)))

  return (
    <PortalShell eyebrow="Marketplace" title="Your wishlist" actions={<><ViewToggle view={view} onChange={setView} /><Link className="btn btn-sm btn-ghost" to="/cart">Cart ({state.cart.length})</Link></>}>
      {error && <p className="form-error">{error}</p>}
      {items === null ? (
        <Loading />
      ) : items.length === 0 ? (
        <div className="pt-card pt-center">
          <Heart size={40} className="st-empty-icon" />
          <h2>No saved products yet</h2>
          <p className="pt-muted">Tap the heart on any product to save it here.</p>
          <Link className="btn" to="/marketplace">Browse the marketplace</Link>
        </div>
      ) : (
        <ul className={`st-lines ${view === 'grid' ? 'st-lines-grid' : 'st-lines-wide'}`}>
          {items.map((p) => (
            <li key={p.id} className="st-line">
              <Thumb p={p} />
              <div className="st-line-info">
                <Link to={productPath(p.slug)}><strong>{p.title}</strong></Link>
                <span className="pt-small pt-muted">{p.short_description}</span>
                <div className="st-line-btns">
                  {state.cart.includes(p.id) ? (
                    <Link to="/cart"><ShoppingCart size={14} /> In cart</Link>
                  ) : (
                    <button type="button" onClick={() => run(() => shop.toggleCart(p.id, true))}><ShoppingCart size={14} /> Add to cart</button>
                  )}
                </div>
              </div>
              <Price p={p} />
              <RemoveX title={p.title} from="wishlist" onClick={() => run(() => shop.toggleWish(p.id, false))} />
            </li>
          ))}
        </ul>
      )}
    </PortalShell>
  )
}
