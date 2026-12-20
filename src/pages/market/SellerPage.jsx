import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  Award, BadgeCheck, Briefcase, ChevronLeft, ChevronRight, ExternalLink, GraduationCap, Languages, Link2, MapPin,
  Link as LinkIcon, List, Pencil, Play, Plus, Send, Share2, ShieldCheck,
} from 'lucide-react'
import useAuth, { friendlyError } from '../../lib/useAuth'
import ShareDialog from '../../components/ShareDialog'
import { Kebab, ViewToggle, useView } from '../../components/ViewTools'
import { Avatar } from './Marketplace'
import ProductCard, { Stars } from './ProductCard'
import { PRODUCT_LIST_COLS } from './catalog'
import { useShop } from './shop'
import { POST_STATUS, digits, localTime, money, safeUrl, sellerPath, youtubeId } from './data'

const EDIT = '/account?tab=seller'

/** /seller/:slug - one seller's public page. The seller also sees edit links, and can switch to the public view. */
export default function SellerPage() {
  const { slug } = useParams()
  const auth = useAuth()
  const shopState = useShop()
  const { loading: authLoading, user, profile, supabase } = auth
  const [state, setState] = useState({ loading: true })
  const [requestFor, setRequestFor] = useState(undefined) // undefined = closed, null = general, id = service
  const [publicView, setPublicView] = useState(false)
  const [workView, setWorkView] = useView('profile-portfolio', 'grid')
  const [serviceView, setServiceView] = useView('profile-services')

  useEffect(() => {
    if (!supabase) return
    let active = true
    ;(async () => {
      const { data: seller, error } = await supabase.from('seller_profiles').select('*').eq('slug', slug).maybeSingle()
      if (!active) return
      if (error || !seller) return setState({ loading: false, error: error ? friendlyError(error) : 'not-found' })
      const [p, s, c, d, r] = await Promise.all([
        supabase.from('portfolio_items').select('*').eq('seller_id', seller.id).order('sort').order('created_at'),
        supabase.from('services').select('*').eq('seller_id', seller.id).eq('active', true).order('created_at'),
        user ? supabase.from('seller_contacts').select('*').eq('id', seller.id).maybeSingle() : Promise.resolve({ data: null }),
        supabase.from('products').select(PRODUCT_LIST_COLS).eq('seller_id', seller.id).eq('status', 'published').order('created_at', { ascending: false }).limit(24),
        supabase.rpc('seller_record', { p_seller: seller.id }),
      ])
      if (!active) return
      setState({ loading: false, seller, portfolio: p.data || [], services: s.data || [], contact: c.data, products: d.data || [], record: r.data })
      document.title = `${seller.display_name}${seller.headline ? ` - ${seller.headline}` : ''} | AE Seller Marketplace`
    })()
    return () => {
      active = false
    }
  }, [supabase, slug, user])

  // Jump to a service when linked as /seller/x#service-12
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
            <Link className="btn" to="/seller/developers">Back to developers</Link>
          </div>
        </div>
      </section>
    )
  }

  const { seller, contact, products, record } = state
  const isOwner = user?.id === seller.id
  const own = isOwner && !publicView // shows edit links and empty sections
  const visible = (list) => (own ? list : list.filter((x) => x.status === 'approved'))
  const services = visible(state.services)
  const portfolio = visible(state.portfolio)
  const list = (k) => (Array.isArray(seller[k]) ? seller[k] : [])
  const links = [
    ['Website', safeUrl(seller.website)],
    ['GitHub', safeUrl(seller.github)],
    ['LinkedIn', safeUrl(seller.linkedin)],
  ].filter(([, u]) => u)
  const time = localTime(seller.timezone)
  const signIn = `/login?next=${encodeURIComponent(sellerPath(seller.slug))}`
  const contactMe = () => {
    setRequestFor(null)
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
  const ask = (id) => {
    setRequestFor(id)
    setTimeout(() => document.getElementById('request')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60)
  }

  return (
    <section className="portal mk-profile">
      <div className="wrap">
        {isOwner && seller.status !== 'approved' && (
          <p className="pt-warn">Only you can see this page: your profile is {seller.status === 'pending' ? 'on hold' : seller.status === 'hidden' ? 'hidden by an admin' : 'not approved'}. Please contact AE Seller.</p>
        )}

        <div className="sp">
          <div className="sp-head">
            <div className="sp-who">
              <Avatar url={seller.avatar_url} name={seller.display_name} size={96} />
              <div>
                <h1>
                  {seller.display_name}
                  {seller.verified && <BadgeCheck className="sp-verified" size={24} role="img" aria-label="Verified by AE Seller" />}
                </h1>
                <p className="sp-place">
                  <MapPin size={16} aria-hidden="true" /> {[seller.city, seller.country].filter(Boolean).join(', ') || 'Remote'}
                  {time && <span> – {time} local time</span>}
                </p>
                <p className="sp-pills">
                  <span className={seller.available ? 'on' : ''}>{seller.available ? 'Available now' : 'Currently busy'}</span>
                  {record?.reviews > 0 && <span className="star"><Stars value={record.rating} count={record.reviews} size={15} /></span>}
                </p>
              </div>
            </div>
            <div className="sp-actions">
              {isOwner ? (
                <>
                  <button type="button" className="btn btn-sm btn-ghost" onClick={() => setPublicView((v) => !v)}>{publicView ? 'Back to editing' : 'See public view'}</button>
                  <Link className="btn btn-sm" to={EDIT}>Profile settings</Link>
                </>
              ) : user ? (
                <button type="button" className="btn btn-sm" onClick={contactMe}>Contact me</button>
              ) : (
                <Link className="btn btn-sm" to={signIn}>Sign in to contact</Link>
              )}
              <ShareButton seller={seller} />
              {isOwner && (
                <Kebab
                  label="Profile actions"
                  items={[
                    { icon: Pencil, label: 'Edit contact details', to: `${EDIT}#contact-details` },
                    { icon: Plus, label: 'Add a service', to: `${EDIT}#services` },
                    { icon: Plus, label: 'Add a project', to: `${EDIT}#portfolio` },
                    { icon: List, label: 'My listings', to: '/account?tab=listings' },
                    { icon: Send, label: 'Requests from buyers', to: '/account?tab=requests' },
                  ]}
                />
              )}
            </div>
          </div>

          <div className="sp-body">
            <aside className="sp-side">
              <dl className="sp-stats">
                <div><dt>{record?.reviews ? Number(record.rating).toFixed(1) : '–'}</dt><dd>Rating</dd></div>
                <div><dt>{record?.reviews ?? 0}</dt><dd>Reviews</dd></div>
                <div><dt>{record?.sold ?? 0}</dt><dd>Products sold</dd></div>
              </dl>

              <div id="contact" className="sp-contact">
                <h2>Contact {seller.display_name.split(' ')[0]}</h2>
                {!user ? (
                  <>
                    <p className="pt-muted pt-small">Sign in to see contact details and send a request. It's free.</p>
                    <Link className="btn btn-sm" to={signIn}>Sign in</Link>
                    <p className="pt-small pt-muted">No account? <Link to={`/signup?next=${encodeURIComponent(sellerPath(seller.slug))}`}>Create one</Link></p>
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
                      <p className="pt-muted pt-small">{isOwner ? 'No contact details yet.' : "This seller hasn't added contact details - send a request."}</p>
                    )}
                    {isOwner ? <Link className="btn btn-sm btn-ghost" to={`${EDIT}#contact-details`}>Edit contact details</Link> : <button type="button" className="btn btn-sm" onClick={() => ask(null)}>Send a request</button>}
                  </>
                )}
              </div>

              <Video url={seller.video_url} name={seller.display_name} own={own} />

              {(own || seller.hours_per_week) && (
                <Side title="Hours per week" own={own} to="#about-work"><p>{seller.hours_per_week || 'Not set'}</p></Side>
              )}
              {(own || seller.response_time) && (
                <Side title="Usually replies" own={own} to="#about-work"><p>{seller.response_time || 'Not set'}</p></Side>
              )}
              {(own || list('languages').length > 0) && (
                <Side title="Languages" icon={Languages} own={own} to="#languages">
                  {list('languages').length === 0 && <p className="pt-muted">None added</p>}
                  {list('languages').map((l, i) => <p key={i}><b>{l.name}</b>{l.level && `: ${l.level}`}</p>)}
                </Side>
              )}
              <Side title="Verification" icon={ShieldCheck}>
                <p>{seller.verified ? <><BadgeCheck className="sp-verified" size={16} aria-hidden="true" /> Verified by AE Seller</> : 'Not verified yet'}</p>
                {own && !seller.verified && <p className="pt-small pt-muted">Want the badge? <Link to="/account?tab=messages">Message us</Link>.</p>}
                <p className="pt-small pt-muted">Member since {new Date(seller.created_at).toLocaleDateString('en', { month: 'long', year: 'numeric' })}</p>
              </Side>
              {(own || list('education').length > 0) && (
                <Side title="Education" icon={GraduationCap} own={own} to="#education">
                  {list('education').length === 0 && <p className="pt-muted">None added</p>}
                  {list('education').map((e, i) => (
                    <div key={i} className="sp-edu"><b>{e.school}</b>{e.degree && <span>{e.degree}</span>}{e.years && <span>{e.years}</span>}</div>
                  ))}
                </Side>
              )}
              {(own || links.length > 0) && (
                <Side title="Linked accounts" icon={Link2} own={own} to="#links">
                  {links.length === 0 && <p className="pt-muted">None added</p>}
                  {links.map(([label, url]) => <p key={label}><a href={url} target="_blank" rel="noopener noreferrer nofollow ugc">{label} <ExternalLink size={13} aria-hidden="true" /></a></p>)}
                </Side>
              )}
            </aside>

            <div className="sp-main">
              <section>
                <div className="sp-title">
                  <h2 className="sp-headline">{seller.headline || (own ? 'Add a headline, e.g. “Shopify and WooCommerce developer”' : 'Seller on AE Seller')}</h2>
                  {seller.hourly_rate > 0 && <strong className="sp-rate">{money(seller.hourly_rate, seller.currency)}/hr</strong>}
                  {own && <EditLink label="Edit headline, rate and description" />}
                </div>
                {seller.years_experience > 0 && <p className="pt-small pt-muted">{seller.years_experience}+ years of experience</p>}
                {seller.bio ? <More text={seller.bio} limit={420} /> : own && <p className="pt-muted">Tell buyers what you do and what you have built.</p>}
              </section>

              {requestFor !== undefined && user && !isOwner && (
                <section id="request">
                  <RequestForm
                    key={String(requestFor)}
                    supabase={supabase}
                    user={user}
                    profile={profile}
                    seller={seller}
                    service={services.find((s) => s.id === requestFor) || null}
                    onClose={() => setRequestFor(undefined)}
                  />
                </section>
              )}

              {(own || portfolio.length > 0) && (
                <Section title="Portfolio" own={own} to="#portfolio" tools={portfolio.length > 0 && <ViewToggle view={workView} onChange={setWorkView} label="Portfolio layout" />}>
                  {portfolio.length === 0 ? <p className="pt-muted">Add screenshots of your best projects.</p> : <Portfolio items={portfolio} view={workView} own={own} />}
                </Section>
              )}

              <Section title="Work history" id="work-history">
                {!record?.history?.length ? (
                  <p className="pt-muted">{own ? 'Reviews from your buyers appear here. Ask a buyer to open My Account > Requests and press “Leave a review”.' : 'No reviews yet.'}</p>
                ) : (
                  <History items={record.history} />
                )}
              </Section>

              {(own || seller.skills?.length > 0) && (
                <Section title="Skills" own={own}>
                  {seller.skills?.length ? <div className="mk-tags">{seller.skills.map((k) => <span key={k}>{k}</span>)}</div> : <p className="pt-muted">Add the skills buyers search for.</p>}
                </Section>
              )}

              {(own || services.length > 0) && (
                <Section title="Services" own={own} to="#services" tools={services.length > 0 && <ViewToggle view={serviceView} onChange={setServiceView} label="Services layout" />}>
                  {services.length === 0 && <p className="pt-muted">Offer a service with a starting price and delivery time.</p>}
                  <div className={`sp-services${serviceView === 'grid' ? ' grid-view' : ''}`}>
                  {services.map((s) => (
                    <article key={s.id} id={`service-${s.id}`} className="sp-service">
                      {s.image_url ? <img src={s.image_url} alt="" loading="lazy" /> : <span className="sp-noimg" aria-hidden="true"><Briefcase size={28} /></span>}
                      <div>
                        {s.category && <span className="mk-cat">{s.category}</span>}
                        <div className="vt-head">
                          <h3>{s.title}</h3>
                          <Kebab
                            label={`Actions for ${s.title}`}
                            items={[
                              own && { icon: Pencil, label: 'Edit', to: `${EDIT}#services` },
                              !isOwner && { icon: Send, label: 'Request this', ...(user ? { onClick: () => ask(s.id) } : { to: signIn }) },
                              { icon: LinkIcon, label: 'Copy link', onClick: () => navigator.clipboard?.writeText(`https://aeseller.com${sellerPath(seller.slug)}#service-${s.id}`).catch(() => {}) },
                            ]}
                          />
                        </div>
                        {s.status !== 'approved' && <span className={`pt-badge mk-post-${s.status}`}>{POST_STATUS[s.status]}</span>}
                        {s.description && <More text={s.description} limit={180} />}
                        <p className="sp-price">
                          <b>{s.price_from ? `From ${money(s.price_from, s.currency)}` : 'Price on request'}</b>
                          {s.delivery_days && <span>{s.delivery_days} day{s.delivery_days === 1 ? '' : 's'} delivery</span>}
                        </p>
                        {!isOwner && (user ? <button type="button" className="btn btn-sm btn-ghost" onClick={() => ask(s.id)}>Request this</button> : <Link className="btn btn-sm btn-ghost" to={signIn}>Sign in to request</Link>)}
                      </div>
                    </article>
                  ))}
                  </div>
                </Section>
              )}

              {(own || products.length > 0) && (
                <Section title="Digital products" own={own} href="/account?tab=listings">
                  {products.length === 0 ? <p className="pt-muted">Sell templates, guides or other files.</p> : (
                    <div className="st-grid grid sp-products">{products.map((p) => <ProductCard key={p.id} p={p} state={shopState} />)}</div>
                  )}
                </Section>
              )}
            </div>
          </div>
        </div>

        {(own || list('certifications').length > 0) && (
          <Card title="Certifications" own={own} to="#certifications">
            {list('certifications').length === 0 && <p className="pt-muted">None added yet.</p>}
            {list('certifications').map((c, i) => {
              const link = safeUrl(c.link)
              return (
                <div key={i} className="sp-entry sp-cert">
                  <Award size={34} aria-hidden="true" />
                  <div>
                    <h3>{c.name}</h3>
                    {c.provider && <p>Provider: {c.provider}</p>}
                    {c.date && <p>Issued: {c.date}</p>}
                    {link && <p><a href={link} target="_blank" rel="noopener noreferrer nofollow ugc">View certificate</a></p>}
                  </div>
                </div>
              )
            })}
          </Card>
        )}
        <Entries title="Employment history" items={list('employment')} own={own} to="#employment" head={(e) => [e.title, e.company].filter(Boolean).join(' | ')} />
        <Entries title="Other experience" items={list('experience')} own={own} to="#experience" head={(e) => e.title} />
      </div>
    </section>
  )
}

function EditLink({ to = '', href, label }) {
  return <Link className="sp-edit" to={href || EDIT + to} aria-label={label} title={label}><Pencil size={15} /></Link>
}

function Side({ title, icon: Icon, own, to, children }) {
  return (
    <div className="sp-block">
      <h2>{Icon && <Icon size={17} aria-hidden="true" />}{title}{own && to && <EditLink to={to} label={`Edit ${title.toLowerCase()}`} />}</h2>
      {children}
    </div>
  )
}

function Section({ title, own, to, href, id, tools, children }) {
  return (
    <section id={id}>
      <div className="sp-sec-head"><h2>{title}</h2>{tools}{own && <EditLink to={to} href={href} label={`Edit ${title.toLowerCase()}`} />}</div>
      {children}
    </section>
  )
}

function Card({ title, own, to, children }) {
  return (
    <div className="sp sp-card">
      <div className="sp-sec-head"><h2>{title}</h2>{own && <EditLink to={to} label={`Edit ${title.toLowerCase()}`} />}</div>
      {children}
    </div>
  )
}

function Entries({ title, items, own, to, head }) {
  if (!own && items.length === 0) return null
  return (
    <Card title={title} own={own} to={to}>
      {items.length === 0 && <p className="pt-muted">None added yet.</p>}
      {items.map((e, i) => (
        <div key={i} className="sp-entry">
          <h3>{head(e)}</h3>
          {e.dates && <p>{e.dates}</p>}
          {e.text && <More text={e.text} limit={320} />}
        </div>
      ))}
    </Card>
  )
}

function More({ text, limit }) {
  const [open, setOpen] = useState(false)
  const long = text.length > limit + 60
  return (
    <div className="sp-more">
      <p className="mk-bio">{long && !open ? `${text.slice(0, limit).replace(/\s+\S*$/, '')}…` : text}</p>
      {long && <button type="button" className="pt-link" onClick={() => setOpen((v) => !v)} aria-expanded={open}>{open ? 'less' : 'more'}</button>}
    </div>
  )
}

function ShareButton({ seller }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className="sp-share" onClick={() => setOpen(true)} aria-haspopup="dialog">Share <Share2 size={16} /></button>
      {open && (
        <ShareDialog
          heading={`Share ${seller.display_name}’s profile`}
          name={seller.display_name}
          text={seller.headline}
          url={`https://aeseller.com${sellerPath(seller.slug)}`}
          avatar={<Avatar url={seller.avatar_url} name={seller.display_name} size={56} />}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  )
}

function Video({ url, name, own }) {
  const [playing, setPlaying] = useState(false)
  const id = youtubeId(url)
  const link = safeUrl(url)
  if (!link && !own) return null
  return (
    <Side title={`Meet ${name.split(' ')[0]}`} own={own} to="#about-work">
      {!link ? (
        <p className="pt-muted">Add a short intro video.</p>
      ) : !id ? (
        <p><a href={link} target="_blank" rel="noopener noreferrer nofollow ugc">Watch the video <ExternalLink size={13} aria-hidden="true" /></a></p>
      ) : playing ? (
        <iframe className="sp-video" src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`} title={`Video by ${name}`} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
      ) : (
        <button type="button" className="sp-video" onClick={() => setPlaying(true)} aria-label={`Play the video by ${name}`}>
          <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" />
          <span><Play size={22} /></span>
        </button>
      )}
    </Side>
  )
}

function Pager({ page, pages, onPage }) {
  if (pages < 2) return null
  return (
    <div className="sp-pager">
      <button type="button" onClick={() => onPage(page - 1)} disabled={page === 0} aria-label="Previous page"><ChevronLeft size={17} /></button>
      <span>{page + 1} of {pages}</span>
      <button type="button" onClick={() => onPage(page + 1)} disabled={page === pages - 1} aria-label="Next page"><ChevronRight size={17} /></button>
    </div>
  )
}

function Portfolio({ items, view, own }) {
  const [page, setPage] = useState(0)
  const size = 6
  return (
    <>
      <div className={`mk-portfolio${view === 'list' ? ' list' : ''}`}>
        {items.slice(page * size, (page + 1) * size).map((p) => {
          const link = safeUrl(p.link)
          return (
            <article key={p.id} className="mk-work">
              {p.image_url && <img src={p.image_url} alt={p.title} loading="lazy" />}
              <div className="mk-work-body">
                <div className="vt-head">
                  <h3>{p.title}</h3>
                  {own && <Kebab label={`Actions for ${p.title}`} items={[{ icon: Pencil, label: 'Edit', to: `${EDIT}#portfolio` }, link && { icon: ExternalLink, label: 'Open project link', href: link }]} />}
                </div>
                {p.status !== 'approved' && <span className={`pt-badge mk-post-${p.status}`}>{POST_STATUS[p.status]}</span>}
                {p.description && <More text={p.description} limit={120} />}
                {p.tech?.length > 0 && <div className="mk-tags">{p.tech.map((t) => <span key={t}>{t}</span>)}</div>}
                {link && <a href={link} target="_blank" rel="noopener noreferrer nofollow ugc">View project →</a>}
              </div>
            </article>
          )
        })}
      </div>
      <Pager page={page} pages={Math.ceil(items.length / size)} onPage={setPage} />
    </>
  )
}

function History({ items }) {
  const [page, setPage] = useState(0)
  const size = 5
  return (
    <>
      <ul className="sp-history">
        {items.slice(page * size, (page + 1) * size).map((h) => (
          <li key={h.id}>
            <h3>{h.title}</h3>
            <p className="sp-hmeta"><Stars value={h.rating} size={15} /> <b>{Number(h.rating).toFixed(1)}</b> · {new Date(h.started).toLocaleDateString('en', { month: 'short', year: 'numeric' })} · {h.author}</p>
            {h.comment && <p className="sp-quote">“{h.comment}”</p>}
            {h.category && <div className="mk-tags"><span>{h.category}</span></div>}
          </li>
        ))}
      </ul>
      <Pager page={page} pages={Math.ceil(items.length / size)} onPage={setPage} />
    </>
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
    <div className="form-card mk-request">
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
