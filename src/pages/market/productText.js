/**
 * Splits a plain-text product description into blocks: headings ("Features:"), bullet and
 * numbered lists, and paragraphs. Every word the seller typed is kept.
 */
export function descriptionBlocks(text) {
  const out = []
  let last = null
  const push = (b) => out.push((last = b))
  for (const raw of String(text || '').split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) {
      last = null
      continue
    }
    const item = line.match(/^(?:([-•*–])|\d{1,2}[.)])\s+(.+)$/)
    if (item) {
      const type = item[1] ? 'ul' : 'ol'
      if (last?.type === type) last.items.push(item[2])
      else push({ type, items: [item[2]] })
    } else if (line.length <= 60 && /^[^.!?]+:$/.test(line)) {
      push({ type: 'h', text: line.slice(0, -1) })
    } else if (last?.type === 'p') {
      last.text += `\n${line}`
    } else {
      push({ type: 'p', text: line })
    }
  }
  return out
}
