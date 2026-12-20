import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, ExternalLink, Image, User, X } from 'lucide-react'
import { Kebab, ViewToggle, useView } from '../../components/ViewTools'
import { friendlyError } from '../../lib/useAuth'
import { Loading } from '../portal/ui'
import { ago, fetchAll, useLoad } from '../portal/dash/data'
import { POST_STATUS, money, safeUrl, sellerPath } from './data'

const KINDS = { services: 'Service', portfolio_items: 'Project' }

async function loadPosts(supabase) {
  const lists = await Promise.all(
    Object.keys(KINDS).map((table) =>
      fetchAll(() => supabase.from(table).select('*, seller:seller_profiles(slug, display_name)').order('created_at', { ascending: false }).order('id')),
    ),
  )
  return Object.keys(KINDS)
    .flatMap((table, i) => lists[i].map((row) => ({ ...row, table })))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
}

/** Admin > Posts to check: approve or reject the services and projects sellers add. */
export default function AdminPosts({ supabase, onChanged }) {
  const { data, error: loadError, reload } = useLoad(supabase, loadPosts)
  const [status, setStatus] = useState('pending')
  const [view, setView] = useView('admin-posts')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const save = async (posts, patch) => {
    setBusy(true)
    setError('')
    for (const p of posts) {
      const { error: e } = await supabase.from(p.table).update(patch).eq('id', p.id)
      if (e) {
        setError(friendlyError(e))
        break
      }
    }
    await reload()
    setBusy(false)
    onChanged?.()
  }
  const reject = (p) => {
    const note = window.prompt(`Why is "${p.title}" not approved? The seller sees this note (optional).`, '')
    if (note !== null) save([p], { status: 'rejected', review_note: note.trim().slice(0, 500) || null })
  }

  if (!data) return loadError ? <p className="form-error">{loadError}</p> : <Loading />
  const shown = status ? data.filter((p) => p.status === status) : data
  const count = (s) => data.filter((p) => p.status === s).length

  return (
    <div className="pt-card">
      <div className="pt-toolbar">
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter posts">
          {Object.entries(POST_STATUS).map(([v, l]) => <option key={v} value={v}>{l} ({count(v)})</option>)}
          <option value="">All ({data.length})</option>
        </select>
        <button className="btn btn-sm btn-ghost" onClick={reload} title="Refresh" aria-label="Refresh">↻</button>
        <ViewToggle view={view} onChange={setView} />
        {status === 'pending' && shown.length > 1 && (
          <button className="btn btn-sm" disabled={busy} onClick={() => window.confirm(`Approve all ${shown.length} posts?`) && save(shown, { status: 'approved', review_note: null })}>
            Approve all {shown.length}
          </button>
        )}
      </div>
      {(error || loadError) && <p className="form-error" role="alert">{error || loadError}</p>}
      {shown.length === 0 ? (
        <p className="pt-muted">{status === 'pending' ? 'Nothing to check. New services and projects from sellers appear here.' : 'No posts in this list.'}</p>
      ) : (
        <ul className={`pt-list${view === 'grid' ? ' vt-grid' : ''}`}>
          {shown.map((p) => {
            const link = safeUrl(p.link)
            return (
              <li key={`${p.table}-${p.id}`} className="mk-admin-row mk-post">
                {p.image_url && <a href={p.image_url} target="_blank" rel="noopener noreferrer"><img src={p.image_url} alt={`Screenshot of ${p.title}`} loading="lazy" /></a>}
                <div className="mk-post-main">
                  <p className="pt-small pt-muted">
                    <span className={`pt-badge mk-post-${p.status}`}>{POST_STATUS[p.status]}</span> {KINDS[p.table]} by{' '}
                    {p.seller ? <Link to={sellerPath(p.seller.slug)} target="_blank">{p.seller.display_name}</Link> : 'unknown seller'} · {ago(p.created_at)}
                  </p>
                  <strong>{p.title}</strong>
                  {p.description && <p className="mk-bio">{p.description}</p>}
                  <p className="pt-small pt-muted">
                    {p.table === 'services'
                      ? [p.category, p.price_from ? `from ${money(p.price_from, p.currency)}` : 'price on request', p.delivery_days && `${p.delivery_days} days`, !p.active && 'hidden by seller'].filter(Boolean).join(' · ')
                      : p.tech?.join(', ')}
                  </p>
                  {link && <a className="pt-small" href={link} target="_blank" rel="noopener noreferrer nofollow">{p.link}</a>}
                  {p.review_note && <p className="pt-small">Your note: {p.review_note}</p>}
                </div>
                <div className="mk-row-btns">
                  {p.status !== 'approved' && <button className="btn btn-sm" disabled={busy} onClick={() => save([p], { status: 'approved', review_note: null })}>Approve</button>}
                  <Kebab
                    label={`Actions for ${p.title}`}
                    items={[
                      p.seller && { icon: User, label: 'Open seller profile', to: sellerPath(p.seller.slug) },
                      link && { icon: ExternalLink, label: 'Open project link', href: link },
                      p.image_url && { icon: Image, label: 'Open picture', href: p.image_url },
                      !busy && p.status !== 'approved' && { icon: Check, label: 'Approve', onClick: () => save([p], { status: 'approved', review_note: null }) },
                      !busy && p.status !== 'rejected' && { icon: X, label: p.status === 'approved' ? 'Take down' : 'Reject', tone: 'bad', onClick: () => reject(p) },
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
