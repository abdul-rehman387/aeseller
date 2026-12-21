import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, ExternalLink, Star } from 'lucide-react'
import { ViewToggle, useView } from '../../components/ViewTools'
import { friendlyError } from '../../lib/useAuth'
import { fmtDate } from '../portal/format'
import { Loading } from '../portal/ui'
import { ORDER_STATUS, priceLabel, productPath } from './catalog'
import { safeUrl } from './data'

/** Account > My purchases: orders, downloads and delivery details. */
export default function Purchases({ supabase, userId }) {
  const [orders, setOrders] = useState(null)
  const [delivery, setDelivery] = useState({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')
  const [view, setView] = useView('my-purchases')

  const load = useCallback(async () => {
    const { data, error: e } = await supabase
      .from('orders')
      .select('id, order_no, status, total, currency, created_at, completed_at, items:order_items(id, product_id, title, price, currency, product:products(slug, file_name, status, from_seller))')
      .eq('user_id', userId) // an admin can read every order
      .order('created_at', { ascending: false })
      .limit(200)
    if (e) setError(friendlyError(e))
    const list = data || []
    const owned = [...new Set(list.filter((o) => o.status === 'completed').flatMap((o) => o.items.map((i) => i.product_id)).filter(Boolean))]
    if (owned.length) {
      const { data: d } = await supabase.from('product_delivery').select('product_id, note, link').in('product_id', owned)
      setDelivery(Object.fromEntries((d || []).map((r) => [r.product_id, r])))
    }
    setOrders(list)
  }, [supabase, userId])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load() only sets state after awaiting the network
    load()
  }, [load])

  const download = async (item) => {
    setBusy(item.id)
    setError('')
    const path = `${item.product_id}/${item.product.file_name}`
    const { data, error: e } = await supabase.storage.from('product-files').createSignedUrl(path, 120, { download: item.product.file_name })
    setBusy('')
    if (e) return setError(friendlyError(e))
    window.location.assign(data.signedUrl)
  }

  if (orders === null) return <Loading />

  return (
    <div className="pt-card">
      {error && <p className="form-error">{error}</p>}
      {orders.length === 0 ? (
        <div className="pt-center">
          <h2>No purchases yet</h2>
          <p className="pt-muted">Products you buy or download for free appear here.</p>
          <Link className="btn" to="/marketplace">Browse the marketplace</Link>
        </div>
      ) : (
        <>
        <div className="mk-section-head"><h2>My orders</h2><ViewToggle view={view} onChange={setView} /></div>
        <ul className={`pt-list st-orders${view === 'grid' ? ' vt-grid wide' : ''}`}>
          {orders.map((o) => (
            <li key={o.id}>
              <div className="st-order-head">
                <strong>Order #{o.order_no}</strong>
                <span className={`pt-badge st-os-${o.status}`}>{ORDER_STATUS[o.status]}</span>
                <span className="pt-small pt-muted">{fmtDate(o.created_at)} · {priceLabel(o.total, o.currency)}</span>
              </div>
              {o.status === 'pending' && (
                <p className="pt-small pt-muted">We'll email you payment options. Downloads unlock as soon as payment is confirmed.</p>
              )}
              <ul className="st-order-items">
                {o.items.map((i) => {
                  const d = delivery[i.product_id]
                  const link = safeUrl(d?.link)
                  // A seller's new version has to be checked before buyers can download it.
                  const checking = i.product?.from_seller && !['published', 'archived'].includes(i.product.status)
                  return (
                    <li key={i.id}>
                      <div className="st-order-line">
                        {i.product ? <Link to={productPath(i.product.slug)}>{i.title}</Link> : <span>{i.title}</span>}
                        <span className="pt-muted">{priceLabel(i.price, i.currency)}</span>
                      </div>
                      {o.status === 'completed' && (
                        <div className="st-deliver">
                          {i.product?.file_name && !checking && (
                            <button type="button" className="btn btn-sm" onClick={() => download(i)} disabled={busy === i.id}>
                              <Download size={15} /> {busy === i.id ? 'Preparing…' : `Download ${i.product.file_name}`}
                            </button>
                          )}
                          {link && (
                            <a className="btn btn-sm btn-ghost" href={link} target="_blank" rel="noopener noreferrer">
                              <ExternalLink size={15} /> Open access link
                            </a>
                          )}
                          {i.product && (
                            <Link className="btn btn-sm btn-ghost" to={`${productPath(i.product.slug)}#reviews`}>
                              <Star size={15} /> Review
                            </Link>
                          )}
                          {d?.note && <p className="st-note">{d.note}</p>}
                          {checking && <p className="pt-small pt-muted">The seller is updating this product. Your download comes back as soon as we have checked the new version.</p>}
                          {!checking && !i.product?.file_name && !link && !d?.note && (
                            <p className="pt-small pt-muted">Our team will send your access details by email.</p>
                          )}
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            </li>
          ))}
        </ul>
        </>
      )}
    </div>
  )
}
