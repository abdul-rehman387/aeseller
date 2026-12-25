import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Archive, Copy, Download, ExternalLink, EyeOff, Pencil, Plus, Star, StarOff, Trash2, UserRoundCog, X } from 'lucide-react'
import { Kebab, ViewToggle, useView } from '../../components/ViewTools'
import { friendlyError } from '../../lib/useAuth'
import { fmtDate } from '../portal/format'
import { Loading } from '../portal/ui'
import { getCategory, getSub, imgSrc, priceLabel, productPath, effectivePrice } from './catalog'
import { CategoryIcon } from './ProductCard'
import { removeImage } from './data'
import ProductForm from './ProductForm'
import TransferModal from './TransferModal'
import { PRODUCT_STATUS, blankProduct, discountOf, toForm, toSlug } from './productRow'

/** Admin panel > Products: add, edit, publish and delete store products. */
export default function AdminProducts({ supabase, user, params, go, onChanged }) {
  const [rows, setRows] = useState(null)
  const [status, setStatus] = useState(params.get('status') || '')
  const [q, setQ] = useState(params.get('q') || '')
  const [editing, setEditing] = useState(params.get('new') ? { ...blankProduct } : null)
  const editId = params.get('edit')
  const [view, setView] = useView('admin-products')
  const [picked, setPicked] = useState([])
  const [error, setError] = useState('')
  const [moving, setMoving] = useState(null)
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    let query = supabase.from('products').select('*, delivery:product_delivery(note, link)').order('created_at', { ascending: false }).limit(1000)
    if (status) query = query.eq('status', status)
    const { data, error: e } = await query
    setError(e ? friendlyError(e) : '')
    setRows(data || [])
    setPicked([])
    onChanged?.()
  }, [supabase, status, onChanged])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load() only sets state after awaiting the network
    load()
  }, [load])

  const canDeliver = (r) => Boolean(r.file_name || r.delivery?.note || r.delivery?.link)
  const bulk = async (patch) => {
    const missing = patch.status === 'published' ? rows.filter((r) => picked.includes(r.id) && !canDeliver(r)).length : 0
    if (missing && !window.confirm(`${missing} of these products ${missing === 1 ? 'has' : 'have'} no file or access link, so buyers would receive nothing. Publish anyway?`)) return
    const { error: e } = await supabase.from('products').update(patch).in('id', picked)
    if (e) return setError(friendlyError(e))
    load()
  }
  const publish = (r) => {
    if (canDeliver(r) || window.confirm(`"${r.title}" has no file or access link, so buyers would receive nothing. Publish anyway?`)) update(r, { status: 'published', review_note: null })
  }
  const reject = (r) => {
    const note = window.prompt(`Why is "${r.title}" not approved? The seller sees this note (optional).`, '')
    if (note !== null) update(r, { status: 'rejected', review_note: note.trim().slice(0, 500) || null })
  }
  const getFile = async (r) => {
    const { data, error: e } = await supabase.storage.from('product-files').createSignedUrl(`${r.id}/${r.file_name}`, 120, { download: r.file_name })
    if (e) return setError(friendlyError(e))
    window.location.assign(data.signedUrl)
  }

  const update = async (row, patch) => {
    let query = supabase.from('products').update(patch).eq('id', row.id)
    // Approve exactly what is on screen: if the seller changed it meanwhile, nothing is updated.
    if (row.status === 'pending') query = query.eq('updated_at', row.updated_at)
    const { data, error: e } = await query.select('id')
    if (e) return setError(friendlyError(e))
    await load()
    if (!data?.length) setError(`"${row.title}" was changed while this list was open. Please look at it again.`)
  }
  const remove = async (row) => {
    if (!window.confirm(`Delete "${row.title}"? Orders keep their history, but the product and its file are removed.`)) return
    if (row.file_name) await supabase.storage.from('product-files').remove([`${row.id}/${row.file_name}`])
    for (const url of [row.thumbnail_url, ...(row.gallery || [])]) await removeImage(supabase, url)
    const { error: e } = await supabase.from('products').delete().eq('id', row.id)
    if (e) return setError(friendlyError(e))
    load()
  }
  const edit = async (row) => {
    const { data: d } = await supabase.from('product_delivery').select('note, link').eq('product_id', row.id).maybeSingle()
    setEditing(toForm(row, d))
  }
  // A copy starts as a draft, without images, file or delivery details (those belong to the original).
  const duplicate = (r) =>
    setEditing({
      ...blankProduct,
      title: `${r.title.slice(0, 113)} (copy)`,
      slug: toSlug(`${r.slug.slice(0, 75)}-copy`),
      short_description: r.short_description || '',
      description: r.description || '',
      category: r.category,
      subcategory: r.subcategory || '',
      product_type: r.product_type,
      industries: r.industries || [],
      tags: (r.tags || []).join(', '),
      price: r.price ?? '',
      sale_price: r.sale_price ?? '',
      discount: discountOf(r.price, r.sale_price),
      currency: r.currency,
      seller_name: r.seller_name,
    })

  // Opened from a link such as /admin?tab=products&edit=<id>.
  useEffect(() => {
    if (!editId) return
    supabase
      .from('products')
      .select('*')
      .eq('id', editId)
      .maybeSingle()
      .then(({ data }) => (data ? edit(data) : setError('This product no longer exists.')))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per link
  }, [editId])

  if (editing) {
    return (
      <ProductForm
        supabase={supabase}
        user={user}
        key={editing.id || editing.slug}
        initial={editing}
        onClose={(changed) => {
          if (params.get('new') || editId) return go('products')
          setEditing(null)
          if (changed) load()
        }}
      />
    )
  }

  const term = q.trim().toLowerCase()
  const shown = (rows || []).filter((r) => !term || [r.title, r.slug, r.category, r.subcategory, ...(r.tags || [])].join(' ').toLowerCase().includes(term))

  return (
    <div className="pt-card">
      <div className="pt-toolbar">
        <button className="btn btn-sm" onClick={() => setEditing({ ...blankProduct })}><Plus size={15} /> Add product</button>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products" aria-label="Search products" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="">All statuses</option>
          {Object.entries(PRODUCT_STATUS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <button className="btn btn-sm btn-ghost" onClick={load} title="Refresh">↻</button>
        <ViewToggle view={view} onChange={setView} />
        <Link className="btn btn-sm btn-ghost" to="/marketplace" target="_blank">Open store</Link>
      </div>
      {error && <p className="form-error">{error}</p>}
      {notice && <p className="pt-small" role="status">{notice}</p>}
      {moving && (
        <TransferModal
          supabase={supabase}
          products={moving}
          onClose={() => setMoving(null)}
          onDone={(n, name) => {
            setMoving(null)
            setNotice(n ? `Moved ${n === 1 ? '1 product' : `${n} products`} to ${name}.` : `Nothing to move: ${name} already owns ${moving.length === 1 ? 'it' : 'them'}.`)
            load()
          }}
        />
      )}
      {shown.length > 0 && (
        <div className="ds-bulk">
          <label className="st-check">
            <input type="checkbox" checked={shown.every((r) => picked.includes(r.id))} onChange={(e) => setPicked(e.target.checked ? shown.map((r) => r.id) : [])} />
            {picked.length ? `${picked.length} selected` : 'Select all'}
          </label>
          {picked.length > 0 && (
            <>
              <button className="btn btn-sm" onClick={() => bulk({ status: 'published' })}>Publish</button>
              <button className="btn btn-sm btn-ghost" onClick={() => bulk({ status: 'draft' })}>Unpublish</button>
              <button className="btn btn-sm btn-ghost" onClick={() => bulk({ featured: true })}>Feature</button>
              <button className="btn btn-sm btn-ghost" onClick={() => bulk({ featured: false })}>Unfeature</button>
              <button className="btn btn-sm btn-ghost" onClick={() => bulk({ status: 'archived' })}>Archive</button>
              <button className="btn btn-sm btn-ghost" onClick={() => setMoving(rows.filter((r) => picked.includes(r.id)))}>Move to seller</button>
            </>
          )}
        </div>
      )}
      {rows === null ? (
        <Loading />
      ) : shown.length === 0 ? (
        <p className="pt-muted">{rows.length ? 'No products match.' : status ? 'No products in this list.' : 'No products yet. Click “Add product” to create the first one.'}</p>
      ) : (
        <ul className={`pt-list${view === 'grid' ? ' vt-grid' : ''}`}>
          {shown.map((r) => {
            const cat = getCategory(r.category)
            return (
              <li key={r.id} className="st-admin-row">
                <input type="checkbox" className="ds-pick" checked={picked.includes(r.id)} onChange={() => setPicked((s) => (s.includes(r.id) ? s.filter((x) => x !== r.id) : [...s, r.id]))} aria-label={`Select ${r.title}`} />
                <span className="st-line-thumb">
                  {r.thumbnail_url ? <img src={imgSrc(r.thumbnail_url)} alt="" loading="lazy" /> : cat && <CategoryIcon name={cat.icon} size={22} />}
                </span>
                <div className="st-admin-info">
                  <strong>
                    {r.status === 'published' ? <Link to={productPath(r.slug)} target="_blank">{r.title}</Link> : r.title}
                    {r.featured && <span className="mk-featured">Featured</span>}
                    {r.bestseller && <span className="mk-featured alt">Best Seller</span>}
                  </strong>
                  <span className="pt-small pt-muted">
                    <span className={`st-st st-st-${r.status}`}>{PRODUCT_STATUS[r.status]}</span> · {getSub(cat, r.subcategory)?.name || cat?.name} ·{' '}
                    {priceLabel(effectivePrice(r), r.currency)} · by {r.seller_name} · {r.sales_count} sold · {r.view_count} views · {r.rating_count} reviews ·{' '}
                    {r.file_name ? 'file attached' : canDeliver(r) ? 'access details added' : <b className="ds-missing">nothing to deliver</b>} · updated {fmtDate(r.updated_at)}
                  </span>
                  {r.status === 'rejected' && r.review_note && <span className="pt-small">Your note: {r.review_note}</span>}
                </div>
                <div className="mk-row-btns">
                  {r.status !== 'published' && <button className="btn btn-sm" onClick={() => publish(r)}>{r.status === 'pending' ? 'Approve' : 'Publish'}</button>}
                  <button className={`btn btn-sm btn-ghost${r.status === 'published' ? '' : ' vt-hide-sm'}`} onClick={() => edit(r)}>{r.status === 'pending' ? 'View' : 'Edit'}</button>
                  <Kebab
                    label={`Actions for ${r.title}`}
                    items={[
                      { icon: Pencil, label: r.status === 'pending' ? 'View details' : 'Edit', onClick: () => edit(r) },
                      r.status === 'published' && { icon: ExternalLink, label: 'View in store', to: productPath(r.slug) },
                      r.file_name && { icon: Download, label: 'Get file', onClick: () => getFile(r) },
                      !r.from_seller && { icon: Copy, label: 'Duplicate', onClick: () => duplicate(r) },
                      { icon: UserRoundCog, label: 'Move to another seller', onClick: () => setMoving([r]) },
                      { icon: r.featured ? StarOff : Star, label: r.featured ? 'Unfeature' : 'Feature', onClick: () => update(r, { featured: !r.featured }) },
                      r.status === 'published' && { icon: EyeOff, label: 'Unpublish', onClick: () => update(r, { status: 'draft' }) },
                      ['published', 'draft'].includes(r.status) && { icon: Archive, label: 'Archive', onClick: () => update(r, { status: 'archived' }) },
                      r.status === 'pending' && { icon: X, label: 'Reject', tone: 'bad', onClick: () => reject(r) },
                      { icon: Trash2, label: 'Delete', tone: 'bad', onClick: () => remove(r) },
                    ]}
                  />
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
