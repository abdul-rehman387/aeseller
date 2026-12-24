// Shared by the articles written in code (blogPosts.js) and the blog store, so neither imports the other.

/** Article text in the blog format (## heading, - list, [link](url)); old posts written as blocks are converted. */
export const postText = (post) =>
  post.text ?? (post.body || []).map((b) => (b.h2 ? `## ${b.h2}` : b.p)).join('\n\n')

/** Reading time from the real words (link addresses and format marks are not counted), at 200 words a minute. */
export const readTime = (text) => {
  const words = String(text || '')
    .replace(/\]\([^)]*\)/g, ']')
    .split(/\s+/)
    .filter((w) => /[\p{L}\p{N}]/u.test(w)).length
  return `${Math.max(1, Math.round(words / 200))} min read`
}
