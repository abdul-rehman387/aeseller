// Blog posts: the articles written in code (blogPosts.js) plus the ones written in the admin panel
// (blog_posts table). Admin posts that existed at build time are embedded in the page as JSON
// (scripts/prerender.mjs), so the first browser render matches the prerendered HTML.
import { blogPosts } from './blogPosts.js'

export const BLOG_CATEGORIES = ['AI', 'Mobile', 'Web', 'Cloud', 'Business', 'Marketing']
export const BLOG_LIST_COLS = 'slug, title, excerpt, category, cover_url, author_name, read_minutes, published_at, updated_at'
const STATIC_SLUGS = new Set(blogPosts.map((p) => p.slug))
export const isStaticSlug = (slug) => STATIC_SLUGS.has(slug)

const unsplash = (id, w) => `https://images.unsplash.com/photo-${id}?w=${w}&q=80&auto=format`
/** Picture of a post card or article (code posts use Unsplash ids, admin posts a full URL). */
export const blogImage = (post, w = 600) => post.cover || (post.img ? unsplash(post.img, w) : '/og-cover.png')

export const readTime = (text) => `${Math.max(1, Math.round(String(text || '').split(/\s+/).length / 200))} min read`

/** A blog_posts row in the same shape as the posts in blogPosts.js. */
export function fromRow(r) {
  return {
    slug: r.slug,
    h: r.title,
    p: r.excerpt,
    cat: r.category,
    topic: r.category,
    readTime: `${r.read_minutes || 1} min read`,
    cover: r.cover_url,
    author: r.author_name,
    published: r.published_at?.slice(0, 10),
    updated: r.updated_at?.slice(0, 10),
    fromAdmin: true,
  }
}

let embeddedRows
let embeddedPost
function embedded(id) {
  if (typeof document === 'undefined') return null
  try {
    return JSON.parse(document.getElementById(id)?.textContent || 'null')
  } catch {
    return null
  }
}
/** Build time: the admin posts (list rows) and, on an article page, the full post. */
export function setPrerenderedBlog(rows, post) {
  embeddedRows = rows
  embeddedPost = post
}
export function prerenderedBlogRows() {
  if (embeddedRows === undefined) embeddedRows = embedded('ae-blogs')
  return embeddedRows || []
}
export function prerenderedBlogPost(slug) {
  if (embeddedPost === undefined) embeddedPost = embedded('ae-blog-post')
  return embeddedPost?.slug === slug ? embeddedPost : null
}

/** Admin posts first (newest first), then the posts written in code. */
export const mergePosts = (rows) => [...rows.map(fromRow), ...blogPosts]
