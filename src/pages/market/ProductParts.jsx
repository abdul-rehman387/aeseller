// Sections of the product page (/marketplace/product/:slug).
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { BadgeCheck, ChevronLeft, ChevronRight, Clock, Expand, MapPin, MessageCircle, X } from 'lucide-react'
import { Avatar } from './Marketplace'
import { CategoryIcon, Stars } from './ProductCard'
import { localTime, sellerPath } from './data'
import { descriptionBlocks } from './productText'

/** Pictures: whole image always visible, arrows, small pictures and a full-screen view. */
export function Gallery({ images, title, icon }) {
  const [at, setAt] = useState(0)
  const [big, setBig] = useState(false)
  const dialog = useRef(null)
  const many = images.length > 1
  const step = (n) => setAt((i) => (i + n + images.length) % images.length)

  useEffect(() => {
    if (big && dialog.current && !dialog.current.open) dialog.current.showModal()
  }, [big])

  const arrows = many && (
    <>
      <button type="button" className="st-arrow prev" onClick={() => step(-1)} aria-label="Previous picture"><ChevronLeft size={22} /></button>
      <button type="button" className="st-arrow next" onClick={() => step(1)} aria-label="Next picture"><ChevronRight size={22} /></button>
      <span className="st-shot-n">{at + 1} / {images.length}</span>
    </>
  )

  return (
    <div className="st-gallery">
      <div className="st-gallery-main">
        {images.length ? (
          <>
            <button type="button" className="st-zoom" onClick={() => setBig(true)} aria-label="Open the picture full screen">
              <img src={images[at] || images[0]} alt={title} width="960" height="600" />
              <span className="st-zoom-tag"><Expand size={15} /> Full screen</span>
            </button>
            {arrows}
          </>
        ) : (
          <span className="st-thumb-empty">{icon && <CategoryIcon name={icon} size={56} />}</span>
        )}
      </div>
      {many && (
        <div className="st-gallery-thumbs">
          {images.map((src, i) => (
            <button key={src + i} type="button" className={i === at ? 'on' : ''} onClick={() => setAt(i)} aria-label={`Show picture ${i + 1}`}>
              <img src={src} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
      {big && (
        <dialog
          ref={dialog}
          className="st-lightbox"
          aria-label={title}
          onClose={() => setBig(false)}
          onClick={(e) => e.target === dialog.current && dialog.current.close()}
          onKeyDown={(e) => many && (e.key === 'ArrowLeft' ? step(-1) : e.key === 'ArrowRight' && step(1))}
        >
          <img src={images[at] || images[0]} alt={title} />
          {arrows}
          <button type="button" className="st-lightbox-x" onClick={() => dialog.current.close()} aria-label="Close"><X size={22} /></button>
        </dialog>
      )}
    </div>
  )
}

/** Plain text from the product form, shown with headings and lists. Long text is folded. */
export function Description({ text }) {
  const [open, setOpen] = useState(false)
  const long = text.length > 1100
  return (
    <>
      <div className={`st-text${long && !open ? ' folded' : ''}`}>
        {descriptionBlocks(text).map((b, i) => {
          if (b.type === 'h') return <h3 key={i}>{b.text}</h3>
          if (b.type === 'p') return <p key={i}>{b.text}</p>
          const List = b.type
          return <List key={i}>{b.items.map((t, k) => <li key={k}>{t}</li>)}</List>
        })}
      </div>
      {long && <button type="button" className="st-more" onClick={() => setOpen(!open)} aria-expanded={open}>{open ? 'Show less' : 'Read more'}</button>}
    </>
  )
}

export function Faq({ free, seller }) {
  const list = [
    ['How do I get the files?', free
      ? 'Sign in and get the product for free. The download appears straight away in your account under My purchases.'
      : 'Place your order first. As soon as we confirm your payment, the download appears in your account under My purchases.'],
    !free && ['How do I pay?', 'No money is taken when you place the order. Our team sends you the payment options by email (bank transfer, PayPal and more).'],
    ['Can I download it again later?', 'Yes. Sign in and open My purchases at any time.'],
    ['Can someone set it up or change it for me?', seller
      ? `Ask ${seller.display_name} with the “Contact seller” button. You can also ask the AE Seller team for a quote.`
      : 'Yes. Send the AE Seller team a message with what you need and we reply with a quote.'],
  ].filter(Boolean)
  return (
    <section className="st-block">
      <h2>Frequently asked questions</h2>
      <div className="faq">
        {list.map(([q, a]) => (
          <details key={q}>
            <summary><h3>{q}</h3></summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </section>
  )
}

export function Steps({ free }) {
  const steps = [
    ['Add it to your cart', 'Sign in or create a free account to check out.'],
    !free && ['Place the order and pay', 'We email you the payment options. Your order status is always in your account.'],
    ['Download your files', free ? 'They are ready in My purchases straight away.' : 'They unlock in My purchases as soon as your payment is confirmed.'],
    ['Leave a review', 'Only people who bought the product can review it, so it really helps other buyers.'],
  ].filter(Boolean)
  return (
    <section className="st-block">
      <h2>How it works</h2>
      <ol className="st-steps">
        {steps.map(([t, d], i) => <li key={t}><span>{i + 1}</span><div><strong>{t}</strong><p>{d}</p></div></li>)}
      </ol>
    </section>
  )
}

/** How many of the reviews gave 5, 4, 3, 2 and 1 stars. */
export function RatingBars({ reviews }) {
  return (
    <ul className="st-bars">
      {[5, 4, 3, 2, 1].map((n) => {
        const count = reviews.filter((r) => r.rating === n).length
        return (
          <li key={n}>
            <span>{n} star{n > 1 ? 's' : ''}</span>
            <i><b style={{ width: `${(count / reviews.length) * 100}%` }} /></i>
            <span>({count})</span>
          </li>
        )
      })}
    </ul>
  )
}

/** The seller: a short version for the sidebar, the full one for the page. */
export function SellerCard({ seller, record, count, isOwner, compact }) {
  if (!seller) {
    return (
      <div className={compact ? 'st-sellerbox' : 'st-about'}>
        <div className="st-about-who">
          <Avatar name="AE Seller" size={compact ? 48 : 72} />
          <div>
            <strong>AE Seller</strong>
            <p>Sold by our own team</p>
          </div>
        </div>
        <div className="st-about-links">
          <Link className="btn btn-sm btn-ghost" to="/about">About us</Link>
          <Link className="btn btn-sm btn-ghost" to="/contact">Contact us</Link>
        </div>
      </div>
    )
  }

  const path = sellerPath(seller.slug)
  const place = [seller.city, seller.country].filter(Boolean).join(', ')
  const time = localTime(seller.timezone)
  const who = (
    <div className="st-about-who">
      <Avatar url={seller.avatar_url} name={seller.display_name} size={compact ? 48 : 72} />
      <div>
        <strong>
          <Link to={path}>{seller.display_name}</Link>
          {seller.verified && <BadgeCheck className="sp-verified" size={18} role="img" aria-label="Verified by AE Seller" />}
        </strong>
        {seller.headline && <p>{seller.headline}</p>}
      </div>
    </div>
  )
  const links = (
    <div className="st-about-links">
      <Link className="btn btn-sm btn-ghost" to={path}>View profile</Link>
      {!isOwner && <Link className="btn btn-sm btn-ghost" to={`${path}#contact`}><MessageCircle size={15} /> Contact seller</Link>}
    </div>
  )
  if (compact) return <div className="st-sellerbox">{who}{links}</div>

  const bio = seller.bio || ''
  return (
    <div className="st-about">
      {who}
      <ul className="st-about-meta">
        {record?.reviews > 0 && <li><Stars value={record.rating} count={record.reviews} size={15} /></li>}
        {(place || time) && <li><MapPin size={15} /> {[place, time && `${time} local time`].filter(Boolean).join(' · ')}</li>}
        {seller.response_time && <li><Clock size={15} /> Usually replies: {seller.response_time}</li>}
      </ul>
      <dl className="st-about-stats">
        <div><dt>{count}</dt><dd>Product{count === 1 ? '' : 's'}</dd></div>
        <div><dt>{record?.sold ?? 0}</dt><dd>Sold</dd></div>
        <div><dt>{new Date(seller.created_at).toLocaleDateString('en', { month: 'short', year: 'numeric', timeZone: 'UTC' })}</dt><dd>Member since</dd></div>
      </dl>
      {bio && <p className="st-about-bio">{bio.length > 320 ? <>{bio.slice(0, 320).trimEnd()}… <Link to={path}>more</Link></> : bio}</p>}
      {seller.skills?.length > 0 && <div className="mk-tags">{seller.skills.slice(0, 8).map((s) => <span key={s}>{s}</span>)}</div>}
      {links}
    </div>
  )
}
