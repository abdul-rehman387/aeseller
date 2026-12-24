import { safeUrl } from '../market/data'

/**
 * Article text written in the admin panel:
 *   ## Heading   ### Smaller heading   - list item   1. numbered item
 *   ![picture description](https://...)   [link text](https://...)   **bold**   blank line = new paragraph
 */
function blogBlocks(text) {
  const out = []
  let last = null
  const push = (b) => out.push((last = b))
  for (const raw of String(text || '').split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) {
      last = null
      continue
    }
    const h = line.match(/^(#{2,3})\s+(.+)$/)
    const img = line.match(/^!\[([^\]]*)\]\((\S+)\)$/)
    const item = line.match(/^(?:([-*•])|\d{1,2}[.)])\s+(.+)$/)
    if (h) push({ type: h[1].length === 2 ? 'h2' : 'h3', text: h[2] })
    else if (img && safeUrl(img[2])) push({ type: 'img', alt: img[1], src: safeUrl(img[2]) })
    else if (item) {
      const type = item[1] ? 'ul' : 'ol'
      if (last?.type === type) last.items.push(item[2])
      else push({ type, items: [item[2]] })
    } else if (last?.type === 'p') last.text += ` ${line}`
    else push({ type: 'p', text: line })
  }
  return out
}

/** Text with [label](https://...) links and **bold**; anything else stays plain text. */
function Inline({ text }) {
  const parts = String(text).split(/(\[[^\]]+\]\([^)\s]+\)|\*\*[^*]+\*\*)/g)
  return parts.map((part, i) => {
    const bold = part.match(/^\*\*([^*]+)\*\*$/)
    if (bold) return <strong key={i}>{bold[1]}</strong>
    const m = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/)
    const href = m && (m[2].startsWith('/') && !m[2].startsWith('//') ? m[2] : safeUrl(m[2]))
    if (!href) return part
    const external = /^https?:/.test(href) && !href.startsWith('https://aeseller.com')
    return <a key={i} href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{m[1]}</a>
  })
}

export function BlogBody({ text }) {
  return blogBlocks(text).map((b, i) => {
    if (b.type === 'h2') return <h2 key={i}>{b.text}</h2>
    if (b.type === 'h3') return <h3 key={i}>{b.text}</h3>
    if (b.type === 'img') return <img key={i} src={b.src} alt={b.alt} loading="lazy" className="article-img" />
    if (b.type === 'ul' || b.type === 'ol') {
      const List = b.type
      return <List key={i}>{b.items.map((t, j) => <li key={j}><Inline text={t} /></li>)}</List>
    }
    return <p key={i}><Inline text={b.text} /></p>
  })
}
