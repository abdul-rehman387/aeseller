import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import useAuth, { friendlyError } from '../../lib/useAuth'
import { Avatar } from './Marketplace'
import { POST_STATUS, digits, money, safeUrl } from './data'

/** /marketplace/:slug - one seller's public page. */
export default function SellerPage() {
  const { slug } = useParams()
  const auth = useAuth()
  const { loading: authLoading, user, profile, supabase } = auth
  const [state, setState] = useState({ loading: true })
  const [requestFor, setRequestFor] = useState(undefined) // undefined = closed, null = general, id = service

  useEffect(() => {
    if (!supabase) return
    let active = true
    ;(async () => {
      const { data: seller, error } = await supabase.from('seller_profiles').select('*').eq('slug', slug).maybeSingle()
      if (!active) return
      if (error || !seller) return setState({ loading: false, error: error ? friendlyError(error) : 'not-found' })
      const [p, s, c] = await Promise.all([
        supabase.from('portfolio_items').select('*').eq('seller_id', seller.id).order('sort').order('created_at'),
        supabase.from('services').select('*').eq('seller_id', seller.id).eq('active', true).order('created_at'),
        user ? supabase.from('seller_contacts').select('*').eq('id', seller.id).maybeSingle() : Promise.resolve({ data: null }),
      ])
      if (!active) return
      setState({ loading: false, seller, portfolio: p.data || [], services: s.data || [], contact: c.data })
      document.title = `${seller.display_name}${seller.headline ? ` - ${seller.headline}` : ''} | AE Seller Marketplace`
    })()
    return () => {
      active = false
    }
  }, [supabase, slug, user])

  // Jump to a service when linked as /marketplace/x#service-12
  useEffect(() => {
    if (state.loading || !window.location.hash) return
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [state.loading])

  if (authLoading || state.loading) {
    return (
      <section className="portal">
        <div className="wrap"><p className="pt-muted pt-pad" role="status">Loading profile…</p></div>
      </section>
    )
  }

  if (state.error) {
    return (
      <section className="portal">
        <div className="wrap">
          <div className="pt-card pt-center">
            <h1 className="mk-h1-sm">{state.error === 'not-found' ? 'Seller not found' : 'Something went wrong'}</h1>
            <p className="pt-muted">{state.error === 'not-found' ? 'This profile does not exist or is not public yet.' : state.error}</p>
            <Link className="btn" to="/marketplace/developers">Back to developers</Link>
          </div>
        </div>
      </section>
    )
  }

  const { seller, portfolio, services, contact } = state
  const isOwner = user?.id === seller.id
  const links = [
    ['Website', safeUrl(seller.website)],
    ['GitHub', safeUrl(seller.github)],
    ['LinkedIn', safeUrl(seller.linkedin)],
  ].filter(([, u]) => u)

  return (
    <section className="portal mk-profile">
      <div className="wrap">
        <p className="crumb">
          <Link to="/">Home</Link>
          <span className="sep">/</span>
          <Link to="/marketplace">Marketplace</Link>
          <span className="sep">/</span>
          <Link to="/marketplace/developers">Developers</Link>
          <span className="sep">/</span>
          <span className="cur">{seller.display_name}</span>
        </p>

        {isOwner && seller.status !== 'approved' && (
          <p className="pt-warn">Only you can see this page: your profile is {seller.status === 'pending' ? 'on hold' : seller.status === 'hidden' ? 'hidden by an admin' : 'not approved'}. Please contact AE Seller.</p>
        )}

        <div className="mk-profile-grid">
          <div>
            <div className="pt-card mk-profile-head">
              <Avatar url={seller.avatar_url} name={seller.display_name} size={96} />
              <div>
                <h1>{seller.display_name}</h1>
                {seller.headline && <p className="mk-headline">{seller.headline}</p>}
                <p className="pt-muted pt-small">
                  {[seller.city, seller.country].filter(Boolean).join(', ') || 'Remote'}
                  {seller.years_experience ? ` · ${seller.years_experience}+ years experience` : ''}
                  {seller.hourly_rate ? ` · ${money(seller.hourly_rate, seller.currency)}/hr` : ''}
                  {' · '}
                  <span className={seller.available ? 'mk-ok' : 'mk-busy'}>{seller.available ? 'Available for work' : 'Currently busy'}</span>
                </p>
                {seller.skills?.length > 0 && (
                  <div className="mk-tags">{seller.skills.map((k) => <span key={k}>{k}</span>)}</div>
                )}
              </div>
            </div>

            {seller.bio && (
              <div className="pt-card">
                <h2>About</h2>
                <p className="mk-bio">{seller.bio}</p>
              </div>
            )}

            <div className="pt-card">
              <h2>Services</h2>
              {services.length === 0 ? (
                <p className="pt-muted">No services listed yet - send a general request instead.</p>
              ) : (
                <div className="mk-services">
                  {services.map((s) => (
                    <div key={s.id} id={`service-${s.id}`} className="mk-service">
                      <div>
                        {s.category && <span className="mk-cat">{s.category}</span>}
                        {s.status !== 'approved' && <span className={`pt-badge mk-post-${s.status}`}>{POST_STATUS[s.status]}</span>}
                        <h3>{s.title}</h3>
                        {s.description && <p className="mk-bio">{s.description}</p>}
                      </div>
                      <div className="mk-service-side">
                        <b>{s.price_from ? `From ${money(s.price_from, s.currency)}` : 'Price on request'}</b>
                        {s.delivery_days && <span className="pt-muted pt-small">{s.delivery_days} day delivery</span>}
                        {!isOwner && <button className="btn btn-sm" onClick={() => setRequestFor(s.id)}>Request</button>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-card">
              <h2>Portfolio</h2>
              {portfolio.length === 0 ? (
                <p className="pt-muted">No portfolio items yet.</p>
              ) : (
                <div className="mk-portfolio">
                  {portfolio.map((p) => {
                    const link = safeUrl(p.link)
                    return (
                      <article key={p.id} className="mk-work">
                        {p.image_url && <img src={p.image_url} alt={p.title} loading="lazy" />}
                        <div className="mk-work-body">
                          <h3>{p.title}</h3>
                          {p.status !== 'approved' && <span className={`pt-badge mk-post-${p.status}`}>{POST_STATUS[p.status]}</span>}
                          {p.description && <p>{p.description}</p>}
                          {p.tech?.length > 0 && <div className="mk-tags">{p.tech.map((t) => <span key={t}>{t}</span>)}</div>}
                          {link && <a href={link} target="_blank" rel="noopener noreferrer nofollow ugc">View project →</a>}
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </div>
          </div>

          <aside>
            <div className="pt-card mk-contact">
              <h2>Contact {seller.display_name.split(' ')[0]}</h2>
              {!user ? (
                <>
                  <p className="pt-muted">Sign in to see contact details and send a request. It's free.</p>
                  <Link className="btn" to={`/login?next=${encodeURIComponent(`/marketplace/${seller.slug}`)}`}>Sign in</Link>
                  <p className="pt-small pt-muted" style={{ marginTop: 10 }}>No account? <Link to="/signup">Create one</Link></p>
                </>
              ) : (
                <>
                  {contact && (contact.email || contact.phone || contact.whatsapp) ? (
                    <ul className="mk-contact-list">
                      {contact.email && <li>Email: <a href={`mailto:${contact.email}`}>{contact.email}</a></li>}
                      {contact.phone && <li>Phone: <a href={`tel:${contact.phone}`}>{contact.phone}</a></li>}
                      {contact.whatsapp && digits(contact.whatsapp).length >= 8 && (
                        <li><a href={`https://wa.me/${digits(contact.whatsapp)}`} target="_blank" rel="noopener noreferrer">Chat on WhatsApp</a></li>
                      )}
                    </ul>
                  ) : (
                    <p className="pt-muted">This seller hasn't added contact details - send a request below.</p>
                  )}
                  {!isOwner && <button className="btn" onClick={() => setRequestFor(null)}>Send a request</button>}
                  {isOwner && <Link className="btn btn-ghost" to="/account?tab=seller">Edit my profile</Link>}
                </>
              )}
              {links.length > 0 && (
                <div className="mk-links">
                  {links.map(([label, url]) => (
                    <a key={label} href={url} target="_blank" rel="noopener noreferrer nofollow ugc">{label}</a>
                  ))}
                </div>
              )}
            </div>
            {requestFor !== undefined && user && !isOwner && (
              <RequestForm
                supabase={supabase}
                user={user}
                profile={profile}
                seller={seller}
                service={services.find((s) => s.id === requestFor) || null}
                onClose={() => setRequestFor(undefined)}
              />
            )}
            {requestFor !== undefined && !user && (
              <div className="pt-card">
                <p className="pt-muted">Please <Link to={`/login?next=${encodeURIComponent(`/marketplace/${seller.slug}`)}`}>sign in</Link> to send a request.</p>
              </div>
            )}
          </aside>
        </div>
      </div>
    </section>
  )
}

function RequestForm({ supabase, user, profile, seller, service, onClose }) {
  const [f, setF] = useState({
    name: profile?.full_name || '',
    email: user.email || '',
    phone: profile?.phone || '',
    budget: '',
    message: '',
  })
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const on = (e) => setF((s) => ({ ...s, [e.target.name]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    const { error: e2 } = await supabase.from('service_requests').insert({
      seller_id: seller.id,
      service_id: service?.id ?? null,
      buyer_id: user.id,
      buyer_name: f.name.trim(),
      buyer_email: f.email.trim(),
      buyer_phone: f.phone.trim() || null,
      budget: f.budget.trim() || null,
      message: f.message.trim(),
    })
    setBusy(false)
    if (e2) {
      return setError(/row-level security/i.test(e2.message) ? 'You have sent too many requests today. Please try again tomorrow.' : friendlyError(e2))
    }
    setSent(true)
  }

  return (
    <div className="pt-card form-card mk-request">
      <h2>{service ? `Request: ${service.title}` : 'Send a request'}</h2>
      {sent ? (
        <>
          <p className="pt-notice" role="status">
            Sent! {seller.display_name} now has your contact details and will get back to you. You can track it under
            My Account → Requests.
          </p>
          <button className="btn btn-sm" onClick={onClose}>Close</button>
        </>
      ) : (
        <form onSubmit={submit}>
          <p className="pt-small pt-muted">Your name, email and phone are shared with this seller so they can contact you.</p>
          <div className="fld"><input name="name" value={f.name} onChange={on} placeholder="Your name*" required maxLength={120} /></div>
          <div className="fld"><input name="email" type="email" value={f.email} onChange={on} placeholder="Email*" required maxLength={200} /></div>
          <div className="fld"><input name="phone" value={f.phone} onChange={on} placeholder="Phone / WhatsApp" maxLength={40} /></div>
          <div className="fld"><input name="budget" value={f.budget} onChange={on} placeholder="Budget (optional)" maxLength={80} /></div>
          <div className="fld"><textarea name="message" value={f.message} onChange={on} placeholder="Describe what you need*" rows={4} required minLength={5} maxLength={3000} /></div>
          <div className="mk-row-btns">
            <button className="btn btn-sm" disabled={busy}>{busy ? 'Sending…' : 'Send request'}</button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={onClose}>Cancel</button>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
        </form>
      )}
    </div>
  )
}
