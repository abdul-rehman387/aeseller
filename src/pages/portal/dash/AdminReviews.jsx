import { useState } from 'react'
import { ExternalLink, Trash2 } from 'lucide-react'
import { friendlyError } from '../../../lib/useAuth'
import { productPath } from '../../market/catalog'
import { Stars } from '../../market/ProductCard'
import { fmtDate } from '../format'
import { Loading } from '../ui'
import { fetchAll, useLoad } from './data'
import { Kebab, ViewToggle, useView } from '../../../components/ViewTools'

const loadReviews = (supabase) =>
  fetchAll(() => supabase.from('product_reviews').select('*, product:products(title, slug, status)').order('created_at', { ascending: false }).order('id'))

/** Admin > Reviews: read and remove product reviews. */
export default function AdminReviews({ supabase }) {
  const { data, error, reload } = useLoad(supabase, loadReviews)
  const [stars, setStars] = useState('')
  const [view, setView] = useView('admin-reviews')
  const [problem, setProblem] = useState('')
  if (!data) return error ? <p className="form-error">{error}</p> : <Loading />
  const shown = data.filter((r) => !stars || r.rating === Number(stars))

  const remove = async (r) => {
    if (!window.confirm(`Delete the review by ${r.author_name || 'this buyer'} permanently?`)) return
    const { error: e } = await supabase.from('product_reviews').delete().eq('id', r.id)
    setProblem(e ? friendlyError(e) : '')
    if (!e) reload()
  }

  return (
    <div className="pt-card">
      <div className="pt-toolbar">
        <select value={stars} onChange={(e) => setStars(e.target.value)} aria-label="Filter by rating">
          <option value="">All ratings</option>
          {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} star{n > 1 ? 's' : ''}</option>)}
        </select>
        <ViewToggle view={view} onChange={setView} />
      </div>
      {(problem || error) && <p className="form-error">{problem || error}</p>}
      {shown.length === 0 ? <p className="pt-muted">{data.length ? 'No reviews with this rating.' : 'No reviews yet. Buyers can review a product once their order is completed.'}</p> : (
        <ul className={`pt-list${view === 'grid' ? ' vt-grid' : ''}`}>
          {shown.map((r) => (
            <li key={r.id} className="ds-line">
              <div>
                <strong>{r.product?.title || 'Removed product'}</strong>
                <Stars value={r.rating} count={undefined} />
                {r.comment && <p>{r.comment}</p>}
                <span className="pt-small pt-muted">{r.author_name || 'Verified buyer'} · {fmtDate(r.created_at)}</span>
              </div>
              <div className="ds-actions">
                <Kebab
                  label={`Actions for the review by ${r.author_name || 'a buyer'}`}
                  items={[
                    r.product?.status === 'published' && { icon: ExternalLink, label: 'View product', to: `${productPath(r.product.slug)}#reviews` },
                    { icon: Trash2, label: 'Delete review', tone: 'bad', onClick: () => remove(r) },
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
