import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, CodeXml, Headphones, Layers, MessageCircle, Rocket, Search } from 'lucide-react'
import { ROUTES, getRoute, serviceFaq } from '../seo/routes'
import { WHATSAPP_HREF } from '../data/contact'
import { blogPosts } from '../data/blogPosts'
import { articlesForService, linksForService } from '../data/relatedLinks'
import LinkCards from './LinkCards'

const PROCESS = [
  { ic: Search, h: 'Discover', p: 'Free consultation to understand your goals, users, and requirements.' },
  { ic: Layers, h: 'Design', p: 'UI/UX and a technical plan with clear scope, timeline, and estimate.' },
  { ic: CodeXml, h: 'Build', p: 'Agile sprints with a working demo every two weeks.' },
  { ic: Rocket, h: 'Launch', p: 'QA, security checks, deployment, and team training.' },
  { ic: Headphones, h: 'Support', p: 'Monitoring, updates, and new features as you grow.' },
]

const SERVICE_ROUTES = ROUTES.filter((r) => r.service)

/** Up to three neighbouring service pages, for "You May Also Need". */
function relatedServices(path) {
  const i = SERVICE_ROUTES.findIndex((r) => r.path === path)
  if (i < 0) return []
  return [SERVICE_ROUTES[i - 1], SERVICE_ROUTES[i + 1], SERVICE_ROUTES[i + 2], SERVICE_ROUTES[i - 2]]
    .filter(Boolean)
    .slice(0, 3)
}

/** Articles, portfolio work and store categories that fit this service. */
function MoreLinks({ path }) {
  const articles = articlesForService(path)
    .map((slug) => blogPosts.find((b) => b.slug === slug))
    .filter(Boolean)
    .map((b) => ({ to: `/insights/${b.slug}`, h: b.h, p: b.p }))
  return <LinkCards eyebrow="Learn More" title="Guides and Resources" items={[...linksForService(path), ...articles]} />
}

/**
 * Process, FAQ and related-services sections appended after every service page.
 * Pages with their own FAQ (POS, ERP) render their own sections and only get the links.
 */
export default function ServiceExtras() {
  const { pathname } = useLocation()
  const route = getRoute(pathname)
  if (!route?.service) return null
  if (route.faq) return <MoreLinks path={route.path} />
  const faq = serviceFaq(route.service)
  const related = relatedServices(route.path)

  return (
    <>
      <section className="sec" style={{ background: 'var(--gray-bg)' }}>
        <div className="wrap">
          <div className="head">
            <p className="eyebrow orange">Our Process</p>
            <h2>How We Deliver {route.name}</h2>
          </div>
          <ol className="proc">
            {PROCESS.map((step, i) => (
              <li key={step.h} className="proc-step" style={{ transitionDelay: `${i * 90}ms` }}>
                <div className="proc-ic">
                  <step.ic size={24} strokeWidth={1.75} />
                  <span>{String(i + 1).padStart(2, '0')}</span>
                </div>
                <h3>{step.h}</h3>
                <p>{step.p}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="sec">
        <div className="wrap faq-wrap">
          <div className="head">
            <p className="eyebrow orange">FAQ</p>
            <h2>{route.name} FAQs</h2>
          </div>
          <div className="faq">
            {faq.map((f, i) => (
              <details key={f.q} open={i === 0}>
                <summary>
                  <h3>{f.q}</h3>
                </summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
          <div className="faq-cta">
            <p>Have another question?</p>
            <a href={WHATSAPP_HREF} className="btn btn-wa" target="_blank" rel="noopener noreferrer">
              <MessageCircle size={17} strokeWidth={2} /> Ask on WhatsApp
            </a>
            <Link to="/contact" className="btn btn-ghost">Contact Us</Link>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="sec" style={{ background: 'var(--gray-bg)' }}>
          <div className="wrap">
            <div className="head">
              <p className="eyebrow orange">Related Services</p>
              <h2>You May Also Need</h2>
            </div>
            <div className="mod-grid">
              {related.map((r) => (
                <Link key={r.path} to={r.path} className="mod" style={{ display: 'block' }}>
                  <h3>
                    {r.name}{' '}
                    <ArrowRight size={15} strokeWidth={2} style={{ verticalAlign: 'middle', color: 'var(--orange)' }} />
                  </h3>
                  <p>{r.description}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <MoreLinks path={route.path} />
    </>
  )
}
