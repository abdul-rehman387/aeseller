import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { friendlyError } from '../../lib/useAuth'
import { fmtDate } from '../portal/format'
import { SELLER_STATUS, sellerPath } from './data'
import { Avatar } from './Marketplace'

const FILTERS = [
  ['', 'All'],
  ['approved', 'Live'],
  ['rejected', 'Rejected'],
  ['hidden', 'Hidden'],
]

/** Admin panel > Marketplace: hide, restore and feature sellers (new ones are approved automatically). */
export default function AdminMarketplace({ supabase }) {
  const [status, setStatus] = useState('')
  const [rows, setRows] = useState(null)
  const [stats, setStats] = useState({})
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    let q = supabase.from('seller_profiles').select('*').order('created_at', { ascending: false }).limit(500)
    if (status) q = q.eq('status', status)
    const [s, svc, pf, rq] = await Promise.all([
      q,
      supabase.from('services').select('seller_id'),
      supabase.from('portfolio_items').select('seller_id'),
      supabase.from('service_requests').select('seller_id'),
    ])
    if (s.error) setError(friendlyError(s.error))
    else setError('')
    const tally = (r) => (r.data || []).reduce((m, x) => ((m[x.seller_id] = (m[x.seller_id] || 0) + 1), m), {})
    setStats({ services: tally(svc), portfolio: tally(pf), requests: tally(rq) })
    setRows(s.data || [])
  }, [supabase, status])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load() only sets state after awaiting the network
    load()
  }, [load])

  const update = async (row, patch) => {
    const { error: e } = await supabase.from('seller_profiles').update(patch).eq('id', row.id)
    if (e) return setError(friendlyError(e))
    load()
  }

  return (
    <div className="pt-card">
      <div className="pt-toolbar">
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter sellers">
          {FILTERS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <button className="btn btn-sm btn-ghost" onClick={load} title="Refresh">↻</button>
        <Link className="btn btn-sm btn-ghost" to="/seller/developers">Open developer directory</Link>
      </div>
      {error && <p className="form-error">{error}</p>}
      {rows === null ? (
        <p className="pt-muted">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="pt-muted">No sellers in this list.</p>
      ) : (
        <ul className="pt-list">
          {rows.map((r) => (
            <li key={r.id} className="mk-admin-row">
              <div className="mk-card-head">
                <Avatar url={r.avatar_url} name={r.display_name} size={48} />
                <div className="mk-card-title">
                  <strong>
                    <Link to={sellerPath(r.slug)} target="_blank">{r.display_name}</Link>
                    {r.featured && <span className="mk-featured">Featured</span>}
                    {r.verified && <span className="mk-featured alt">Verified</span>}
                  </strong>
                  <span>{r.headline || '-'}</span>
                  <span className="pt-small pt-muted">
                    {SELLER_STATUS[r.status]} · joined {fmtDate(r.created_at)} · {stats.services?.[r.id] || 0} services ·{' '}
                    {stats.portfolio?.[r.id] || 0} projects · {stats.requests?.[r.id] || 0} requests
                  </span>
                </div>
              </div>
              <div className="mk-row-btns">
                {r.status !== 'approved' && <button className="btn btn-sm" onClick={() => update(r, { status: 'approved' })}>{r.status === 'pending' ? 'Approve' : 'Make live'}</button>}
                {r.status === 'approved' && <button className="btn btn-sm btn-ghost" onClick={() => update(r, { status: 'hidden' })}>Hide</button>}
                <button className="btn btn-sm btn-ghost" onClick={() => update(r, { verified: !r.verified })}>{r.verified ? 'Remove badge' : 'Verify'}</button>
                {r.status === 'approved' && (
                  <button className="btn btn-sm btn-ghost" onClick={() => update(r, { featured: !r.featured })}>
                    {r.featured ? 'Unfeature' : 'Feature'}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
