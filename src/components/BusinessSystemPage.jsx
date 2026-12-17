import { Link } from 'react-router-dom'
import { ArrowRight, MessageCircle } from 'lucide-react'
import { WHATSAPP_HREF } from '../data/contact'
import ConsultForm from './ConsultForm'
import TiltCard from './TiltCard'

/** Shared layout for the POS and ERP service pages. */
export default function BusinessSystemPage({
  ghost,
  crumb,
  eyebrow,
  h1,
  lead,
  pillars,
  formTitle,
  features,
  modulesTitle,
  modules,
  audienceTitle,
  audience,
  steps,
  faqs,
  faqTitle,
  related,
  cta,
}) {
  return (
    <>
      <section className="intro">
        <div className="wrap">
          <span className="ghost">{ghost}</span>
          <div className="intro-grid">
            <div>
              <p className="crumb">
                <Link to="/">Home</Link>
                <span className="sep">/</span>
                <Link to="/services">Services</Link>
                <span className="sep">/</span>
                <span className="cur">{crumb}</span>
              </p>
              <p
                className="eyebrow orange"
                style={{
                  marginBottom: 14,
                }}
              >
                {eyebrow}
              </p>
              <h1>{h1}</h1>
              <p className="lead">{lead}</p>
              <div className="pillars">
                {pillars.map((e) => (
                  <div key={e}>{e}</div>
                ))}
              </div>
              <div
                className="hero-ctas"
                style={{
                  marginTop: 26,
                }}
              >
                <a href={WHATSAPP_HREF} className="btn btn-wa" target="_blank" rel="noopener noreferrer">
                  <MessageCircle size={17} strokeWidth={2} />
                  {' Discuss on WhatsApp'}
                </a>
              </div>
            </div>
            <ConsultForm title={formTitle} />
          </div>
        </div>
      </section>
      <section className="sec">
        <div className="wrap">
          <div className="head reveal">
            <p className="eyebrow orange">Features</p>
            <h2>{features.title}</h2>
            <p>{features.sub}</p>
          </div>
          <div className="sol-grid">
            {features.items.map((e, t) => (
              <TiltCard
                key={e.h}
                className="sol-card reveal"
                max={7}
                style={{
                  transitionDelay: `${(t % 3) * 60}ms`,
                }}
              >
                <span className="sol-shine" aria-hidden="true" />
                <div className="sol-ic">
                  <e.ic size={26} strokeWidth={1.75} />
                </div>
                <h3>{e.h}</h3>
                <p>{e.p}</p>
              </TiltCard>
            ))}
          </div>
        </div>
      </section>
      <section
        className="sec"
        style={{
          background: 'var(--gray-bg)',
        }}
      >
        <div className="wrap">
          <div className="head reveal">
            <p className="eyebrow orange">Modules</p>
            <h2>{modulesTitle}</h2>
          </div>
          <div className="mod-grid">
            {modules.map((e) => (
              <div key={e.h} className="mod reveal">
                <h3>{e.h}</h3>
                <p>{e.p}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="sec">
        <div className="wrap">
          <div className="head reveal">
            <p className="eyebrow orange">Who It's For</p>
            <h2>{audienceTitle}</h2>
          </div>
          <div className="why-grid">
            {audience.map((e) => (
              <div key={e.h} className="why reveal">
                <div className="ic">
                  <e.ic size={22} strokeWidth={1.75} />
                </div>
                <div>
                  <h3>{e.h}</h3>
                  <p>{e.p}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section
        className="sec"
        style={{
          background: 'var(--gray-bg)',
        }}
      >
        <div className="wrap">
          <div className="head reveal">
            <p className="eyebrow orange">Process</p>
            <h2>How We Deliver</h2>
          </div>
          <ol className="proc">
            {steps.map((e, t) => (
              <li
                key={e.h}
                className="proc-step reveal"
                style={{
                  transitionDelay: `${t * 90}ms`,
                }}
              >
                <div className="proc-ic">
                  <e.ic size={24} strokeWidth={1.75} />
                  <span>{String(t + 1).padStart(2, '0')}</span>
                </div>
                <h3>{e.h}</h3>
                <p>{e.p}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className="sec">
        <div className="wrap faq-wrap">
          <div className="head reveal">
            <p className="eyebrow orange">FAQ</p>
            <h2>{faqTitle}</h2>
          </div>
          <div className="faq">
            {faqs.map((e, t) => (
              <details key={e.q} className="reveal" open={t === 0}>
                <summary>
                  <h3>{e.q}</h3>
                </summary>
                <p>{e.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
      <section
        className="sec"
        style={{
          background: 'var(--gray-bg)',
        }}
      >
        <div className="wrap">
          <div className="head reveal">
            <p className="eyebrow orange">Related Services</p>
            <h2>Connect It With the Rest of Your Business</h2>
          </div>
          <div className="mod-grid">
            {related.map((e) => (
              <Link
                key={e.href}
                to={e.href}
                className="mod reveal"
                style={{
                  display: 'block',
                }}
              >
                <h3>
                  {e.h}{' '}
                  <ArrowRight
                    size={15}
                    strokeWidth={2}
                    style={{
                      verticalAlign: 'middle',
                      color: 'var(--orange)',
                    }}
                  />
                </h3>
                <p>{e.p}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>
      <section className="sec">
        <div className="wrap">
          <div className="cta-band grad-blue">
            <div className="txt">
              <p
                className="eyebrow"
                style={{
                  color: 'var(--orange)',
                  marginBottom: 12,
                }}
              >
                Get Started
              </p>
              <h2>{cta.h}</h2>
              <p>{cta.p}</p>
              <div className="hero-ctas">
                <Link to="/contact" className="btn btn-orange">
                  Get a Free Quote
                </Link>
                <a href={WHATSAPP_HREF} className="btn btn-wa" target="_blank" rel="noopener noreferrer">
                  <MessageCircle size={17} strokeWidth={2} />
                  {' WhatsApp'}
                </a>
              </div>
            </div>
            <div className="pic">
              <img src={cta.img} alt={cta.alt} loading="lazy" decoding="async" />
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
