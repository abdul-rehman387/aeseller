import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Mail, MessageCircle, Trash2, User } from 'lucide-react'
import { friendlyError } from '../../../lib/useAuth'
import { digits } from '../../market/data'
import { fmtDate } from '../format'
import { Loading } from '../ui'
import { fetchAll, useLoad } from './data'
import { Kebab, ViewToggle, useView } from '../../../components/ViewTools'

const STATUS = { new: 'New', contacted: 'Contacted', closed: 'Closed' }
const loadRequests = (supabase) =>
  fetchAll(() => supabase.from('service_requests').select('*, service:services(title), seller:seller_profiles(slug, display_name)').order('created_at', { ascending: false }).order('id'))

/** Admin > Service requests: what buyers asked marketplace sellers. */
export default function AdminRequests({ supabase }) {
  const { data, error, reload } = useLoad(supabase, loadRequests)
  const [status, setStatus] = useState('')
  const [problem, setProblem] = useState('')
  const [view, setView] = useView('admin-requests')
  if (!data) return error ? <p className="form-error">{error}</p> : <Loading />
  const shown = data.filter((r) => !status || r.status === status)
  const run = async (query) => {
    const { error: e } = await query
    setProblem(e ? friendlyError(e) : '')
    if (!e) reload()
  }

  return (
    <div className="pt-card">
      <div className="pt-toolbar">
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="">All requests</option>
          {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <ViewToggle view={view} onChange={setView} />
      </div>
      {(problem || error) && <p className="form-error">{problem || error}</p>}
      {shown.length === 0 ? <p className="pt-muted">{data.length ? 'No requests with this status.' : 'No requests yet. They appear when a buyer contacts a seller on the marketplace.'}</p> : (
        <ul className={`pt-list${view === 'grid' ? ' vt-grid' : ''}`}>
          {shown.map((r) => {
            const wa = digits(r.buyer_phone)
            return (
              <li key={r.id} className="ds-line">
                <div>
                  <strong>{r.buyer_name} → {r.seller ? <Link to={`/seller/${r.seller.slug}`} target="_blank">{r.seller.display_name}</Link> : 'Removed seller'}</strong>
                  <span className="pt-small pt-muted">{r.service?.title || 'General request'} · {fmtDate(r.created_at)}{r.budget ? ` · budget ${r.budget}` : ''}</span>
                  <p>{r.message}</p>
                </div>
                <div className="ds-actions">
                  <select value={r.status} aria-label="Request status" onChange={(e) => run(supabase.from('service_requests').update({ status: e.target.value }).eq('id', r.id))}>
                    {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                  <Kebab
                    label={`Actions for the request by ${r.buyer_name}`}
                    items={[
                      { icon: Mail, label: 'Email buyer', href: `mailto:${r.buyer_email}` },
                      wa.length >= 8 && { icon: MessageCircle, label: 'WhatsApp buyer', href: `https://wa.me/${wa}` },
                      r.seller && { icon: User, label: 'Open seller profile', to: `/seller/${r.seller.slug}` },
                      { icon: Trash2, label: 'Delete', tone: 'bad', onClick: () => window.confirm('Delete this request permanently? The buyer and seller will no longer see it.') && run(supabase.from('service_requests').delete().eq('id', r.id)) },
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
