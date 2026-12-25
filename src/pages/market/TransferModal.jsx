import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { friendlyError } from '../../lib/useAuth'

const STORE = 'store'
const STATUS = { pending: 'waiting for check', rejected: 'not approved', hidden: 'hidden' }

/** Admin: give one or more products to another seller (or to AE Seller's own store). */
export default function TransferModal({ supabase, products, onClose, onDone }) {
  const [sellers, setSellers] = useState(null)
  const [q, setQ] = useState('')
  const [to, setTo] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const owners = new Set(products.map((p) => p.seller_id || STORE))
  const one = products.length === 1

  useEffect(() => {
    supabase
      .from('seller_profiles')
      .select('id, display_name, slug, status')
      .order('display_name')
      .limit(1000)
      .then(({ data, error: e }) => {
        if (e) setError(friendlyError(e))
        setSellers(data || [])
      })
  }, [supabase])

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !busy && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose, busy])

  const term = q.trim().toLowerCase()
  const options = [{ id: STORE, display_name: 'AE Seller (our own store)', slug: '' }, ...(sellers || [])]
    .filter((s) => !(one && owners.has(s.id)))
    .filter((s) => !term || `${s.display_name} ${s.slug}`.toLowerCase().includes(term))
  const picked = options.find((s) => s.id === to)

  const move = async (e) => {
    e.preventDefault()
    if (!picked) return
    const what = one ? `"${products[0].title}"` : `${products.length} products`
    if (!window.confirm(`Move ${what} to ${picked.display_name}?\n\nThe new owner can edit ${one ? 'it' : 'them'} from their dashboard. Past sales stay with the seller who made them.`)) return
    setBusy(true)
    const { data, error: e2 } = await supabase.rpc('admin_transfer_products', { p_ids: products.map((p) => p.id), p_seller: to === STORE ? null : to })
    setBusy(false)
    if (e2) return setError(friendlyError(e2))
    onDone(data ?? 0, picked.display_name)
  }

  return (
    <div className="modal-overlay" onClick={() => !busy && onClose()}>
      <form className="modal-card form-card tr-card" onClick={(e) => e.stopPropagation()} onSubmit={move} role="dialog" aria-modal="true" aria-labelledby="tr-title">
        <button type="button" className="modal-close" onClick={onClose} disabled={busy} aria-label="Close"><X size={16} strokeWidth={2} /></button>
        <h3 id="tr-title">Move to another seller</h3>
        <p className="sub">{one ? <>“{products[0].title}” now belongs to <b>{products[0].seller_name}</b>.</> : <>{products.length} products selected.</>}</p>
        <input type="search" className="tr-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search sellers by name" aria-label="Search sellers" autoFocus />
        <div className="tr-list" role="radiogroup" aria-label="New owner">
          {sellers === null ? (
            <p className="pt-muted pt-small">Loading sellers…</p>
          ) : options.length === 0 ? (
            <p className="pt-muted pt-small">No seller matches.</p>
          ) : (
            options.map((s) => (
              <label key={s.id} className={`tr-opt${to === s.id ? ' on' : ''}`}>
                <input type="radio" name="tr-to" value={s.id} checked={to === s.id} onChange={() => setTo(s.id)} />
                <span>
                  <strong>{s.display_name}</strong>
                  <span className="pt-small pt-muted">
                    {s.id === STORE ? 'Shown as “AE Seller Team”' : `@${s.slug}`}
                    {STATUS[s.status] && <> · {STATUS[s.status]}</>}
                  </span>
                </span>
              </label>
            ))
          )}
        </div>
        {picked && STATUS[picked.status] && <p className="pt-small ds-missing">This seller's profile is {STATUS[picked.status]}, so their products don't show in the store until the profile is approved.</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <button type="submit" className="btn" disabled={!picked || busy} style={{ width: '100%', justifyContent: 'center' }}>
          {busy ? 'Moving…' : picked ? `Move to ${picked.display_name}` : 'Choose the new owner'}
        </button>
      </form>
    </div>
  )
}
