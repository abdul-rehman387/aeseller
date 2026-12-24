import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { blogPosts } from '../data/blogPosts'
import { blogImage, fromRow, postText, prerenderedBlogPost } from '../data/blogStore'
import { ARTICLE_SERVICES } from '../data/relatedLinks'
import { getRoute, getSeo, blogSeo } from '../seo/routes'
import { getSupabase } from '../lib/supabase'
import { applyHead } from '../lib/head'
import HeroCtas from '../components/HeroCtas'
import LinkCards from '../components/LinkCards'
import { Loading } from './portal/ui'
import { BlogBody } from './blog/blogText'
import useBlogPosts from './blog/useBlogPosts'
import NotFound from './NotFound'

/** A post from the admin panel: embedded at build time, otherwise loaded. undefined = loading. */
function useAdminPost(slug, skip) {
  const [state, setState] = useState(() => ({ slug, row: skip ? null : prerenderedBlogPost(slug) || undefined }))
  useEffect(() => {
    if (skip) return
    let on = true
    getSupabase()
      .then((s) => s.from('blog_posts').select('*').eq('slug', slug).eq('status', 'published').lte('published_at', new Date().toISOString()).maybeSingle())
      .then(({ data }) => {
        if (!on) return
        setState({ slug, row: data || null })
        applyHead(data ? blogSeo(data) : { ...getSeo('/__not-found__'), title: 'Article not found | AE Seller' })
      })
      .catch(() => on && setState({ slug, row: null }))
    return () => {
      on = false
    }
  }, [slug, skip])
  return state.slug === slug ? state.row : undefined
}

export default function BlogArticle() {
  const { slug } = useParams()
  const coded = blogPosts.find((b) => b.slug === slug)
  const row = useAdminPost(slug, Boolean(coded))
  const all = useBlogPosts()

  if (!coded && row === undefined) return <section className="intro"><div className="wrap"><Loading /></div></section>
  if (!coded && !row) return <NotFound />
  const post = coded || fromRow(row)

  const related = all.filter((b) => b.cat === post.cat && b.slug !== post.slug).slice(0, 3)
  const services = (ARTICLE_SERVICES[post.slug] || [])
    .map(getRoute)
    .filter(Boolean)
    .map((r) => ({ to: r.path, h: r.service, p: r.description }))
  const hero = post.cover || post.img ? blogImage(post, 1200) : null
  const day = (d) => new Date(`${d}T12:00:00`).toLocaleDateString('en', { day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <>
      <section className="intro" style={{ paddingBottom: 0 }}>
        <div className="wrap">
          <div className="article-head">
            <span className="blog-meta">
              {post.topic} · {post.readTime}
              {` · ${post.author || 'AE Seller Team'}`}
              {post.published ? ` · ${day(post.published)}` : ''}
              {post.updated && post.updated !== post.published ? ` · Updated ${day(post.updated)}` : ''}
            </span>
            <h1>{post.h}</h1>
            <p className="lead">{post.p}</p>
          </div>
        </div>
      </section>

      <section className="sec" style={{ paddingTop: 30 }}>
        <div className="wrap">
          {hero && (
            <div className="article-hero">
              <img src={hero} alt="" loading="lazy" />
            </div>
          )}

          <div className="article-body">
            <BlogBody text={coded ? postText(coded) : row.body} />
          </div>

          <div className="article-back">
            <Link to="/insights" className="btn btn-ghost">← Back to Blog</Link>
          </div>
        </div>
      </section>

      <LinkCards eyebrow="How We Can Help" title="Related Services" items={services} />

      {related.length > 0 && (
        <section className="sec" style={{ background: 'var(--gray-bg)' }}>
          <div className="wrap">
            <div className="head">
              <p className="eyebrow orange">Keep Reading</p>
              <h2>Related Articles</h2>
            </div>
            <div className="blog-grid">
              {related.map((b) => (
                <div key={b.slug} className="blog">
                  <div className="img">{blogImage(b) && <img src={blogImage(b)} alt="" loading="lazy" />}</div>
                  <div className="bd">
                    <span className="blog-meta">{b.topic} · {b.readTime}</span>
                    <h3>{b.h}</h3>
                    <p>{b.p}</p>
                    <Link to={`/insights/${b.slug}`} className="more">Read Article →</Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="sec" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="cta-band grad-blue">
            <div className="txt">
              <p className="eyebrow" style={{ color: 'var(--orange)', marginBottom: 12 }}>Ready to Start?</p>
              <h2>Turn These Ideas Into Your Next Build</h2>
              <p>Tell us what you're working on and we'll help you scope it - no pressure, just a straight answer.</p>
              <HeroCtas label="Discuss Your Project →" />
            </div>
            <div className="pic">
              <img src="https://images.unsplash.com/photo-1517048676732-d65bc937f952?w=800&q=80&auto=format" alt="" loading="lazy" />
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
