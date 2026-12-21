import { SOCIAL_LINKS } from '../data/contact'

/* Simple brand glyphs (lucide has no brand icons). They use currentColor like the other icons. */
const svg = (size, children) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">{children}</svg>
)

export function InstagramIcon({ size = 18 }) {
  return svg(size, (
    <path d="M12 7.3a4.7 4.7 0 1 0 0 9.4 4.7 4.7 0 0 0 0-9.4Zm0 7.7a3 3 0 1 1 0-6 3 3 0 0 1 0 6Zm4.9-8.9a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2ZM12 3c-2.4 0-2.7 0-3.7.1-3.3.1-5 1.9-5.2 5.2C3 9.3 3 9.6 3 12s0 2.7.1 3.7c.1 3.3 1.9 5 5.2 5.2 1 .1 1.3.1 3.7.1s2.7 0 3.7-.1c3.3-.1 5-1.9 5.2-5.2.1-1 .1-1.3.1-3.7s0-2.7-.1-3.7c-.1-3.3-1.9-5-5.2-5.2C14.7 3 14.4 3 12 3Zm0 1.6c2.4 0 2.7 0 3.6.1 2.4.1 3.6 1.3 3.7 3.7.1.9.1 1.2.1 3.6s0 2.7-.1 3.6c-.1 2.4-1.3 3.6-3.7 3.7-.9.1-1.2.1-3.6.1s-2.7 0-3.6-.1c-2.4-.1-3.6-1.3-3.7-3.7-.1-.9-.1-1.2-.1-3.6s0-2.7.1-3.6C4.8 6 6 4.8 8.4 4.7c.9-.1 1.2-.1 3.6-.1Z" />
  ))
}

export function FacebookIcon({ size = 18 }) {
  return svg(size, (
    <path d="M13.4 21v-7.6H16l.4-3h-3V8.5c0-.9.3-1.5 1.5-1.5h1.6V4.3c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.8v3h2.6V21h3Z" />
  ))
}

export function LinkedInIcon({ size = 18 }) {
  return svg(size, (
    <path d="M6.9 8.8H3.7V20h3.2V8.8ZM5.3 3.5a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8ZM20.3 13.6c0-3-.6-5.1-4-5.1-1.7 0-2.8.9-3.2 1.8h-.1V8.8H9.9V20h3.2v-5.5c0-1.5.3-2.9 2.1-2.9 1.8 0 1.8 1.7 1.8 3V20h3.3v-6.4Z" />
  ))
}

const SOCIAL_ICONS = { instagram: InstagramIcon, facebook: FacebookIcon, linkedin: LinkedInIcon }

/** Row of round icon links to the official social accounts. */
export default function SocialLinks({ className = 'social-links', size = 18 }) {
  return (
    <div className={className}>
      {SOCIAL_LINKS.map((s) => {
        const Icon = SOCIAL_ICONS[s.id]
        return (
          <a key={s.id} href={s.href} target="_blank" rel="noopener noreferrer me" aria-label={`AE Seller on ${s.label}`} title={`${s.label} ${s.handle}`}>
            <Icon size={size} />
          </a>
        )
      })}
    </div>
  )
}
