import { useState } from 'react'
import { Upload, X } from 'lucide-react'
import { friendlyError } from '../../lib/useAuth'
import { CATALOG, INDUSTRIES, PRODUCT_TYPES, getCategory, imgSrc, priceLabel } from './catalog'
import { splitList, uploadImage } from './data'
import { PRODUCT_STATUS, formPrices, toSlug } from './productRow'

const MAX_FILE = 50 * 1024 * 1024
const safeFileName = (n) => n.replace(/[^\w.-]+/g, '-').replace(/^-+/, '').slice(0, 120) || 'file'
const OFFLINE_NOTE = 'This change needs a new check, so the product is off sale until our team approves it. Continue?'

/** Add / edit form. `seller`: a seller's own listing, saved as a draft or sent for checking. */
export default function ProductForm({ supabase, user, initial, onClose, seller = false }) {
  const [f, setF] = useState(initial)
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.id))
  const cat = getCategory(f.category)
  const prices = formPrices(f, initial)
  const pricesCurrency = (f.currency || 'USD').trim().toUpperCase()
  // A seller's checked listing: anything but a price change takes it off sale for a new check.
  const checked = seller && ['published', 'archived'].includes(f.status)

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
    const { price, sale } = prices
    if (prices.error) return setError(prices.error)
    const slug = toSlug(f.slug || f.title)
    if (slug.length < 3) return setError('Please enter a longer product link (at least 3 letters).')
    const send = seller && e.nativeEvent.submitter?.value !== 'draft'
    const delivers = file || f.file_name || f.delivery_link.trim() || f.delivery_note.trim()
    if (send && !delivers) return setError('Please attach the product file, or add an access link or instructions, so buyers receive something.')
    if (!seller && f.status === 'published' && !delivers && !window.confirm('This product has no file or access link, so buyers would receive nothing. Publish anyway?')) return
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
      ...(seller
        ? { seller_id: user.id, status: 'draft' } // files can only be replaced on a draft
        : { seller_name: f.seller_name.trim() || 'AE Seller', featured: f.featured, bestseller: f.bestseller, status: f.status }),
    }
    if (checked) {
      const content = (v) => JSON.stringify({ ...v, price: 0, sale_price: 0, discount: 0, currency: '' })
      if (!file && content(f) === content(initial)) {
        const { error: e2 } = await supabase.from('products').update({ price: row.price, sale_price: row.sale_price, currency: row.currency }).eq('id', f.id)
        setBusy('')
        return e2 ? setError(friendlyError(e2)) : onClose(true)
      }
      if (!window.confirm(OFFLINE_NOTE)) return setBusy('')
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
    if (seller) setF((s) => ({ ...s, id, status: 'draft' }))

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
      const named = await supabase.from('products').update({ file_name: name, ...(seller && { status: 'draft' }) }).eq('id', id)
      if (named.error) {
        setBusy('')
        return setError(friendlyError(named.error))
      }
    }

    const note = f.delivery_note.trim()
    const link = f.delivery_link.trim()
    const d = note || link
      ? await supabase.from('product_delivery').upsert({ product_id: id, note: note || null, link: link || null, updated_at: new Date().toISOString() })
      : await supabase.from('product_delivery').delete().eq('product_id', id)
    if (d.error) {
      setBusy('')
      return setError(`Product saved, but delivery details failed: ${friendlyError(d.error)}`)
    }
    const sent = send ? await supabase.from('products').update({ status: 'pending' }).eq('id', id) : {}
    setBusy('')
    if (sent.error) return setError(`Saved as a draft, but sending it failed: ${friendlyError(sent.error)}`)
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
        <h2>{seller ? (initial.id ? 'Edit listing' : 'Add a digital product') : f.id ? 'Edit product' : 'Add product'}</h2>
        <button type="button" className="btn btn-sm btn-ghost" onClick={() => onClose(false)}>{seller ? 'Back to my listings' : 'Back to products'}</button>
      </div>
      {seller && initial.status === 'rejected' && <p className="pt-warn">Not approved: {initial.review_note || 'please improve it.'} Change it and send it again.</p>}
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
          <label className="pt-label">Discount % (optional)<input name="discount" type="number" min="0" step="any" value={f.discount} onChange={on} placeholder="e.g. 20" /></label>
          <label className="pt-label">Currency<input name="currency" value={f.currency} onChange={on} maxLength={3} /></label>
        </div>
        <p className={`st-pays${prices.error ? ' bad' : ''}`} role="status">
          {prices.error || (f.price === '' ? 'Enter a price to see what buyers pay.' : (
            <>
              Buyers pay <strong>{priceLabel(prices.sale ?? prices.price, pricesCurrency)}</strong>
              {prices.sale !== null && <> instead of {priceLabel(prices.price, pricesCurrency)} (they save {priceLabel(prices.price - prices.sale, pricesCurrency)})</>}
            </>
          ))}
        </p>

        <div className="st-img-row">
          <div>
            <span className="pt-label">Thumbnail (JPG/PNG/WebP, 12 MB)</span>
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
          {!seller && <label className="pt-label">Seller name<input name="seller_name" value={f.seller_name} onChange={on} maxLength={80} /></label>}
        </div>

        <fieldset className="st-fieldset">
          <legend>Delivery (only buyers see this)</legend>
          <div className="st-file">
            {f.file_name && !file && (
              <span>Attached: <strong>{f.file_name}</strong> {!seller && <button type="button" className="st-link" onClick={removeFile}>remove</button>}</span>
            )}
            {file && <span>New file: <strong>{file.name}</strong> ({(file.size / 1048576).toFixed(1)} MB) - uploads when you save</span>}
            <label className="btn btn-sm btn-ghost st-upload"><Upload size={14} /> {f.file_name || file ? 'Replace file' : 'Attach product file'} (max 50 MB)<input type="file" onChange={pickFile} hidden /></label>
          </div>
          <label className="pt-label">Access link (Google Drive, SaaS login, licence portal…)<input name="delivery_link" value={f.delivery_link} onChange={on} maxLength={1000} /></label>
          <label className="pt-label">Instructions / licence key text<textarea name="delivery_note" value={f.delivery_note} onChange={on} rows={3} maxLength={5000} /></label>
        </fieldset>

        {!seller && <div className="st-flags">
          <label className="pt-check"><input type="checkbox" name="featured" checked={f.featured} onChange={on} /> Featured</label>
          <label className="pt-check"><input type="checkbox" name="bestseller" checked={f.bestseller} onChange={on} /> Best Seller badge</label>
          <label className="pt-label st-inline">
            Status
            <select name="status" value={f.status} onChange={on}>
              {Object.entries(PRODUCT_STATUS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
        </div>}

        {seller && <p className="pt-small pt-muted">Only list work you made or have the right to sell. Our team checks every product before it goes on sale. A price change alone needs no new check.</p>}
        <div className="mk-row-btns">
        <button className="btn btn-sm" disabled={Boolean(busy)} value="send">
          {busy === 'save' ? 'Saving…' : busy === 'file' ? 'Uploading file…' : busy === 'image' ? 'Uploading image…' : !seller ? 'Save product' : checked ? 'Save changes' : 'Send for checking'}
        </button>
        {seller && !checked && <button className="btn btn-sm btn-ghost" disabled={Boolean(busy)} value="draft">Save draft</button>}
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
      </form>
    </div>
  )
}
