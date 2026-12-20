import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { friendlyError } from '../../lib/useAuth'
import { ExternalLink, Eye, EyeOff, Pencil, Trash2 } from 'lucide-react'
import { Kebab, ViewToggle, useView } from '../../components/ViewTools'
import { CATEGORIES, POST_STATUS, SELLER_STATUS, money, removeImage, safeUrl, sellerPath, slugify, splitList, uploadImage } from './data'
import SellerDetails from './SellerDetails'

/** "Seller profile" tab in /account: profile, contact details, portfolio and services. */
export default function SellerDashboard({ supabase, user, profile }) {
  const [seller, setSeller] = useState(undefined) // undefined = loading, null = not a seller yet
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const { data, error: e } = await supabase.from('seller_profiles').select('*').eq('id', user.id).maybeSingle()
    if (e) setError(friendlyError(e))
    setSeller(data ?? null)
  }, [supabase, user.id])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load() only sets state after awaiting the network
    load()
  }, [load])

  // Edit links on the public profile point at one section, e.g. /account?tab=seller#education
  const ready = Boolean(seller)
  useEffect(() => {
    const id = window.location.hash.slice(1)
    if (!ready || !id) return
    const t = setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }), 150)
    return () => clearTimeout(t)
  }, [ready])

  if (seller === undefined) return <p className="pt-muted pt-pad">Loading…</p>

  return (
    <>
      {error && <p className="form-error">{error}</p>}
      {seller && (
        <div className={`pt-card mk-status mk-status-${seller.status}`}>
          <div>
            <strong>Status: {SELLER_STATUS[seller.status]}</strong>
            <p className="pt-small pt-muted">
              {seller.status === 'approved'
                ? 'Buyers can find you on the marketplace. Each service and project you add goes live after our team checks it.'
                : 'Contact AE Seller if you have questions.'}
            </p>
          </div>
          <Link className="btn btn-sm btn-ghost" to={sellerPath(seller.slug)}>View my public page</Link>
        </div>
      )}
      {!seller && <StartSelling supabase={supabase} profile={profile} onDone={load} />}
      {seller && <ProfileEditor supabase={supabase} user={user} seller={seller} onSaved={load} />}
      {seller && (
        <>
          <ContactEditor supabase={supabase} user={user} profile={profile} />
          <ServicesEditor supabase={supabase} user={user} />
          <PortfolioEditor supabase={supabase} user={user} />
          <SellerDetails supabase={supabase} seller={seller} onSaved={load} />
        </>
      )}
    </>
  )
}

/** One click: the database creates a live profile from the account's own details. */
export function StartSelling({ supabase, profile, onDone }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const start = async () => {
    setBusy(true)
    setError('')
    const { error: e } = await supabase.rpc('become_seller')
    if (e) {
      setBusy(false)
      return setError(friendlyError(e))
    }
    onDone()
  }
  return (
    <div className="pt-card">
      <h2>Start selling</h2>
      <p className="pt-muted">
        We fill in your seller profile from your account{profile?.full_name ? ` (${profile.full_name})` : ''} and it goes live right away.
        Your email and phone are shown to signed-in users only, and you can edit or remove them. Services and projects you
        add go live after our team checks them.
      </p>
      <div className="ds-btns"><button type="button" className="btn" onClick={start} disabled={busy}>{busy ? 'Creating…' : 'Create my seller profile'}</button></div>
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  )
}

/** Review state of a service or project, with the admin's note when it was not approved. */
function PostStatus({ post }) {
  return (
    <>
      <span className={`pt-badge mk-post-${post.status}`}>{POST_STATUS[post.status]}</span>
      {post.status === 'rejected' && <span className="pt-small mk-post-note">{post.review_note || 'Please improve it.'} Edit it to send it again.</span>}
    </>
  )
}

function ImageInput({ supabase, user, value, onChange, label }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const pick = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy(true)
    setError('')
    try {
      const url = await uploadImage(supabase, user.id, file)
      if (value) removeImage(supabase, value).catch(() => {})
      onChange(url)
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="mk-image-input">
      {value && <img src={value} alt="" />}
      <label className="btn btn-sm btn-ghost">
        {busy ? 'Uploading…' : value ? `Change ${label}` : `Upload ${label}`}
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={pick} disabled={busy} hidden />
      </label>
      {value && !busy && (
        <button type="button" className="pt-link" onClick={() => onChange('')}>Remove</button>
      )}
      <span className="pt-small pt-muted">JPG, PNG or WebP, max 12 MB</span>
      {error && <p className="form-error">{error}</p>}
    </div>
  )
}

function ProfileEditor({ supabase, user, seller, onSaved }) {
  const [f, setF] = useState(() => ({
    display_name: seller.display_name,
    slug: seller.slug,
    headline: seller.headline || '',
    bio: seller.bio || '',
    skills: (seller.skills || []).join(', '),
    country: seller.country || '',
    city: seller.city || '',
    hourly_rate: seller.hourly_rate ?? '',
    currency: seller.currency || 'USD',
    years_experience: seller.years_experience ?? '',
    avatar_url: seller.avatar_url || '',
    website: seller.website || '',
    github: seller.github || '',
    linkedin: seller.linkedin || '',
    available: seller.available ?? true,
  }))
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')
  const on = (e) => setF((s) => ({ ...s, [e.target.name]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  const save = async (e) => {
    e.preventDefault()
    setBusy(true)
    setMsg('')
    setError('')
    const slug = slugify(f.slug)
    if (!/^[a-z0-9][a-z0-9-]{2,39}$/.test(slug)) {
      setBusy(false)
      return setError('Profile link: at least 3 letters or numbers (dashes allowed).')
    }
    const row = {
      id: user.id,
      slug,
      display_name: f.display_name.trim(),
      headline: f.headline.trim() || null,
      bio: f.bio.trim() || null,
      skills: splitList(f.skills).slice(0, 30),
      country: f.country.trim() || null,
      city: f.city.trim() || null,
      hourly_rate: f.hourly_rate === '' ? null : Number(f.hourly_rate),
      currency: (f.currency || 'USD').toUpperCase(),
      years_experience: f.years_experience === '' ? null : Number(f.years_experience),
      avatar_url: f.avatar_url || null,
      website: f.website.trim() || null,
      github: f.github.trim() || null,
      linkedin: f.linkedin.trim() || null,
      available: f.available,
    }
    const { error: e2 } = await supabase.from('seller_profiles').update(row).eq('id', user.id)
    setBusy(false)
    if (e2) {
      if (/duplicate|unique/i.test(e2.message)) return setError('That profile link is taken. Please choose another.')
      if (/slug_(reserved|check)/i.test(e2.message)) return setError('That profile link is not available. Please choose another.')
      if (/check constraint/i.test(e2.message)) return setError('Please check the fields - one of them is too long or invalid.')
      return setError(friendlyError(e2))
    }
    setF((s) => ({ ...s, slug }))
    setMsg('Saved.')
    onSaved()
  }

  return (
    <div className="pt-card form-card">
      <h2>Seller profile</h2>
      <form onSubmit={save}>
        <ImageInput supabase={supabase} user={user} label="photo" value={f.avatar_url} onChange={(url) => setF((s) => ({ ...s, avatar_url: url }))} />
        <div className="pt-two">
          <label className="pt-label">Display name*<input name="display_name" value={f.display_name} onChange={on} required minLength={2} maxLength={80} /></label>
          <label className="pt-label">
            Profile link*
            <input name="slug" value={f.slug} onChange={on} required maxLength={40} placeholder="your-name" />
            <span className="pt-small pt-muted">aeseller.com/seller/{slugify(f.slug) || 'your-name'}</span>
          </label>
        </div>
        <label className="pt-label">Headline<input name="headline" value={f.headline} onChange={on} maxLength={120} placeholder="e.g. Full-stack React & Node.js developer" /></label>
        <label className="pt-label">About you<textarea name="bio" value={f.bio} onChange={on} rows={5} maxLength={4000} placeholder="Experience, the kind of projects you do, how you work…" /></label>
        <label className="pt-label">Skills (comma separated)<input name="skills" value={f.skills} onChange={on} placeholder="React, Node.js, Flutter, AWS" /></label>
        <div className="pt-two">
          <label className="pt-label">Country<input name="country" value={f.country} onChange={on} maxLength={60} /></label>
          <label className="pt-label">City<input name="city" value={f.city} onChange={on} maxLength={60} /></label>
        </div>
        <div className="pt-three">
          <label className="pt-label">Hourly rate<input name="hourly_rate" type="number" min="0" step="1" value={f.hourly_rate} onChange={on} /></label>
          <label className="pt-label">Currency<input name="currency" value={f.currency} onChange={on} maxLength={3} placeholder="USD" /></label>
          <label className="pt-label">Years of experience<input name="years_experience" type="number" min="0" max="60" value={f.years_experience} onChange={on} /></label>
        </div>
        <div className="pt-three" id="links">
          <label className="pt-label">Website<input name="website" value={f.website} onChange={on} maxLength={300} /></label>
          <label className="pt-label">GitHub<input name="github" value={f.github} onChange={on} maxLength={300} /></label>
          <label className="pt-label">LinkedIn<input name="linkedin" value={f.linkedin} onChange={on} maxLength={300} /></label>
        </div>
        <label className="pt-check"><input type="checkbox" name="available" checked={f.available} onChange={on} /> Available for new work</label>
        <button className="btn btn-sm" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button>
        {msg && <span className="pt-ok"> {msg}</span>}
        {error && <p className="form-error" role="alert">{error}</p>}
      </form>
    </div>
  )
}

function ContactEditor({ supabase, user, profile }) {
  const [f, setF] = useState(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    supabase
      .from('seller_contacts')
      .select('*')
      .eq('id', user.id)
      .maybeSingle()
      .then(({ data }) =>
        setF({
          email: data?.email ?? user.email ?? '',
          phone: data?.phone ?? profile?.phone ?? '',
          whatsapp: data?.whatsapp ?? profile?.phone ?? '',
          exists: Boolean(data),
        }),
      )
  }, [supabase, user.id, user.email, profile?.phone])

  if (!f) return null
  const on = (e) => setF((s) => ({ ...s, [e.target.name]: e.target.value }))

  const save = async (e) => {
    e.preventDefault()
    setBusy(true)
    setMsg('')
    setError('')
    const row = { id: user.id, email: f.email.trim() || null, phone: f.phone.trim() || null, whatsapp: f.whatsapp.trim() || null, updated_at: new Date().toISOString() }
    const { error: e2 } = f.exists
      ? await supabase.from('seller_contacts').update(row).eq('id', user.id)
      : await supabase.from('seller_contacts').insert(row)
    setBusy(false)
    if (e2) return setError(friendlyError(e2))
    setF((s) => ({ ...s, exists: true }))
    setMsg('Saved.')
  }

  return (
    <div className="pt-card form-card" id="contact-details">
      <h2>Contact details for buyers</h2>
      <p className="pt-small pt-muted" style={{ marginBottom: 14 }}>
        Shown on your public page to signed-in users only (hidden from search engines and anonymous visitors).
        Leave a field empty to hide it.
      </p>
      <form onSubmit={save}>
        <div className="pt-three">
          <label className="pt-label">Email<input name="email" type="email" value={f.email} onChange={on} maxLength={200} /></label>
          <label className="pt-label">Phone<input name="phone" value={f.phone} onChange={on} maxLength={40} /></label>
          <label className="pt-label">WhatsApp<input name="whatsapp" value={f.whatsapp} onChange={on} maxLength={40} placeholder="+92 300 1234567" /></label>
        </div>
        <button className="btn btn-sm" disabled={busy}>{busy ? 'Saving…' : 'Save contact details'}</button>
        {msg && <span className="pt-ok"> {msg}</span>}
        {error && <p className="form-error" role="alert">{error}</p>}
      </form>
    </div>
  )
}

const EMPTY_SERVICE = { title: '', description: '', category: '', price_from: '', currency: 'USD', delivery_days: '', image_url: '', active: true }

function ServicesEditor({ supabase, user }) {
  const [view, setView] = useView('my-services')
  const [items, setItems] = useState(null)
  const [editing, setEditing] = useState(null) // null | 'new' | id
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const { data, error: e } = await supabase.from('services').select('*').eq('seller_id', user.id).order('created_at')
    if (e) setError(friendlyError(e))
    setItems(data || [])
  }, [supabase, user.id])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load() only sets state after awaiting the network
    load()
  }, [load])

  const remove = async (s) => {
    if (!window.confirm(`Delete the service "${s.title}"?`)) return
    const { error: e } = await supabase.from('services').delete().eq('id', s.id)
    if (e) return setError(friendlyError(e))
    load()
  }

  const setActive = async (s) => {
    const { error: e } = await supabase.from('services').update({ active: !s.active }).eq('id', s.id)
    if (e) return setError(friendlyError(e))
    load()
  }

  return (
    <div className="pt-card" id="services">
      <div className="mk-section-head">
        <h2>My services</h2>
        <div className="mk-row-btns">
          {items?.length > 0 && <ViewToggle view={view} onChange={setView} />}
          {editing === null && <button className="btn btn-sm" onClick={() => setEditing('new')}>+ Add service</button>}
        </div>
      </div>
      {error && <p className="form-error">{error}</p>}
      {editing === 'new' && (
        <ServiceForm supabase={supabase} user={user} initial={EMPTY_SERVICE} onDone={() => { setEditing(null); load() }} />
      )}
      {items === null ? (
        <p className="pt-muted">Loading…</p>
      ) : items.length === 0 && editing !== 'new' ? (
        <p className="pt-muted">No services yet. Add what you offer, with a starting price.</p>
      ) : (
        <ul className={`pt-list${view === 'grid' ? ' vt-grid' : ''}`}>
          {items.map((s) =>
            editing === s.id ? (
              <li key={s.id} className="vt-wide"><ServiceForm supabase={supabase} user={user} initial={s} onDone={() => { setEditing(null); load() }} /></li>
            ) : (
              <li key={s.id} className="mk-item-row">
                <div className="mk-item-main">
                  {s.image_url && <img src={s.image_url} alt="" className="mk-thumb" />}
                  <div>
                  <strong>{s.title}</strong>
                  <span className="pt-small pt-muted">
                    {' '}{s.category || 'Uncategorised'} · {s.price_from ? `from ${money(s.price_from, s.currency)}` : 'price on request'}
                    {s.delivery_days ? ` · ${s.delivery_days} days` : ''}{!s.active && ' · hidden'}
                  </span>
                  <div className="mk-post-state"><PostStatus post={s} /></div>
                  </div>
                </div>
                <div className="mk-row-btns">
                  <Kebab
                    label={`Actions for ${s.title}`}
                    items={[
                      { icon: Pencil, label: 'Edit', onClick: () => setEditing(s.id) },
                      { icon: s.active ? EyeOff : Eye, label: s.active ? 'Hide from profile' : 'Show on profile', onClick: () => setActive(s) },
                      { icon: Trash2, label: 'Delete', tone: 'bad', onClick: () => remove(s) },
                    ]}
                  />
                </div>
              </li>
            ),
          )}
        </ul>
      )}
    </div>
  )
}

function ServiceForm({ supabase, user, initial, onDone }) {
  const [f, setF] = useState({ ...EMPTY_SERVICE, ...initial, price_from: initial.price_from ?? '', delivery_days: initial.delivery_days ?? '', image_url: initial.image_url || '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const on = (e) => setF((s) => ({ ...s, [e.target.name]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  const save = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    const row = {
      seller_id: user.id,
      title: f.title.trim(),
      description: f.description?.trim() || null,
      category: f.category || null,
      price_from: f.price_from === '' ? null : Number(f.price_from),
      currency: (f.currency || 'USD').toUpperCase(),
      delivery_days: f.delivery_days === '' ? null : Number(f.delivery_days),
      image_url: f.image_url || null,
      active: f.active,
      updated_at: new Date().toISOString(),
    }
    const { error: e2 } = initial.id
      ? await supabase.from('services').update(row).eq('id', initial.id)
      : await supabase.from('services').insert(row)
    setBusy(false)
    if (e2) return setError(/row-level security/i.test(e2.message) ? 'You can list up to 20 services.' : friendlyError(e2))
    onDone()
  }

  return (
    <form className="mk-subform" onSubmit={save}>
      <ImageInput supabase={supabase} user={user} label="picture" value={f.image_url} onChange={(url) => setF((s) => ({ ...s, image_url: url }))} />
      <label className="pt-label">Service title*<input name="title" value={f.title} onChange={on} required minLength={3} maxLength={120} placeholder="e.g. Business website in React" /></label>
      <label className="pt-label">Description<textarea name="description" value={f.description || ''} onChange={on} rows={3} maxLength={3000} placeholder="What's included, what you need from the client…" /></label>
      <div className="pt-three">
        <label className="pt-label">
          Category
          <select name="category" value={f.category || ''} onChange={on}>
            <option value="">Choose…</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label className="pt-label">Price from<input name="price_from" type="number" min="0" step="1" value={f.price_from} onChange={on} /></label>
        <label className="pt-label">Currency<input name="currency" value={f.currency} onChange={on} maxLength={3} /></label>
      </div>
      <div className="pt-two">
        <label className="pt-label">Delivery (days)<input name="delivery_days" type="number" min="1" max="365" value={f.delivery_days} onChange={on} /></label>
        <label className="pt-check"><input type="checkbox" name="active" checked={f.active} onChange={on} /> Show on my profile</label>
      </div>
      <div className="mk-row-btns">
        <button className="btn btn-sm" disabled={busy}>{busy ? 'Saving…' : 'Save service'}</button>
        <button type="button" className="btn btn-sm btn-ghost" onClick={onDone}>Cancel</button>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
    </form>
  )
}

const EMPTY_WORK = { title: '', description: '', image_url: '', link: '', tech: '' }

function PortfolioEditor({ supabase, user }) {
  const [view, setView] = useView('my-portfolio')
  const [items, setItems] = useState(null)
  const [editing, setEditing] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const { data, error: e } = await supabase.from('portfolio_items').select('*').eq('seller_id', user.id).order('sort').order('created_at')
    if (e) setError(friendlyError(e))
    setItems(data || [])
  }, [supabase, user.id])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load() only sets state after awaiting the network
    load()
  }, [load])

  const remove = async (p) => {
    if (!window.confirm(`Delete "${p.title}" from your portfolio?`)) return
    const { error: e } = await supabase.from('portfolio_items').delete().eq('id', p.id)
    if (e) return setError(friendlyError(e))
    if (p.image_url) removeImage(supabase, p.image_url).catch(() => {})
    load()
  }

  return (
    <div className="pt-card" id="portfolio">
      <div className="mk-section-head">
        <h2>My portfolio</h2>
        <div className="mk-row-btns">
          {items?.length > 0 && <ViewToggle view={view} onChange={setView} />}
          {editing === null && <button className="btn btn-sm" onClick={() => setEditing('new')}>+ Add project</button>}
        </div>
      </div>
      {error && <p className="form-error">{error}</p>}
      {editing === 'new' && (
        <WorkForm supabase={supabase} user={user} initial={EMPTY_WORK} onDone={() => { setEditing(null); load() }} />
      )}
      {items === null ? (
        <p className="pt-muted">Loading…</p>
      ) : items.length === 0 && editing !== 'new' ? (
        <p className="pt-muted">No projects yet. Add screenshots and links to your best work.</p>
      ) : (
        <ul className={`pt-list${view === 'grid' ? ' vt-grid' : ''}`}>
          {items.map((p) =>
            editing === p.id ? (
              <li key={p.id} className="vt-wide"><WorkForm supabase={supabase} user={user} initial={p} onDone={() => { setEditing(null); load() }} /></li>
            ) : (
              <li key={p.id} className="mk-item-row">
                <div className="mk-item-main">
                  {p.image_url && <img src={p.image_url} alt="" className="mk-thumb" />}
                  <div><strong>{p.title}</strong><div className="mk-post-state"><PostStatus post={p} /></div></div>
                </div>
                <div className="mk-row-btns">
                  <Kebab
                    label={`Actions for ${p.title}`}
                    items={[
                      { icon: Pencil, label: 'Edit', onClick: () => setEditing(p.id) },
                      safeUrl(p.link) && { icon: ExternalLink, label: 'Open project link', href: safeUrl(p.link) },
                      { icon: Trash2, label: 'Delete', tone: 'bad', onClick: () => remove(p) },
                    ]}
                  />
                </div>
              </li>
            ),
          )}
        </ul>
      )}
    </div>
  )
}

function WorkForm({ supabase, user, initial, onDone }) {
  const [f, setF] = useState({
    ...EMPTY_WORK,
    ...initial,
    description: initial.description || '',
    image_url: initial.image_url || '',
    link: initial.link || '',
    tech: Array.isArray(initial.tech) ? initial.tech.join(', ') : initial.tech || '',
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const on = (e) => setF((s) => ({ ...s, [e.target.name]: e.target.value }))

  const save = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    const row = {
      seller_id: user.id,
      title: f.title.trim(),
      description: f.description.trim() || null,
      image_url: f.image_url || null,
      link: f.link.trim() || null,
      tech: splitList(f.tech).slice(0, 15),
    }
    const { error: e2 } = initial.id
      ? await supabase.from('portfolio_items').update(row).eq('id', initial.id)
      : await supabase.from('portfolio_items').insert(row)
    setBusy(false)
    if (e2) return setError(/row-level security/i.test(e2.message) ? 'You can add up to 30 projects.' : friendlyError(e2))
    onDone()
  }

  return (
    <form className="mk-subform" onSubmit={save}>
      <ImageInput supabase={supabase} user={user} label="screenshot" value={f.image_url} onChange={(url) => setF((s) => ({ ...s, image_url: url }))} />
      <label className="pt-label">Project title*<input name="title" value={f.title} onChange={on} required minLength={2} maxLength={120} /></label>
      <label className="pt-label">Description<textarea name="description" value={f.description} onChange={on} rows={3} maxLength={2000} /></label>
      <div className="pt-two">
        <label className="pt-label">Live link<input name="link" value={f.link} onChange={on} maxLength={300} placeholder="https://…" /></label>
        <label className="pt-label">Technologies (comma separated)<input name="tech" value={f.tech} onChange={on} placeholder="React, Supabase" /></label>
      </div>
      <div className="mk-row-btns">
        <button className="btn btn-sm" disabled={busy}>{busy ? 'Saving…' : 'Save project'}</button>
        <button type="button" className="btn btn-sm btn-ghost" onClick={onDone}>Cancel</button>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
    </form>
  )
}
