import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Clock, Eye, EyeOff, ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react'
import { Kebab, ViewToggle, useView } from '../../../components/ViewTools'
import { friendlyError } from '../../../lib/useAuth'
import { BLOG_CATEGORIES, isStaticSlug } from '../../../data/blogStore'
import { removeImage, slugify, uploadImage } from '../../market/data'
import { BlogBody } from '../../blog/blogText'
import { fmtDate } from '../format'
import { Loading } from '../ui'
import { fetchAll, useLoad } from './data'

async function loadPosts(supabase) {
  return fetchAll(() => supabase.from('blog_posts').select('*').order('created_at', { ascending: false }).order('id'))
}

const BLANK = { title: '', slug: '', excerpt: '', meta_description: '', body: '', category: 'Web', cover_url: '', author_name: '', status: 'draft' }

/** live, scheduled (published with a future date) or draft. */
const stateOf = (p) => (p.status !== 'published' ? 'draft' : p.published_at && new Date(p.published_at) > new Date() ? 'scheduled' : 'live')
const STATE = { live: ['Live', 'approved'], scheduled: ['Scheduled', 'pending'], draft: ['Draft', 'off'] }
/** Publish now: keep the original date of a post that was live before, otherwise today. */
const nowFields = (p) => (p.published_at && new Date(p.published_at) <= new Date() ? {} : { published_at: new Date().toISOString() })
/** ISO time as the value of a datetime-local input, in this computer's time zone. */
const toLocalInput = (iso) => {
  const d = new Date(iso)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
const fmtWhen = (iso) => new Date(iso).toLocaleString('en', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })

/** Admin > Blog: write, publish and manage articles for /insights. */
export default function AdminBlog({ supabase, user }) {
  const { data, error: loadError, reload } = useLoad(supabase, loadPosts)
  const [editing, setEditing] = useState(null)
  const [view, setView] = useView('admin-blog')
  const [error, setError] = useState('')

  if (!data) return loadError ? <p className="form-error">{loadError}</p> : <Loading />
  if (editing) return <BlogForm key={editing.id || 'new'} supabase={supabase} user={user} initial={editing} onClose={() => { setEditing(null); reload() }} />

  const run = async (query) => {
    setError('')
    const { error: e } = await query
    if (e) setError(friendlyError(e))
    reload()
  }
  const remove = async (p) => {
    if (!window.confirm(`Delete "${p.title}"? This cannot be undone.`)) return
    if (p.cover_url) await removeImage(supabase, p.cover_url).catch(() => {})
    run(supabase.from('blog_posts').delete().eq('id', p.id))
  }
  const count = (s) => data.filter((p) => stateOf(p) === s).length
  const live = count('live')
  const scheduled = count('scheduled')
  const drafts = count('draft')

  return (
    <div className="pt-card">
      <div className="mk-section-head">
        <h2>Articles</h2>
        <div className="mk-row-btns">
          {data.length > 0 && <ViewToggle view={view} onChange={setView} />}
          <button type="button" className="btn btn-sm" onClick={() => setEditing(BLANK)}><Plus size={15} /> New article</button>
        </div>
      </div>
      <p className="pt-muted pt-small">
        {live} published · {scheduled} scheduled · {drafts} {drafts === 1 ? 'draft' : 'drafts'}. Published articles appear on the <Link to="/insights">Blog</Link> and the home page right away;
        scheduled ones appear by themselves at the time you set. Google gets their own page and a sitemap entry with the next site update.
      </p>
      {(error || loadError) && <p className="form-error" role="alert">{error || loadError}</p>}
      {data.length === 0 ? (
        <p className="pt-muted" style={{ marginTop: 12 }}>No articles yet. The 3 articles already on the blog are part of the website code and stay as they are.</p>
      ) : (
        <ul className={`pt-list${view === 'grid' ? ' vt-grid' : ''}`}>
          {data.map((p) => {
            const st = stateOf(p)
            return (
            <li key={p.id} className="st-admin-row">
              <span className="st-line-thumb"><img src={p.cover_url || '/og-cover.png'} alt="" loading="lazy" /></span>
              <div className="st-admin-info">
                <strong>{st === 'live' ? <Link to={`/insights/${p.slug}`} target="_blank">{p.title}</Link> : p.title}</strong>
                <span className="pt-small pt-muted">{p.category} · {p.read_minutes} min read · {st === 'live' ? `published ${fmtDate(p.published_at)}` : st === 'scheduled' ? `goes live ${fmtWhen(p.published_at)}` : `draft, changed ${fmtDate(p.updated_at)}`}</span>
                <div className="mk-post-state"><span className={`pt-badge mk-post-${STATE[st][1]}`}>{st === 'scheduled' && <Clock size={12} />} {STATE[st][0]}</span></div>
              </div>
              <div className="mk-row-btns">
                <button type="button" className="btn btn-sm btn-ghost" onClick={() => setEditing(p)}>Edit</button>
                <Kebab
                  label={`Actions for ${p.title}`}
                  items={[
                    { icon: Pencil, label: 'Edit', onClick: () => setEditing(p) },
                    st === 'live' && { icon: ExternalLink, label: 'View on the blog', to: `/insights/${p.slug}` },
                    st !== 'live' && { icon: Eye, label: 'Publish now', onClick: () => run(supabase.from('blog_posts').update({ status: 'published', ...nowFields(p) }).eq('id', p.id)) },
                    st === 'draft' && { icon: Clock, label: 'Schedule…', onClick: () => setEditing(p) },
                    st !== 'draft' && { icon: EyeOff, label: st === 'scheduled' ? 'Cancel schedule (make draft)' : 'Unpublish (make draft)', onClick: () => run(supabase.from('blog_posts').update({ status: 'draft' }).eq('id', p.id)) },
                    { icon: Trash2, label: 'Delete', tone: 'bad', onClick: () => remove(p) },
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

function BlogForm({ supabase, user, initial, onClose }) {
  const [f, setF] = useState({ ...BLANK, ...Object.fromEntries(Object.entries(initial).map(([k, v]) => [k, v ?? ''])) })
  const [slugEdited, setSlugEdited] = useState(Boolean(initial.id))
  const [preview, setPreview] = useState(false)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const isNew = !initial.id
  const [when, setWhen] = useState(stateOf(initial) === 'scheduled' ? 'later' : 'now')
  const [minAt] = useState(() => toLocalInput(new Date(Date.now() + 5 * 60000).toISOString()))
  const [at, setAt] = useState(stateOf(initial) === 'scheduled' ? toLocalInput(initial.published_at) : '')

  const on = (e) => {
    const { name, value } = e.target
    setF((s) => ({ ...s, [name]: value, ...(name === 'title' && !slugEdited ? { slug: slugify(value).slice(0, 80) } : {}) }))
    if (name === 'slug') setSlugEdited(true)
  }
  const upload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy('image')
    setError('')
    try {
      const url = await uploadImage(supabase, user.id, file)
      if (f.cover_url && f.cover_url !== initial.cover_url) await removeImage(supabase, f.cover_url).catch(() => {})
      setF((s) => ({ ...s, cover_url: url }))
    } catch (err) {
      setError(friendlyError(err))
    }
    setBusy('')
  }

  const save = async (status) => {
    setError('')
    const slug = f.slug.trim().toLowerCase()
    if (!/^[a-z0-9][a-z0-9-]{2,79}$/.test(slug) || slug === 'post') return setError('Web address: 3-80 small letters, numbers and dashes.')
    if (isStaticSlug(slug)) return setError('An article with this web address already exists. Please change it.')
    if (f.body.trim().length < 50) return setError('Please write the article (at least 50 characters).')
    let date = {}
    if (status === 'published' && when === 'later') {
      const d = new Date(at)
      if (!at || Number.isNaN(d.getTime())) return setError('Please choose the date and time to publish.')
      if (d.getTime() < Date.now() + 60000) return setError('The scheduled time must be in the future.')
      date = { published_at: d.toISOString() }
    } else if (status === 'published') date = nowFields(initial)
    setBusy(status)
    const row = {
      slug,
      title: f.title.trim(),
      excerpt: f.excerpt.trim(),
      meta_description: f.meta_description.trim() || null,
      body: f.body.trim(),
      category: f.category,
      cover_url: f.cover_url || null,
      author_name: f.author_name.trim() || null,
      status,
      ...date,
    }
    const { error: e } = isNew ? await supabase.from('blog_posts').insert(row) : await supabase.from('blog_posts').update(row).eq('id', initial.id)
    setBusy('')
    if (e) return setError(/duplicate|unique/i.test(e.message) ? 'An article with this web address already exists. Please change it.' : friendlyError(e))
    onClose()
  }

  return (
    <div className="pt-card form-card">
      <div className="mk-section-head">
        <h2>{isNew ? 'New article' : 'Edit article'}</h2>
        <button type="button" className="btn btn-sm btn-ghost" onClick={() => setPreview((v) => !v)}>{preview ? 'Back to editing' : 'Preview'}</button>
      </div>
      {preview ? (
        <div className="article-body bl-preview">
          {f.cover_url && <img src={f.cover_url} alt="" className="article-img" />}
          <h1>{f.title || 'Title'}</h1>
          <p className="lead">{f.excerpt}</p>
          <BlogBody text={f.body} />
        </div>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); save('published') }}>
          <label className="pt-label">Title*<input name="title" value={f.title} onChange={on} required minLength={5} maxLength={140} /></label>
          <label className="pt-label">
            Web address*
            <span className="bl-slug"><span>aeseller.com/insights/</span><input name="slug" value={f.slug} onChange={on} required maxLength={80} /></span>
          </label>
          <div className="pt-two">
            <label className="pt-label">
              Category
              <select name="category" value={f.category} onChange={on}>{BLOG_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
            </label>
            <label className="pt-label">Author (optional)<input name="author_name" value={f.author_name} onChange={on} maxLength={80} placeholder="AE Seller Team" /></label>
          </div>
          <div className="pt-label">
            Cover picture
            <div className="bl-cover">
              {f.cover_url ? <img src={f.cover_url} alt="" /> : <span className="pt-small pt-muted">No picture yet (1200 × 630 works best)</span>}
              <label className="btn btn-sm btn-ghost">
                {busy === 'image' ? 'Uploading…' : f.cover_url ? 'Change picture' : 'Upload picture'}
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={upload} hidden disabled={Boolean(busy)} />
              </label>
              {f.cover_url && <button type="button" className="pt-link" onClick={() => setF((s) => ({ ...s, cover_url: '' }))}>Remove</button>}
            </div>
          </div>
          <label className="pt-label">Summary* (shown on the blog cards)<textarea name="excerpt" value={f.excerpt} onChange={on} rows={2} required minLength={10} maxLength={300} /></label>
          <label className="pt-label">
            Google description (optional, up to 160 characters)
            <input name="meta_description" value={f.meta_description} onChange={on} maxLength={160} placeholder="Uses the summary when empty" />
          </label>
          <label className="pt-label">
            Article*
            <textarea name="body" value={f.body} onChange={on} rows={16} required maxLength={60000} className="bl-body" />
          </label>
          <p className="pt-small pt-muted bl-help">
            <b>## Heading</b> · <b>### Small heading</b> · <b>- list item</b> · <b>1. numbered item</b> · <b>[link text](https://…)</b> · <b>**bold**</b> ·{' '}
            <b>![picture description](https://…)</b> · an empty line starts a new paragraph.
          </p>
          <fieldset className="bl-when">
            <legend>When to publish</legend>
            <label><input type="radio" name="when" checked={when === 'now'} onChange={() => setWhen('now')} /> Publish now</label>
            <label><input type="radio" name="when" checked={when === 'later'} onChange={() => setWhen('later')} /> Schedule for later</label>
            {when === 'later' && (
              <span className="bl-when-at">
                <input type="datetime-local" value={at} min={minAt} onChange={(e) => setAt(e.target.value)} required aria-label="Publish date and time" />
                <small className="pt-muted">Your time zone: {Intl.DateTimeFormat().resolvedOptions().timeZone}. It goes live by itself at this time.</small>
              </span>
            )}
          </fieldset>
          <div className="ds-btns">
            <button className="btn btn-sm" disabled={Boolean(busy)}>{busy === 'published' ? 'Saving…' : when === 'later' ? 'Schedule' : stateOf(initial) === 'live' ? 'Save and keep live' : 'Publish now'}</button>
            <button type="button" className="btn btn-sm btn-ghost" disabled={Boolean(busy)} onClick={() => save('draft')}>{busy === 'draft' ? 'Saving…' : 'Save as draft'}</button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={onClose}>Cancel</button>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
        </form>
      )}
    </div>
  )
}
