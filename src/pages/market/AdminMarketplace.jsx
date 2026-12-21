import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BadgeCheck, BadgeX, Banknote, ExternalLink, EyeOff, Star, StarOff } from 'lucide-react'
import { Kebab, ViewToggle, useView } from '../../components/ViewTools'
import { friendlyError } from '../../lib/useAuth'
import { fmtDate } from '../portal/format'
import { Loading } from '../portal/ui'
import { PAYOUT_METHODS } from './sales'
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
  const [view, setView] = useView('admin-sellers')
  const [rows, setRows] = useState(null)
  const [stats, setStats] = useState({})
  const [error, setError] = useState('')
  const [payout, setPayout] = useState(null) // { id, row }: the open payment details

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

  const showPayout = async (id) => {
    const { data, error: e } = await supabase.from('seller_payouts').select('*').eq('id', id).maybeSingle()
    if (e) return setError(friendlyError(e))
    setPayout({ id, row: data })
  }

  return (
    <div className="pt-card">
      <div className="pt-toolbar">
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter sellers">
          {FILTERS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <button className="btn btn-sm btn-ghost" onClick={load} title="Refresh">↻</button>
        <ViewToggle view={view} onChange={setView} />
        <Link className="btn btn-sm btn-ghost" to="/seller/developers">Open developer directory</Link>
      </div>
      {error && <p className="form-error">{error}</p>}
      {rows === null ? (
        <Loading />
      ) : rows.length === 0 ? (
        <p className="pt-muted">No sellers in this list.</p>
      ) : (
        <ul className={`pt-list${view === 'grid' ? ' vt-grid' : ''}`}>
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
              {payout?.id === r.id && <PayoutDetails row={payout.row} onClose={() => setPayout(null)} />}
              <div className="mk-row-btns">
                {r.status !== 'approved' && <button className="btn btn-sm" onClick={() => update(r, { status: 'approved' })}>{r.status === 'pending' ? 'Approve' : 'Make live'}</button>}
                <Link className="btn btn-sm btn-ghost" to={sellerPath(r.slug)} target="_blank">View profile</Link>
                <Kebab
                  label={`Actions for ${r.display_name}`}
                  items={[
                    { icon: ExternalLink, label: 'Open profile', to: sellerPath(r.slug) },
                    { icon: Banknote, label: 'Payment details', onClick: () => showPayout(r.id) },
                    { icon: r.verified ? BadgeX : BadgeCheck, label: r.verified ? 'Remove verified badge' : 'Verify', onClick: () => update(r, { verified: !r.verified }) },
                    r.status === 'approved' && { icon: r.featured ? StarOff : Star, label: r.featured ? 'Unfeature' : 'Feature', onClick: () => update(r, { featured: !r.featured }) },
                    r.status === 'approved' && { icon: EyeOff, label: 'Hide', tone: 'bad', onClick: () => update(r, { status: 'hidden' }) },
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

function PayoutDetails({ row, onClose }) {
  return (
    <div className="st-payout">
      {row ? (
        <dl className="pt-facts">
          <div><dt>Pay by</dt><dd>{PAYOUT_METHODS[row.method]?.label || row.method}</dd></div>
          <div><dt>Name</dt><dd>{row.account_name}</dd></div>
          {row.bank_name && <div><dt>Bank</dt><dd>{row.bank_name}</dd></div>}
          <div><dt>{PAYOUT_METHODS[row.method]?.number || 'Account'}</dt><dd>{row.account_number}</dd></div>
          {row.swift && <div><dt>SWIFT</dt><dd>{row.swift}</dd></div>}
          {row.country && <div><dt>Country</dt><dd>{row.country}</dd></div>}
          <div><dt>Last changed</dt><dd>{fmtDate(row.updated_at)}</dd></div>
        </dl>
      ) : (
        <p className="pt-small pt-muted">This seller has not added payment details yet.</p>
      )}
      <button type="button" className="pt-link" onClick={onClose}>Close</button>
    </div>
  )
}
