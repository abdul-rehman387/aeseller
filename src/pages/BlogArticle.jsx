import { Link, useParams } from 'react-router-dom'
import { blogPosts } from '../data/blogPosts'
import { ARTICLE_SERVICES } from '../data/relatedLinks'
import { getRoute } from '../seo/routes'
import HeroCtas from '../components/HeroCtas'
import LinkCards from '../components/LinkCards'
import NotFound from './NotFound'

export default function BlogArticle() {
  const { slug } = useParams()
  const post = blogPosts.find(b => b.slug === slug)

  if (!post) return <NotFound />

  const related = blogPosts.filter(b => b.cat === post.cat && b.slug !== post.slug).slice(0, 3)
  const services = (ARTICLE_SERVICES[post.slug] || [])
    .map(getRoute)
    .filter(Boolean)
    .map((r) => ({ to: r.path, h: r.service, p: r.description }))

  return (
    <>
      <section className="intro" style={{ paddingBottom: 0 }}>
        <div className="wrap">
          <div className="article-head">
            <span className="blog-meta">{post.topic} · {post.readTime}</span>
            <h1>{post.h}</h1>
            <p className="lead">{post.p}</p>
          </div>
        </div>
      </section>

      <section className="sec" style={{ paddingTop: 30 }}>
        <div className="wrap">
          <div className="article-hero">
            <img src={`https://images.unsplash.com/photo-${post.img}?w=1200&q=80&auto=format`} alt="" loading="lazy" />
          </div>

          <div className="article-body">
            {post.body.map((block, i) => (
              block.h2
                ? <h2 key={i}>{block.h2}</h2>
                : <p key={i}>{block.p}</p>
            ))}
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
              {related.map(b => (
                <div key={b.slug} className="blog">
                  <div className="img">
                    <img src={`https://images.unsplash.com/photo-${b.img}?w=600&q=80&auto=format`} alt="" loading="lazy" />
                  </div>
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
