import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye, EyeOff, ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react'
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
  const live = data.filter((p) => p.status === 'published').length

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
        {live} published · {data.length - live} {data.length - live === 1 ? 'draft' : 'drafts'}. Published articles appear on the <Link to="/insights">Blog</Link> and the home page right away.
        Google gets their own page and a sitemap entry with the next site update.
      </p>
      {(error || loadError) && <p className="form-error" role="alert">{error || loadError}</p>}
      {data.length === 0 ? (
        <p className="pt-muted" style={{ marginTop: 12 }}>No articles yet. The 9 articles already on the blog are part of the website code and stay as they are.</p>
      ) : (
        <ul className={`pt-list${view === 'grid' ? ' vt-grid' : ''}`}>
          {data.map((p) => (
            <li key={p.id} className="st-admin-row">
              <span className="st-line-thumb"><img src={p.cover_url || '/og-cover.png'} alt="" loading="lazy" /></span>
              <div className="st-admin-info">
                <strong>{p.status === 'published' ? <Link to={`/insights/${p.slug}`} target="_blank">{p.title}</Link> : p.title}</strong>
                <span className="pt-small pt-muted">{p.category} · {p.read_minutes} min read · {p.status === 'published' ? `published ${fmtDate(p.published_at)}` : `draft, changed ${fmtDate(p.updated_at)}`}</span>
                <div className="mk-post-state"><span className={`pt-badge mk-post-${p.status === 'published' ? 'approved' : 'off'}`}>{p.status === 'published' ? 'Live' : 'Draft'}</span></div>
              </div>
              <div className="mk-row-btns">
                <button type="button" className="btn btn-sm btn-ghost" onClick={() => setEditing(p)}>Edit</button>
                <Kebab
                  label={`Actions for ${p.title}`}
                  items={[
                    { icon: Pencil, label: 'Edit', onClick: () => setEditing(p) },
                    p.status === 'published' && { icon: ExternalLink, label: 'View on the blog', to: `/insights/${p.slug}` },
                    p.status === 'published'
                      ? { icon: EyeOff, label: 'Unpublish (make draft)', onClick: () => run(supabase.from('blog_posts').update({ status: 'draft' }).eq('id', p.id)) }
                      : { icon: Eye, label: 'Publish', onClick: () => run(supabase.from('blog_posts').update({ status: 'published' }).eq('id', p.id)) },
                    { icon: Trash2, label: 'Delete', tone: 'bad', onClick: () => remove(p) },
                  ]}
                />
              </div>
            </li>
          ))}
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
            <b>## Heading</b> · <b>### Small heading</b> · <b>- list item</b> · <b>1. numbered item</b> · <b>[link text](https://…)</b> ·{' '}
            <b>![picture description](https://…)</b> · an empty line starts a new paragraph.
          </p>
          <div className="ds-btns">
            <button className="btn btn-sm" disabled={Boolean(busy)}>{busy === 'published' ? 'Publishing…' : f.status === 'published' && !isNew ? 'Save and keep live' : 'Publish'}</button>
            <button type="button" className="btn btn-sm btn-ghost" disabled={Boolean(busy)} onClick={() => save('draft')}>{busy === 'draft' ? 'Saving…' : 'Save as draft'}</button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={onClose}>Cancel</button>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
        </form>
      )}
    </div>
  )
}
