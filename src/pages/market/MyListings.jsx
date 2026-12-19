import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Pause, Pencil, Play, Plus, Trash2 } from 'lucide-react'
import { friendlyError } from '../../lib/useAuth'
import { fmtDate } from '../portal/format'
import { Loading } from '../portal/ui'
import { IconBtn } from '../portal/dash/DashShell'
import { fetchAll, useLoad } from '../portal/dash/data'
import { ORDER_STATUS, effectivePrice, getCategory, getSub, imgSrc, priceLabel, productPath } from './catalog'
import { CategoryIcon } from './ProductCard'
import ProductForm from './ProductForm'
import { blankProduct, toForm } from './productRow'
import { StartSelling } from './SellerDashboard'
import { removeImage } from './data'

const STATUS = {
  draft: ['Draft', 'Only you can see it. Open it and send it for checking.', 'off'],
  pending: ['Waiting for admin check', 'We check every product before it goes on sale.', 'pending'],
  published: ['Live', '', 'approved'],
  rejected: ['Not approved', '', 'rejected'],
  archived: ['Paused', 'Not for sale. Earlier buyers keep their downloads.', 'off'],
}

async function loadMine(supabase) {
  const { data } = await supabase.auth.getSession()
  const id = data.session?.user.id
  const [seller, products, sales] = await Promise.all([
    supabase.from('seller_profiles').select('slug, display_name, status').eq('id', id).maybeSingle(),
    fetchAll(() => supabase.from('products').select('*').eq('seller_id', id).order('created_at', { ascending: false }).order('id')),
    supabase.rpc('my_sales'),
  ])
  if (seller.error) throw seller.error
  if (sales.error) throw sales.error
  return { seller: seller.data, products, sales: sales.data || [] }
}

/** Account > My listings: a seller's own digital products and what they sold. */
export default function MyListings({ supabase, user, profile, params, go }) {
  const { data, error: loadError, reload } = useLoad(supabase, loadMine)
  const [editing, setEditing] = useState(null)
  const [error, setError] = useState('')
  const adding = Boolean(params.get('new'))

  if (!data) return loadError ? <p className="form-error">{loadError}</p> : <Loading />
  const { seller, products, sales } = data
  if (!seller) return <StartSelling supabase={supabase} profile={profile} onDone={reload} />
  if (seller.status !== 'approved') {
    return (
      <div className="pt-card">
        <h2>Listings are paused</h2>
        <p className="pt-muted">
          Your seller profile is not live at the moment, so your products are not for sale. Please{' '}
          <button type="button" className="pt-link" onClick={() => go('messages')}>message us</button>.
        </p>
      </div>
    )
  }

  if (editing || adding) {
    const initial = editing || blankProduct
    return (
      <ProductForm
        key={initial.id || 'new'}
        seller
        supabase={supabase}
        user={user}
        initial={initial}
        onClose={() => {
          setEditing(null)
          if (adding) go('listings')
          reload()
        }}
      />
    )
  }

  const run = async (query) => {
    setError('')
    const { error: e } = await query
    if (e) setError(friendlyError(e))
    reload()
  }
  const setStatus = (p, status) => run(supabase.from('products').update({ status }).eq('id', p.id))
  const edit = async (p) => {
    const { data: d, error: e } = await supabase.from('product_delivery').select('note, link').eq('product_id', p.id).maybeSingle()
    if (e) return setError(friendlyError(e))
    setEditing(toForm(p, d))
  }
  const remove = async (p) => {
    if (!window.confirm(`Delete "${p.title}"? This cannot be undone.`)) return
    // Files can only be removed from a draft, and only while the product still exists.
    if (p.file_name) {
      if (!['draft', 'rejected'].includes(p.status)) await supabase.from('products').update({ status: 'draft' }).eq('id', p.id)
      await supabase.storage.from('product-files').remove([`${p.id}/${p.file_name}`])
    }
    for (const url of [p.thumbnail_url, ...(p.gallery || [])]) await removeImage(supabase, url).catch(() => {})
    run(supabase.from('products').delete().eq('id', p.id))
  }
  const ordered = (id) => sales.some((s) => s.product_id === id)
  const count = (s) => products.filter((p) => p.status === s).length

  return (
    <>
      <div className="pt-card">
        <div className="mk-section-head">
          <h2>My digital products</h2>
          <button type="button" className="btn btn-sm" onClick={() => go('listings', { new: '1' })}><Plus size={15} /> Add listing</button>
        </div>
        <p className="pt-muted pt-small">{count('published')} live · {count('pending')} waiting for check · {count('draft')} drafts</p>
        {(error || loadError) && <p className="form-error" role="alert">{error || loadError}</p>}
        {products.length === 0 ? (
          <p className="pt-muted" style={{ marginTop: 12 }}>
            No products yet. Add a template, guide, script or other digital file. It goes on sale after our team checks it.
          </p>
        ) : (
          <ul className="pt-list">
            {products.map((p) => {
              const cat = getCategory(p.category)
              const [label, hint, tone] = STATUS[p.status]
              return (
                <li key={p.id} className="st-admin-row">
                  <span className="st-line-thumb">
                    {p.thumbnail_url ? <img src={imgSrc(p.thumbnail_url)} alt="" loading="lazy" /> : cat && <CategoryIcon name={cat.icon} size={22} />}
                  </span>
                  <div className="st-admin-info">
                    <strong>{p.status === 'published' ? <Link to={productPath(p.slug)}>{p.title}</Link> : p.title}</strong>
                    <span className="pt-small pt-muted">
                      {getSub(cat, p.subcategory)?.name || cat?.name} · {priceLabel(effectivePrice(p), p.currency)} · {p.sales_count} sold · {p.view_count} views
                    </span>
                    <div className="mk-post-state">
                      <span className={`pt-badge mk-post-${tone}`}>{label}</span>
                      {p.status === 'rejected' ? (
                        <span className="pt-small mk-post-note">{p.review_note || 'Please improve it.'} Edit it to send it again.</span>
                      ) : (
                        hint && <span className="pt-small pt-muted">{hint}</span>
                      )}
                    </div>
                  </div>
                  <div className="mk-row-btns">
                    <IconBtn icon={Pencil} label={`Edit ${p.title}`} onClick={() => edit(p)} />
                    {p.status === 'published' && <IconBtn icon={Pause} label={`Pause ${p.title}`} onClick={() => setStatus(p, 'archived')} />}
                    {p.status === 'archived' && <IconBtn icon={Play} tone="good" label={`Put ${p.title} back on sale`} onClick={() => setStatus(p, 'published')} />}
                    {!ordered(p.id) && <IconBtn icon={Trash2} tone="bad" label={`Delete ${p.title}`} onClick={() => remove(p)} />}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <div className="pt-card">
        <h2>My sales</h2>
        <p className="pt-muted pt-small">
          Buyers pay AE Seller. Once a payment is confirmed the order shows as completed, and our team contacts you about your payout.
        </p>
        {sales.length === 0 ? (
          <p className="pt-muted" style={{ marginTop: 12 }}>No sales yet.</p>
        ) : (
          <ul className="pt-list">
            {sales.map((s, i) => (
              <li key={`${s.order_no}-${i}`} className="mk-item-row">
                <div><strong>{s.title}</strong> <span className="pt-small pt-muted">#{s.order_no} · {fmtDate(s.created_at)}</span></div>
                <div className="mk-row-btns">
                  <span>{priceLabel(s.price, s.currency)}</span>
                  <span className={`pt-badge st-os-${s.status}`}>{ORDER_STATUS[s.status]}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}
