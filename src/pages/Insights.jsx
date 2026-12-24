import { useState } from 'react'
import { Link } from 'react-router-dom'
import ConsultForm from '../components/ConsultForm'
import { blogImage } from '../data/blogStore'
import useBlogPosts from './blog/useBlogPosts'

export default function Insights() {
  const [tab, setTab] = useState('All')
  const blogPosts = useBlogPosts()
  const categories = ['All', ...['Mobile', 'AI', 'Web', 'Cloud', 'Business', 'Marketing'].filter((c) => blogPosts.some((b) => b.cat === c))]
  const filtered = tab === 'All' ? blogPosts : blogPosts.filter(b => b.cat === tab)

  return (
    <>
      <section className="intro">
        <div className="wrap">
          <span className="ghost">INSIGHTS</span>
          <div className="intro-grid">
            <div>
              <p className="eyebrow orange" style={{ marginBottom: 14 }}>Blog & Insights</p>
              <h1>Software Development Blog &amp; Insights</h1>
              <p className="lead">
                Practical, engineering-led perspectives on mobile, AI, cloud, and software strategy -
                written by the team that ships the projects, not a marketing desk.
              </p>
              <div className="pillars">
                {['Practical Guides', 'Plain English', 'Written by Our Engineers', 'No Fluff, No Filler'].map(p => (
                  <div key={p}>{p}</div>
                ))}
              </div>
            </div>
            <ConsultForm title={'Have a Project\nin Mind?'} />
          </div>
        </div>
      </section>

      <section className="sec" style={{ background: 'var(--gray-bg)' }}>
        <div className="wrap">
          <div className="head">
            <p className="eyebrow orange">Browse by Topic</p>
            <h2>Latest Articles</h2>
          </div>
          <div className="ins-tabs">
            {categories.map(t => (
              <button key={t} className={`ins-tab${tab === t ? ' active' : ''}`} onClick={() => setTab(t)}>{t}</button>
            ))}
          </div>
          <p className="grid-label">Showing {filtered.length} of {blogPosts.length} articles</p>
          <div className="blog-grid">
            {filtered.map(b => (
              <div key={b.slug} className="blog">
                <div className="img">
                  {blogImage(b) && <img src={blogImage(b)} alt="" loading="lazy" />}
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

      <section className="sec" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="cta-band grad-blue">
            <div className="txt">
              <p className="eyebrow" style={{ color: 'var(--orange)', marginBottom: 12 }}>Stay in the Loop</p>
              <h2>Get New Articles in Your Inbox</h2>
              <p>One email a month - engineering deep-dives, industry trends, and no sales pitches. Unsubscribe any time.</p>
              <Link to="/" className="btn" style={{ background: 'var(--orange)' }}>Subscribe to the Newsletter</Link>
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
