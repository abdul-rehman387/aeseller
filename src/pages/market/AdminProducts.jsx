import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Upload, X } from 'lucide-react'
import { friendlyError } from '../../lib/useAuth'
import { fmtDate } from '../portal/format'
import { CATALOG, INDUSTRIES, PRODUCT_TYPES, getCategory, getSub, imgSrc, priceLabel, productPath, effectivePrice } from './catalog'
import { CategoryIcon } from './ProductCard'
import { removeImage, splitList, uploadImage } from './data'

const STATUS = { draft: 'Draft', published: 'Published', archived: 'Archived' }
const MAX_FILE = 50 * 1024 * 1024

const toSlug = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
const safeFileName = (n) => n.replace(/[^\w.-]+/g, '-').replace(/^-+/, '').slice(0, 120) || 'file'

const blank = {
  id: null, title: '', slug: '', short_description: '', description: '', category: CATALOG[0].slug, subcategory: '',
  product_type: 'download', industries: [], tags: '', price: '', sale_price: '', currency: 'USD', thumbnail_url: '',
  gallery: [], demo_url: '', seller_name: 'AE Seller', featured: false, bestseller: false, status: 'draft', file_name: '',
  delivery_note: '', delivery_link: '',
}

/** Admin panel > Products: add, edit, publish and delete store products. */
export default function AdminProducts({ supabase, user, params, go }) {
  const [rows, setRows] = useState(null)
  const [status, setStatus] = useState(params.get('status') || '')
  const [q, setQ] = useState(params.get('q') || '')
  const [editing, setEditing] = useState(params.get('new') ? { ...blank } : null)
  const editId = params.get('edit')
  const [picked, setPicked] = useState([])
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    let query = supabase.from('products').select('*, delivery:product_delivery(note, link)').order('created_at', { ascending: false }).limit(1000)
    if (status) query = query.eq('status', status)
    const { data, error: e } = await query
    setError(e ? friendlyError(e) : '')
    setRows(data || [])
    setPicked([])
  }, [supabase, status])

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
    if (canDeliver(r) || window.confirm(`"${r.title}" has no file or access link, so buyers would receive nothing. Publish anyway?`)) update(r, { status: 'published' })
  }

  const update = async (row, patch) => {
    const { error: e } = await supabase.from('products').update(patch).eq('id', row.id)
    if (e) return setError(friendlyError(e))
    load()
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
    setEditing({
      ...blank,
      ...row,
      tags: (row.tags || []).join(', '),
      price: row.price ?? '',
      sale_price: row.sale_price ?? '',
      subcategory: row.subcategory || '',
      demo_url: row.demo_url || '',
      thumbnail_url: row.thumbnail_url || '',
      short_description: row.short_description || '',
      description: row.description || '',
      file_name: row.file_name || '',
      delivery_note: d?.note || '',
      delivery_link: d?.link || '',
    })
  }
  // A copy starts as a draft, without images, file or delivery details (those belong to the original).
  const duplicate = (r) =>
    setEditing({
      ...blank,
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
        <button className="btn btn-sm" onClick={() => setEditing({ ...blank })}><Plus size={15} /> Add product</button>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products" aria-label="Search products" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="">All statuses</option>
          {Object.entries(STATUS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <button className="btn btn-sm btn-ghost" onClick={load} title="Refresh">↻</button>
        <Link className="btn btn-sm btn-ghost" to="/marketplace" target="_blank">Open store</Link>
      </div>
      {error && <p className="form-error">{error}</p>}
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
            </>
          )}
        </div>
      )}
      {rows === null ? (
        <p className="pt-muted">Loading…</p>
      ) : shown.length === 0 ? (
        <p className="pt-muted">{rows.length ? 'No products match.' : 'No products yet. Click “Add product” to create the first one.'}</p>
      ) : (
        <ul className="pt-list">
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
                    <span className={`st-st st-st-${r.status}`}>{STATUS[r.status]}</span> · {getSub(cat, r.subcategory)?.name || cat?.name} ·{' '}
                    {priceLabel(effectivePrice(r), r.currency)} · {r.sales_count} sold · {r.view_count} views · {r.rating_count} reviews ·{' '}
                    {r.file_name ? 'file attached' : canDeliver(r) ? 'access details added' : <b className="ds-missing">nothing to deliver</b>} · updated {fmtDate(r.updated_at)}
                  </span>
                </div>
                <div className="mk-row-btns">
                  <button className="btn btn-sm btn-ghost" onClick={() => edit(r)}>Edit</button>
                  <button className="btn btn-sm btn-ghost" onClick={() => duplicate(r)}>Duplicate</button>
                  {r.status !== 'published' ? (
                    <button className="btn btn-sm" onClick={() => publish(r)}>Publish</button>
                  ) : (
                    <button className="btn btn-sm btn-ghost" onClick={() => update(r, { status: 'draft' })}>Unpublish</button>
                  )}
                  <button className="btn btn-sm btn-ghost" onClick={() => remove(r)}>Delete</button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function ProductForm({ supabase, user, initial, onClose }) {
  const [f, setF] = useState(initial)
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.id))
  const cat = getCategory(f.category)

  const on = (e) => {
    const { name, value, type, checked } = e.target
    setF((s) => {
      const next = { ...s, [name]: type === 'checkbox' ? checked : value }
      if (name === 'title' && !slugTouched) next.slug = toSlug(value)
      if (name === 'category') next.subcategory = ''
      return next
    })
    if (name === 'slug') setSlugTouched(true)
  }
  const toggleIndustry = (slug) =>
    setF((s) => ({ ...s, industries: s.industries.includes(slug) ? s.industries.filter((x) => x !== slug) : [...s.industries, slug] }))

  const addImage = async (e, gallery) => {
    const picked = [...(e.target.files || [])]
    e.target.value = ''
    if (!picked.length) return
    setBusy('image')
    setError('')
    try {
      for (const img of picked) {
        const url = await uploadImage(supabase, user.id, img)
        setF((s) => (gallery ? { ...s, gallery: [...s.gallery, url].slice(0, 8) } : { ...s, thumbnail_url: url }))
      }
    } catch (err) {
      setError(friendlyError(err))
    }
    setBusy('')
  }

  const pickFile = (e) => {
    const picked = e.target.files?.[0]
    e.target.value = ''
    if (!picked) return
    if (picked.size > MAX_FILE) return setError('The product file must be 50 MB or smaller. For bigger files, add an access link below instead.')
    setError('')
    setFile(picked)
  }

  const save = async (e) => {
    e.preventDefault()
    setError('')
    const price = Number(f.price || 0)
    const sale = f.sale_price === '' || f.sale_price === null ? null : Number(f.sale_price)
    if (sale !== null && sale >= price) return setError('The discount price must be lower than the regular price.')
    const slug = toSlug(f.slug || f.title)
    if (slug.length < 3) return setError('Please enter a longer product link (at least 3 letters).')
    const delivers = file || f.file_name || f.delivery_link.trim() || f.delivery_note.trim()
    if (f.status === 'published' && !delivers && !window.confirm('This product has no file or access link, so buyers would receive nothing. Publish anyway?')) return
    setBusy('save')
    const row = {
      title: f.title.trim(),
      slug,
      short_description: f.short_description.trim() || null,
      description: f.description.trim() || null,
      category: f.category,
      subcategory: f.subcategory || null,
      product_type: f.product_type,
      industries: f.industries,
      tags: splitList(f.tags).slice(0, 20),
      price,
      sale_price: sale,
      currency: (f.currency || 'USD').trim().toUpperCase(),
      thumbnail_url: f.thumbnail_url || null,
      gallery: f.gallery,
      demo_url: f.demo_url.trim() || null,
      seller_name: f.seller_name.trim() || 'AE Seller',
      featured: f.featured,
      bestseller: f.bestseller,
      status: f.status,
    }
    const res = f.id
      ? await supabase.from('products').update(row).eq('id', f.id).select('id').single()
      : await supabase.from('products').insert(row).select('id').single()
    if (res.error) {
      setBusy('')
      if (/duplicate|unique/i.test(res.error.message)) return setError('Another product already uses that link. Please change it.')
      if (/check constraint/i.test(res.error.message)) return setError('Please check the fields - one of them is too long or invalid.')
      return setError(friendlyError(res.error))
    }
    const id = res.data.id

    // Product file (private bucket, folder = product id).
    if (file) {
      setBusy('file')
      const name = safeFileName(file.name)
      const bucket = supabase.storage.from('product-files')
      const up = await bucket.upload(`${id}/${name}`, file, { upsert: true, contentType: file.type || 'application/octet-stream' })
      if (up.error) {
        setBusy('')
        setF((s) => ({ ...s, id }))
        return setError(`Product saved, but the file upload failed: ${friendlyError(up.error)}`)
      }
      if (f.file_name && f.file_name !== name) await bucket.remove([`${id}/${f.file_name}`])
      await supabase.from('products').update({ file_name: name }).eq('id', id)
    }

    const note = f.delivery_note.trim()
    const link = f.delivery_link.trim()
    const d = note || link
      ? await supabase.from('product_delivery').upsert({ product_id: id, note: note || null, link: link || null, updated_at: new Date().toISOString() })
      : await supabase.from('product_delivery').delete().eq('product_id', id)
    setBusy('')
    if (d.error) return setError(`Product saved, but delivery details failed: ${friendlyError(d.error)}`)
    onClose(true)
  }

  const removeFile = async () => {
    if (!f.id || !f.file_name || !window.confirm('Remove the attached file? Buyers will no longer be able to download it.')) return
    await supabase.storage.from('product-files').remove([`${f.id}/${f.file_name}`])
    await supabase.from('products').update({ file_name: null }).eq('id', f.id)
    setF((s) => ({ ...s, file_name: '' }))
  }

  return (
    <div className="pt-card form-card st-admin-form">
      <div className="pt-toolbar">
        <h2>{f.id ? 'Edit product' : 'Add product'}</h2>
        <button type="button" className="btn btn-sm btn-ghost" onClick={() => onClose(false)}>Back to products</button>
      </div>
      <form onSubmit={save}>
        <div className="pt-two">
          <label className="pt-label">Product name*<input name="title" value={f.title} onChange={on} required minLength={3} maxLength={120} /></label>
          <label className="pt-label">
            Product link*
            <input name="slug" value={f.slug} onChange={on} required maxLength={80} />
            <span className="pt-small pt-muted">aeseller.com/marketplace/product/{toSlug(f.slug) || 'product-name'}</span>
          </label>
        </div>
        <label className="pt-label">Short description (cards and Google)<input name="short_description" value={f.short_description} onChange={on} maxLength={220} /></label>
        <label className="pt-label">Full description<textarea name="description" value={f.description} onChange={on} rows={7} maxLength={10000} placeholder="What's included, features, requirements, licence… Leave a blank line between paragraphs." /></label>

        <div className="pt-three">
          <label className="pt-label">
            Category*
            <select name="category" value={f.category} onChange={on}>
              {CATALOG.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
            </select>
          </label>
          <label className="pt-label">
            Subcategory
            <select name="subcategory" value={f.subcategory} onChange={on}>
              <option value="">-</option>
              {cat?.subs.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
            </select>
          </label>
          <label className="pt-label">
            Product type
            <select name="product_type" value={f.product_type} onChange={on}>
              {PRODUCT_TYPES.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </label>
        </div>

        <fieldset className="st-fieldset">
          <legend>Industries</legend>
          {INDUSTRIES.map((i) => (
            <label key={i.slug} className="pt-check"><input type="checkbox" checked={f.industries.includes(i.slug)} onChange={() => toggleIndustry(i.slug)} /> {i.name}</label>
          ))}
        </fieldset>
        <label className="pt-label">Tags / keywords (comma separated)<input name="tags" value={f.tags} onChange={on} placeholder="pos, restaurant, laravel" /></label>

        <div className="pt-three">
          <label className="pt-label">Regular price (0 = free)<input name="price" type="number" min="0" step="0.01" value={f.price} onChange={on} /></label>
          <label className="pt-label">Discount price<input name="sale_price" type="number" min="0" step="0.01" value={f.sale_price} onChange={on} placeholder="optional" /></label>
          <label className="pt-label">Currency<input name="currency" value={f.currency} onChange={on} maxLength={3} /></label>
        </div>

        <div className="st-img-row">
          <div>
            <span className="pt-label">Thumbnail (JPG/PNG/WebP, 2 MB)</span>
            {f.thumbnail_url ? (
              <div className="st-img-prev">
                <img src={imgSrc(f.thumbnail_url)} alt="" />
                <button type="button" onClick={() => setF((s) => ({ ...s, thumbnail_url: '' }))} aria-label="Remove thumbnail"><X size={14} /></button>
              </div>
            ) : (
              <label className="btn btn-sm btn-ghost st-upload"><Upload size={14} /> Upload<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => addImage(e, false)} hidden /></label>
            )}
          </div>
          <div>
            <span className="pt-label">Gallery (up to 8)</span>
            <div className="st-gallery-edit">
              {f.gallery.map((url) => (
                <div key={url} className="st-img-prev">
                  <img src={url} alt="" />
                  <button type="button" onClick={() => setF((s) => ({ ...s, gallery: s.gallery.filter((x) => x !== url) }))} aria-label="Remove image"><X size={14} /></button>
                </div>
              ))}
              {f.gallery.length < 8 && (
                <label className="btn btn-sm btn-ghost st-upload"><Upload size={14} /> Add<input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={(e) => addImage(e, true)} hidden /></label>
              )}
            </div>
          </div>
        </div>

        <div className="pt-two">
          <label className="pt-label">Live demo / preview URL<input name="demo_url" value={f.demo_url} onChange={on} maxLength={500} /></label>
          <label className="pt-label">Seller name<input name="seller_name" value={f.seller_name} onChange={on} maxLength={80} /></label>
        </div>

        <fieldset className="st-fieldset">
          <legend>Delivery (only buyers see this)</legend>
          <div className="st-file">
            {f.file_name && !file && (
              <span>Attached: <strong>{f.file_name}</strong> <button type="button" className="st-link" onClick={removeFile}>remove</button></span>
            )}
            {file && <span>New file: <strong>{file.name}</strong> ({(file.size / 1048576).toFixed(1)} MB) - uploads when you save</span>}
            <label className="btn btn-sm btn-ghost st-upload"><Upload size={14} /> {f.file_name || file ? 'Replace file' : 'Attach product file'} (max 50 MB)<input type="file" onChange={pickFile} hidden /></label>
          </div>
          <label className="pt-label">Access link (Google Drive, SaaS login, licence portal…)<input name="delivery_link" value={f.delivery_link} onChange={on} maxLength={1000} /></label>
          <label className="pt-label">Instructions / licence key text<textarea name="delivery_note" value={f.delivery_note} onChange={on} rows={3} maxLength={5000} /></label>
        </fieldset>

        <div className="st-flags">
          <label className="pt-check"><input type="checkbox" name="featured" checked={f.featured} onChange={on} /> Featured</label>
          <label className="pt-check"><input type="checkbox" name="bestseller" checked={f.bestseller} onChange={on} /> Best Seller badge</label>
          <label className="pt-label st-inline">
            Status
            <select name="status" value={f.status} onChange={on}>
              {Object.entries(STATUS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
        </div>

        <button className="btn btn-sm" disabled={Boolean(busy)}>
          {busy === 'save' ? 'Saving…' : busy === 'file' ? 'Uploading file…' : busy === 'image' ? 'Uploading image…' : 'Save product'}
        </button>
        {error && <p className="form-error" role="alert">{error}</p>}
      </form>
    </div>
  )
}
