import { useEffect, useRef, useState } from 'react'
import { Check, Link2, Mail, X } from 'lucide-react'

const Svg = (p) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p} />
const WhatsApp = () => (
  <Svg>
    <path d="M3 21l1.7-5A8.9 8.9 0 1 1 8 19.3z" />
    <path d="M9 8.6c-.2 3.400 2.900 6.600 6.400 6.500.8-.1 1.300-.8 1.300-1.600l-2-1-1 1c-1.300-.5-2.300-1.500-2.800-2.800l1-1-.9-2c-.9 0-1.900.2-2 .9z" strokeWidth="1.400" />
  </Svg>
)
const Messenger = () => (
  <Svg>
    <path d="M12 3c-5.100 0-9 3.700-9 8.400 0 2.600 1.200 4.800 3 6.300V21l3-1.600c.9.200 1.900.4 3 .4 5.100 0 9-3.700 9-8.400S17.100 3 12 3z" />
    <path d="M7.500 13.300l3-3 2.700 2.200 3.300-2.700" />
  </Svg>
)
const LinkedIn = () => (
  <Svg>
    <rect x="3" y="3" width="18" height="18" rx="3" />
    <path d="M8 10.500V17M8 7.200v.01M12 17v-6.500M12 13.500c0-3.800 4.500-3.800 4.500 0V17" />
  </Svg>
)

/** "Share …" popup: copy the link or send it by email, WhatsApp, Messenger or LinkedIn. */
export default function ShareDialog({ heading, name, text, url, avatar, onClose }) {
  const ref = useRef(null)
  const [copied, setCopied] = useState('')

  useEffect(() => {
    const d = ref.current
    if (!d.open) d.showModal()
  }, [])

  const copy = async (message) => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(message)
    } catch {
      setCopied('Copy the link below.')
    }
  }
  const messenger = () => {
    // The app opens straight from a phone; on a computer Messenger has no share link without a Facebook app.
    if (window.matchMedia('(pointer: coarse)').matches) return window.location.assign(`fb-messenger://share?link=${encodeURIComponent(url)}`)
    window.open('https://www.messenger.com/', '_blank', 'noopener,noreferrer')
    copy('Link copied. Paste it into your Messenger chat.')
  }
  const line = `${name}${text ? ` - ${text}` : ''}`
  const enc = encodeURIComponent

  return (
    <dialog ref={ref} className="share-dialog" aria-labelledby="share-title" onClose={onClose} onClick={(e) => e.target === ref.current && ref.current.close()}>
      <div className="share-body">
        <button type="button" className="share-x" onClick={() => ref.current.close()} aria-label="Close"><X size={22} /></button>
        <h2 id="share-title">{heading}</h2>
        <div className="share-who">
          {avatar}
          <div><strong>{name}</strong>{text && <span>{text}</span>}</div>
        </div>
        <div className="share-grid">
          <button type="button" onClick={() => copy('Link copied.')}>{copied === 'Link copied.' ? <Check size={22} /> : <Link2 size={22} />}Copy link</button>
          <a href={`mailto:?subject=${enc(`${name} on AE Seller`)}&body=${enc(`${line}\n\n${url}`)}`}><Mail size={22} />Email</a>
          <a href={`https://wa.me/?text=${enc(`${line}\n${url}`)}`} target="_blank" rel="noopener noreferrer"><WhatsApp />WhatsApp</a>
          <button type="button" onClick={messenger}><Messenger />Messenger</button>
          <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}`} target="_blank" rel="noopener noreferrer"><LinkedIn />LinkedIn</a>
        </div>
        <input className="share-url" readOnly value={url} aria-label="Profile link" onFocus={(e) => e.target.select()} />
        <p className="share-msg" role="status">{copied}</p>
      </div>
    </dialog>
  )
}
