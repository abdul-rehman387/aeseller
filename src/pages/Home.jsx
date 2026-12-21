import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, Bot, Boxes, ChartColumn, ChartLine, CircleCheck, Cloud, CodeXml, Headphones, Layers,
  LayoutDashboard, Lock, Mail, MapPin, MessageCircle, MessageSquare, Phone, Receipt, RefreshCw, Rocket,
  Search, ShieldCheck, ShoppingCart, Target, Timer, Users, Workflow, Wrench,
} from 'lucide-react'
import digitalServicesImg from '../assets/Digital-Services.webp'
import { industries } from '../data/industries'
import { blogImage } from '../data/blogStore'
import useBlogPosts from './blog/useBlogPosts'
import { POS_FEATURES, ERP_FEATURES } from '../data/businessSystems'
import {
  CONTACT_EMAIL, INFO_EMAIL, PHONE_HREF, WHATSAPP_DISPLAY, WHATSAPP_HREF,
} from '../data/contact'
import { HOME_FAQ } from '../seo/routes'
import useLeadForm from '../lib/useLeadForm'
import CountUp from '../components/CountUp'
import TiltCard from '../components/TiltCard'

const SOLUTIONS = [
  {
    ic: CodeXml,
    h: 'Custom Software Development',
    p: 'Tailor-made business software engineered around your workflows, data, and growth plans.',
    href: '/enterprise-software',
    tags: ['.NET', 'Node.js', 'Python'],
  },
  {
    ic: LayoutDashboard,
    h: 'Web App Development',
    p: 'Fast, secure web applications, portals, and SaaS platforms built with React and Next.js.',
    href: '/react-nextjs-development',
    tags: ['React', 'Next.js', 'APIs'],
  },
  {
    ic: Receipt,
    h: 'POS Systems',
    p: 'Point-of-sale software for retail, restaurants, and multi-branch stores - online or offline.',
    href: '/pos-software-development',
    tags: ['Billing', 'Inventory', 'Offline'],
  },
  {
    ic: Boxes,
    h: 'ERP & Management Software',
    p: 'Inventory, accounting, HR, payroll, and CRM in one system built for how you operate.',
    href: '/erp-software-development',
    tags: ['Inventory', 'HR', 'Finance'],
  },
  {
    ic: ShoppingCart,
    h: 'E-commerce Development',
    p: 'Shopify, WooCommerce, and headless stores designed to convert and rank on Google.',
    href: '/ecommerce-development',
    tags: ['Shopify', 'Headless', 'SEO'],
  },
  {
    ic: Cloud,
    h: 'IT Solutions & Cloud',
    p: 'Cloud setup, DevOps, integrations, security, and ongoing support that keeps systems running.',
    href: '/aws-solutions',
    tags: ['AWS', 'Azure', 'DevOps'],
  },
]

const MORE_SERVICES = [
  {
    title: 'AI Agents & Chatbots',
    img: '1677442136019-21780ecad995',
    href: '/ai-agents-chatbots',
    alt: 'AI chatbot interface answering customer questions',
  },
  {
    title: 'Workflow Automation',
    img: '1551288049-bebda4e38f71',
    href: '/workflow-automation',
    alt: 'Automated business workflow analytics dashboard',
  },
  {
    title: 'Mobile App Development',
    img: '1519389950473-47ba0277781c',
    href: '/mobile-app-development',
    alt: 'Team designing a mobile app on laptops and phones',
  },
  {
    title: 'SaaS Development',
    img: '1515879218367-8466d910aaa4',
    href: '/saas-development',
    alt: 'Source code for a SaaS platform on a monitor',
  },
  {
    title: 'Cloud Migration',
    img: '1558494949-ef010cbdcc31',
    href: '/cloud-migration',
    alt: 'Data center server racks for cloud hosting',
  },
  {
    title: 'API Integration',
    img: '1542831371-29b0f74f9713',
    href: '/api-integration',
    alt: 'Developer writing API integration code',
  },
  {
    title: 'Telegram / Discord Bots',
    img: '1611926653458-09294b3142bf',
    href: '/telegram-discord-bots',
    alt: 'Messaging apps on a smartphone screen',
  },
  {
    title: 'Legacy Modernization',
    img: '1600861194942-f883de0dfe96',
    href: '/legacy-modernization',
    alt: 'Modernized software dashboard on multiple screens',
  },
]

const PROCESS = [
  {
    ic: Search,
    h: 'Discover',
    p: 'Free consultation to understand your goals, users, and the processes the software must support.',
  },
  {
    ic: Layers,
    h: 'Design',
    p: 'Wireframes, UI/UX, and a technical plan with a clear scope, timeline, and written estimate.',
  },
  {
    ic: CodeXml,
    h: 'Build',
    p: 'Agile sprints with a working demo every two weeks, so you see progress and steer early.',
  },
  {
    ic: Rocket,
    h: 'Launch',
    p: 'QA, security checks, data migration, training, and a smooth go-live on reliable cloud hosting.',
  },
  {
    ic: Headphones,
    h: 'Support',
    p: 'Monitoring, updates, and new features as your business grows - we stay on as your tech partner.',
  },
]

const CASES = [
  {
    label: 'Digital Services',
    h: 'Full-Spectrum Digital Services, One Partner',
    desc: 'From web and mobile platforms to POS, ERP, and AI-powered automation - AE Seller delivers end-to-end digital services under one roof, so you never have to stitch together multiple vendors to ship a product.',
    impact: [
      '40+ digital services under one roof',
      '15+ industries served worldwide',
      'Dedicated senior engineers on every build',
    ],
    img: digitalServicesImg,
    alt: 'AE Seller digital services: web, mobile, software and automation',
    tag: 'Digital Services / Full-Stack',
  },
  {
    label: 'Rise Up Kings',
    h: 'Multiplayer Sports Gaming Platform',
    desc: 'A competitive fantasy-sports and gaming ecosystem with real-time matchmaking, live leaderboards, and in-app purchases across iOS and Android.',
    impact: [
      '500k+ downloads in first 90 days',
      'Real-time play for 50k concurrent users',
      '4.8★ App Store rating',
    ],
    img: 'https://images.unsplash.com/photo-1600861194942-f883de0dfe96?w=700&q=80&auto=format',
    alt: 'Rise Up Kings multiplayer sports gaming app',
    tag: 'Gaming / Consumer',
  },
]

const TESTIMONIALS = [
  {
    quote:
      "AE Seller's team felt like an extension of ours. They delivered a production-grade pipeline app on time, under budget, and with zero surprises.",
    name: 'Bob Gammon',
    role: 'VP Engineering, Kinder Morgan',
    face: '1676989880361-091e12efc056',
  },
  {
    quote:
      'The mobile app they built for our healthcare platform exceeded every benchmark. Their UI/UX sensibility is top-tier.',
    name: 'Anna Palko',
    role: 'CTO, Tamreeni Health',
    face: '1604904612715-47bf9d9bc670',
  },
  {
    quote:
      'From kickoff to launch, communication was crystal clear. They caught edge cases our own team had missed and shipped a more resilient product for it.',
    name: 'Marcus Webb',
    role: 'Founder, Rise Up Kings',
    face: '1519085360753-af0119f7cbe7',
  },
  {
    quote:
      'We evaluated four agencies before AE Seller. None came close on technical depth or how quickly they got up to speed on our domain.',
    name: 'Farah Al-Sayed',
    role: 'Head of Digital, Saudi Bell',
    face: '1573497019940-1c28c88b4f3e',
  },
]

const ENGAGEMENT_MODELS = [
  {
    ic: Target,
    h: 'Fixed-Scope Project',
    p: 'Clear scope and defined deliverables agreed up front. Ideal for well-defined projects with predictable requirements.',
  },
  {
    ic: RefreshCw,
    h: 'Dedicated Team',
    p: 'Scale up or down with a fully managed development team integrated into your tools and workflows.',
  },
  {
    ic: Timer,
    h: 'Time & Material',
    p: 'Maximum flexibility for evolving requirements - you only pay for the time and resources actually used.',
  },
]

const WHY_US = [
  {
    ic: ShieldCheck,
    h: 'You Own Everything',
    p: 'Full source code, designs, and data are yours - no lock-in, no licence fees on what we build.',
  },
  {
    ic: Users,
    h: 'Senior Engineers',
    p: 'Experienced developers, designers, and QA on every project - not juniors learning on your budget.',
  },
  {
    ic: Lock,
    h: 'Security Built In',
    p: 'Role-based access, encryption, backups, and secure coding practices from the first sprint.',
  },
  {
    ic: ChartColumn,
    h: 'SEO & Performance Ready',
    p: 'Fast, accessible, search-friendly websites and apps that are built to be found and to convert.',
  },
  {
    ic: Wrench,
    h: 'Long-Term Support',
    p: 'Maintenance, monitoring, and feature updates after launch, with clear response times.',
  },
  {
    ic: MessageCircle,
    h: 'Clear Communication',
    p: 'One point of contact, weekly updates, and quick answers on WhatsApp, email, or call.',
  },
]

const CLIENTS = [
  'KINDER MORGAN',
  'UTMB',
  'MOBIUS',
  'SAUDI BELL',
  'TAMREENI',
  'RISE UP KINGS',
  'CAMH',
  'WORLD COOP',
]

const TECH_STACK = [
  'React',
  'Next.js',
  'Node.js',
  'Python',
  '.NET',
  'Flutter',
  'React Native',
  'PostgreSQL',
  'MongoDB',
  'AWS',
  'Azure',
  'Google Cloud',
  'Shopify',
  'WooCommerce',
  'Docker',
  'Kubernetes',
]

const AI_FEATURES = [
  {
    ic: Bot,
    label: 'AI Agents',
  },
  {
    ic: Workflow,
    label: 'Workflow Automation',
  },
  {
    ic: MessageSquare,
    label: 'Community Bots',
  },
  {
    ic: ChartLine,
    label: 'Trading Bots',
  },
]

const CUBE_FACES = [
  {
    cls: 'f1',
    ic: LayoutDashboard,
    t: 'Web Apps',
  },
  {
    cls: 'f2',
    ic: Receipt,
    t: 'POS',
  },
  {
    cls: 'f3',
    ic: Boxes,
    t: 'ERP',
  },
  {
    cls: 'f4',
    ic: ShoppingCart,
    t: 'E-commerce',
  },
  {
    cls: 'f5',
    ic: Bot,
    t: 'AI',
  },
  {
    cls: 'f6',
    ic: Cloud,
    t: 'Cloud',
  },
]

const BLOG_TABS = ['All', 'AI', 'Mobile', 'Web', 'Cloud']

export default function Home() {
  const [activeCase, setActiveCase] = useState(0),
    blogPosts = useBlogPosts(),
    [blogTab, setBlogTab] = useState('All'),
    { form, onChange, onSubmit, sending, sent, error, honeypotField } = useLeadForm('home', {
      name: '',
      email: '',
      phone: '',
      message: '',
    }),
    posts = (blogTab === 'All' ? blogPosts : blogPosts.filter((e) => e.cat === blogTab)).slice(0, 3)
  return (
    <>
      <section className="hero3d">
        <div className="hero3d-grid" aria-hidden="true" />
        <div className="hero3d-glow g1" aria-hidden="true" />
        <div className="hero3d-glow g2" aria-hidden="true" />
        <div className="wrap hero3d-inner">
          <div className="hero3d-copy">
            <p className="eyebrow orange">AE Seller - Advanced Enterprise Seller</p>
            <h1>
              {'Software, Web Apps, '}
              <span className="grad-text">POS & ERP</span>
              {' Solutions That Grow Your Business'}
            </h1>
            <p className="hero-lead">
              AE Seller builds custom software, web applications, POS systems, ERP and management software,
              e-commerce stores, and IT solutions - engineered for performance, security, and real business
              results.
            </p>
            <div className="hero-ctas">
              <Link to="/contact" className="btn">
                {'Get a Free Consultation '}
                <ArrowRight size={16} strokeWidth={2} />
              </Link>
              <a href={WHATSAPP_HREF} className="btn btn-wa" target="_blank" rel="noopener noreferrer">
                <MessageCircle size={17} strokeWidth={2} />
                {' WhatsApp Us'}
              </a>
            </div>
            <ul className="hero-checks">
              <li>
                <CircleCheck size={16} strokeWidth={2} />
                {' Free project estimate'}
              </li>
              <li>
                <CircleCheck size={16} strokeWidth={2} />
                {' 100% code ownership'}
              </li>
              <li>
                <CircleCheck size={16} strokeWidth={2} />
                {' Reply within 1 business day'}
              </li>
            </ul>
          </div>
          <div className="scene" aria-hidden="true">
            <div className="orbit o1">
              <span />
            </div>
            <div className="orbit o2">
              <span />
            </div>
            <div className="cube">
              {CUBE_FACES.map((e) => (
                <div key={e.cls} className={`face ${e.cls}`}>
                  <e.ic size={34} strokeWidth={1.6} />
                  <b>{e.t}</b>
                </div>
              ))}
            </div>
            <div className="float-card fc1">
              <ChartColumn size={18} strokeWidth={2} />
              <div>
                <b>Sales today</b>
                <span>Live dashboard</span>
              </div>
            </div>
            <div className="float-card fc2">
              <Receipt size={18} strokeWidth={2} />
              <div>
                <b>Invoice #1042</b>
                <span>Paid via POS</span>
              </div>
            </div>
            <div className="float-card fc3">
              <Boxes size={18} strokeWidth={2} />
              <div>
                <b>Stock synced</b>
                <span>3 branches</span>
              </div>
            </div>
          </div>
        </div>
        <div className="marquee hero-marquee" aria-label="Organizations we have worked with">
          <div className="marquee-track">
            {[...CLIENTS, ...CLIENTS].map((e, t) => (
              <span key={t} aria-hidden={t >= CLIENTS.length || undefined}>
                {e}
              </span>
            ))}
          </div>
        </div>
      </section>
      <section className="stat-strip">
        <div className="wrap stat-strip-grid">
          <div className="reveal">
            <b>
              <CountUp to={40} suffix="+" />
            </b>
            <span>Digital services</span>
          </div>
          <div className="reveal">
            <b>
              <CountUp to={15} suffix="+" />
            </b>
            <span>Industries served</span>
          </div>
          <div className="reveal">
            <b>
              <CountUp to={100} suffix="%" />
            </b>
            <span>Code ownership</span>
          </div>
          <div className="reveal">
            <b>24/7</b>
            <span>Monitoring & support</span>
          </div>
        </div>
      </section>
      <section className="sec">
        <div className="wrap">
          <div className="head reveal">
            <p className="eyebrow orange">What We Do</p>
            <h2>Software Development, POS, ERP, E-commerce & IT Solutions</h2>
            <p>
              One accountable team for the systems your business runs on - from the first line of code to
              long-term support.
            </p>
          </div>
          <div className="sol-grid">
            {SOLUTIONS.map((e, t) => (
              <TiltCard
                key={e.h}
                as={Link}
                to={e.href}
                className="sol-card reveal"
                style={{
                  transitionDelay: `${t * 60}ms`,
                }}
              >
                <span className="sol-shine" aria-hidden="true" />
                <div className="sol-ic">
                  <e.ic size={26} strokeWidth={1.75} />
                </div>
                <h3>{e.h}</h3>
                <p>{e.p}</p>
                <div className="sol-tags">
                  {e.tags.map((e) => (
                    <span key={e}>{e}</span>
                  ))}
                </div>
                <span className="sol-more">
                  {'Learn more '}
                  <ArrowRight size={15} strokeWidth={2} />
                </span>
              </TiltCard>
            ))}
          </div>
        </div>
      </section>
      <section className="sec spot">
        <div className="wrap spot-grid">
          <div className="spot-visual reveal" aria-hidden="true">
            <div className="stack3d">
              <div className="panel p-back">
                <div className="ph">
                  <i />
                  <i />
                  <i />
                </div>
                <div className="bars">
                  {[40, 65, 52, 80, 70, 95, 60].map((e, t) => (
                    <span
                      key={t}
                      style={{
                        height: `${e}%`,
                      }}
                    />
                  ))}
                </div>
              </div>
              <div className="panel p-mid">
                <div className="ph">
                  <i />
                  <i />
                  <i />
                </div>
                <div className="rows">
                  {['Inventory', 'Purchasing', 'Accounting', 'HR & Payroll'].map((e) => (
                    <div key={e}>
                      <span>{e}</span>
                      <em />
                    </div>
                  ))}
                </div>
              </div>
              <div className="panel p-front">
                <div className="pos-top">
                  <b>POS</b>
                  <span>Counter 1</span>
                </div>
                <div className="pos-lines">
                  <div>
                    <span>Item A × 2</span>
                    <span>•••</span>
                  </div>
                  <div>
                    <span>Item B × 1</span>
                    <span>•••</span>
                  </div>
                  <div>
                    <span>Item C × 3</span>
                    <span>•••</span>
                  </div>
                </div>
                <div className="pos-pay">Charge</div>
              </div>
            </div>
          </div>
          <div className="spot-copy">
            <p className="eyebrow orange reveal">Business Systems</p>
            <h2 className="reveal">POS & ERP Software Built Around Your Business</h2>
            <p className="reveal">
              Stop juggling spreadsheets and disconnected apps. We build point-of-sale and ERP systems that
              share one database, so every sale updates stock, accounts, and reports instantly - across every
              branch.
            </p>
            <div className="spot-lists">
              <div className="reveal">
                <h3>
                  <Receipt size={18} strokeWidth={2} />
                  {' POS Systems'}
                </h3>
                <ul>
                  {POS_FEATURES.map((e) => (
                    <li key={e}>{e}</li>
                  ))}
                </ul>
                <Link to="/pos-software-development" className="more">
                  POS software development →
                </Link>
              </div>
              <div className="reveal">
                <h3>
                  <Boxes size={18} strokeWidth={2} />
                  {' ERP & Management'}
                </h3>
                <ul>
                  {ERP_FEATURES.map((e) => (
                    <li key={e}>{e}</li>
                  ))}
                </ul>
                <Link to="/erp-software-development" className="more">
                  ERP software development →
                </Link>
              </div>
            </div>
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
            <p className="eyebrow orange">More Services</p>
            <h2>Mobile Apps, SaaS, Cloud & AI Automation</h2>
            <p>
              Everything else your product needs - from mobile apps and SaaS platforms to AI agents and
              integrations.
            </p>
          </div>
          <div className="svc-grid">
            {MORE_SERVICES.map((e, t) => (
              <Link
                key={e.title}
                to={e.href}
                className="svc reveal"
                style={{
                  transitionDelay: `${(t % 4) * 60}ms`,
                }}
              >
                <img
                  src={`https://images.unsplash.com/photo-${e.img}?w=600&q=80&auto=format`}
                  alt={e.alt}
                  width="600"
                  height="400"
                  loading="lazy"
                  decoding="async"
                />
                <div className="ov" />
                <h3>{e.title}</h3>
                <span className="arr">
                  <ArrowRight size={16} strokeWidth={2} />
                </span>
              </Link>
            ))}
          </div>
          <div
            style={{
              textAlign: 'center',
              marginTop: 40,
            }}
          >
            <Link to="/services" className="btn btn-ghost">
              View All Services
            </Link>
          </div>
        </div>
      </section>
      <section className="sec">
        <div className="wrap">
          <div className="head reveal">
            <p className="eyebrow orange">How We Work</p>
            <h2>From Idea to Launch in 5 Clear Steps</h2>
            <p>A proven delivery process that keeps you informed, in control, and on schedule.</p>
          </div>
          <ol className="proc">
            {PROCESS.map((e, t) => (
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
      <section
        className="sec"
        style={{
          background: 'var(--gray-bg)',
        }}
      >
        <div className="wrap">
          <div className="head reveal">
            <p className="eyebrow orange">Success Stories</p>
            <h2>Projects That Made a Difference</h2>
          </div>
          <div className="tabs" role="tablist">
            {CASES.map((n, r) => (
              <button
                key={n.label}
                role="tab"
                aria-selected={activeCase === r}
                className={`tab${activeCase === r ? ' active' : ''}`}
                onClick={() => setActiveCase(r)}
              >
                {n.label}
              </button>
            ))}
          </div>
          {CASES.map(
            (t, n) =>
              activeCase === n && (
                <div key={t.label} className="case">
                  <div>
                    <p className="case-tag">{t.tag}</p>
                    <h3>{t.h}</h3>
                    <p>{t.desc}</p>
                    <h4>Key Outcomes</h4>
                    <ul className="impact">
                      {t.impact.map((e) => (
                        <li key={e}>
                          <span>{e}</span>
                        </li>
                      ))}
                    </ul>
                    <Link to="/portfolio" className="btn">
                      View Portfolio
                    </Link>
                  </div>
                  <div className="case-img">
                    <img src={t.img} alt={t.alt} loading="lazy" decoding="async" />
                  </div>
                </div>
              ),
          )}
        </div>
      </section>
      <section className="sec clients">
        <div className="wrap">
          <div className="head reveal">
            <p
              className="eyebrow"
              style={{
                color: 'var(--orange)',
              }}
            >
              Client Love
            </p>
            <h2>What Our Clients Say</h2>
            <p>Don't take our word for it - hear directly from the teams we've partnered with.</p>
          </div>
          <div className="tst-row">
            {TESTIMONIALS.map((e, t) => (
              <figure
                key={e.name}
                className="tst-card reveal"
                style={{
                  transitionDelay: `${t * 70}ms`,
                }}
              >
                <div className="stars" aria-label="5 out of 5 stars">
                  ★★★★★
                </div>
                <blockquote className="quote">"{e.quote}"</blockquote>
                <figcaption className="who">
                  <img
                    src={`https://images.unsplash.com/photo-${e.face}?w=80&q=80&auto=format`}
                    alt={`${e.name}, ${e.role}`}
                    width="34"
                    height="34"
                    loading="lazy"
                    decoding="async"
                  />
                  <div>
                    <b>{e.name}</b>
                    <span>{e.role}</span>
                  </div>
                </figcaption>
              </figure>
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
            <p className="eyebrow orange">AI & Automation</p>
            <h2>AI Automation That Runs Your Business 24/7</h2>
          </div>
          <div className="ai-wrap">
            <div className="ai-side reveal">
              {[
                {
                  h: 'AI Agents & Chatbots',
                  p: 'Agents and assistants trained on your business that answer, qualify, and act.',
                  href: '/ai-agents-chatbots',
                },
                {
                  h: 'Workflow Automation',
                  p: 'n8n, Make, and custom pipelines with AI steps that remove busywork.',
                  href: '/workflow-automation',
                },
                {
                  h: 'Telegram / Discord Bots',
                  p: 'Moderation, alerts, AI assistants, and paid access for your community.',
                  href: '/telegram-discord-bots',
                },
                {
                  h: 'Crypto Trading Bots',
                  p: 'Your strategy executed 24/7 with backtesting and hard risk limits.',
                  href: '/crypto-trading-bots',
                },
                {
                  h: 'Mining & Node Tools',
                  p: 'Node deployment, validator monitoring, and mining fleet dashboards.',
                  href: '/mining-node-tools',
                },
              ].map((e, t) => (
                <Link key={e.h} to={e.href} className={`item${t === 0 ? ' active' : ''}`}>
                  <h3>{e.h}</h3>
                  <p>{e.p}</p>
                </Link>
              ))}
            </div>
            <div className="ai-main reveal">
              <h3>Put AI and Automation to Work</h3>
              <p>
                We design agents, bots, and automated workflows around your real processes - connected to your
                POS, ERP, CRM, and other tools, monitored in production, and fully owned by you.
              </p>
              <div className="ai-feats">
                {AI_FEATURES.map((e) => (
                  <div key={e.label} className="ai-feat">
                    <div className="ic">
                      <e.ic size={24} strokeWidth={1.75} />
                    </div>
                    <p>{e.label}</p>
                  </div>
                ))}
              </div>
              <Link
                to="/ai-agents-chatbots"
                className="btn btn-orange"
                style={{
                  marginTop: 26,
                }}
              >
                Explore AI Solutions
              </Link>
            </div>
          </div>
        </div>
      </section>
      <section
        className="sec"
        style={{
          background: 'var(--navy)',
          color: '#fff',
        }}
      >
        <div className="wrap">
          <div className="head reveal">
            <p
              className="eyebrow"
              style={{
                color: 'var(--orange)',
              }}
            >
              Industry Expertise
            </p>
            <h2
              style={{
                color: '#fff',
              }}
            >
              Industries We Build For
            </h2>
          </div>
          <div className="ind-grid">
            {industries.map((e) => (
              <div key={e.h} className="ind">
                <img src={e.img} alt={`${e.h} software development`} loading="lazy" decoding="async" />
                <div className="ov" />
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
            <p className="eyebrow orange">Why AE Seller</p>
            <h2>A Technology Partner You Can Rely On</h2>
          </div>
          <div className="why-grid">
            {WHY_US.map((e, t) => (
              <TiltCard
                key={e.h}
                className="why reveal"
                max={6}
                style={{
                  transitionDelay: `${(t % 3) * 70}ms`,
                }}
              >
                <div className="ic">
                  <e.ic size={22} strokeWidth={1.75} />
                </div>
                <div>
                  <h3>{e.h}</h3>
                  <p>{e.p}</p>
                </div>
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
            <p className="eyebrow orange">Engagement Models</p>
            <h2>Flexible Ways to Work Together</h2>
            <p>
              Choose the partnership model that fits your project and timeline - or mix and match as you
              scale. Every project starts with a free consultation and a custom quote.
            </p>
          </div>
          <div className="eng-grid">
            {ENGAGEMENT_MODELS.map((e) => (
              <div key={e.h} className="eng reveal">
                <div className="ic">
                  <e.ic size={24} strokeWidth={1.75} />
                </div>
                <h3>{e.h}</h3>
                <p>{e.p}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="sec stack-sec">
        <div className="wrap">
          <div className="head reveal">
            <p className="eyebrow orange">Technology</p>
            <h2>Built on Modern, Proven Technology</h2>
          </div>
        </div>
        <div className="marquee" aria-label="Technologies we use">
          <div className="marquee-track">
            {[...TECH_STACK, ...TECH_STACK].map((e, t) => (
              <span key={t} className="chip" aria-hidden={t >= TECH_STACK.length || undefined}>
                {e}
              </span>
            ))}
          </div>
        </div>
        <div className="marquee rev" aria-hidden="true">
          <div className="marquee-track">
            {[...TECH_STACK]
              .reverse()
              .concat([...TECH_STACK].reverse())
              .map((e, t) => (
                <span key={t} className="chip">
                  {e}
                </span>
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
        <div className="wrap faq-wrap">
          <div className="head reveal">
            <p className="eyebrow orange">FAQ</p>
            <h2>Frequently Asked Questions</h2>
            <p>Quick answers about our software, POS, ERP, e-commerce, and IT services.</p>
          </div>
          <div className="faq">
            {HOME_FAQ.map((e, t) => (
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
      <section className="sec">
        <div className="wrap">
          <div className="head reveal">
            <p className="eyebrow orange">Blog & Insights</p>
            <h2>Ideas Worth Reading</h2>
          </div>
          <div className="ins-tabs">
            {BLOG_TABS.map((e) => (
              <button
                key={e}
                className={`ins-tab${blogTab === e ? ' active' : ''}`}
                onClick={() => setBlogTab(e)}
              >
                {e}
              </button>
            ))}
          </div>
          <div className="blog-grid">
            {posts.map((e) => (
              <article key={e.slug} className="blog">
                <div className="img">
                  <img
                    src={blogImage(e)}
                    alt={e.h}
                    width="600"
                    height="340"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <div className="bd">
                  <h3>{e.h}</h3>
                  <p>{e.p}</p>
                  <Link to={`/insights/${e.slug}`} className="more">
                    Read Article →
                  </Link>
                </div>
              </article>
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
          <div className="contact-grid">
            <div>
              <p
                className="eyebrow orange"
                style={{
                  marginBottom: 12,
                }}
              >
                Get In Touch
              </p>
              <h2>Tell Us About Your Project</h2>
              <p className="sub">
                Whether you need a website, web app, POS, ERP, or online store - share a rough idea or a
                detailed spec and we'll help you clarify scope, estimate cost, and plan a path to launch.
              </p>
              <div className="cinfo">
                <div>
                  <span className="ic">
                    <Mail size={18} strokeWidth={1.75} />
                  </span>{' '}
                  <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
                </div>
                <div>
                  <span className="ic">
                    <Mail size={18} strokeWidth={1.75} />
                  </span>{' '}
                  <a href={`mailto:${INFO_EMAIL}`}>{INFO_EMAIL}</a>
                </div>
                <div>
                  <span className="ic">
                    <Phone size={18} strokeWidth={1.75} />
                  </span>{' '}
                  <a href={PHONE_HREF}>{WHATSAPP_DISPLAY}</a>
                </div>
                <div>
                  <span className="ic">
                    <MessageCircle size={18} strokeWidth={1.75} />
                  </span>{' '}
                  <a href={WHATSAPP_HREF} target="_blank" rel="noopener noreferrer">
                    Chat on WhatsApp
                  </a>
                </div>
                <div>
                  <span className="ic">
                    <MapPin size={18} strokeWidth={1.75} />
                  </span>
                  {' Coquitlam, Canada - Karachi, Pakistan'}
                </div>
              </div>
            </div>
            <div>
              {sent ? (
                <div className="form-card">
                  <p
                    className="success-msg"
                    role="status"
                    style={{
                      fontSize: 18,
                      padding: '40px 0',
                    }}
                  >
                    <CircleCheck size={22} strokeWidth={1.75} />
                    {" Thanks! We'll reach out within 24 hours."}
                  </p>
                </div>
              ) : (
                <div className="form-card">
                  <h3>Start the Conversation</h3>
                  <form onSubmit={onSubmit}>
                    <div {...honeypotField.wrapperProps}>
                      <input {...honeypotField.inputProps} />
                    </div>
                    <div className="fld">
                      <input
                        name="name"
                        value={form.name}
                        onChange={onChange}
                        placeholder="Your Name*"
                        aria-label="Your name"
                        autoComplete="name"
                        required
                      />
                    </div>
                    <div className="fld">
                      <input
                        name="email"
                        type="email"
                        value={form.email}
                        onChange={onChange}
                        placeholder="Email Address*"
                        aria-label="Email address"
                        autoComplete="email"
                        required
                      />
                    </div>
                    <div className="fld">
                      <input
                        name="phone"
                        type="tel"
                        value={form.phone}
                        onChange={onChange}
                        placeholder="Phone / WhatsApp"
                        aria-label="Phone or WhatsApp number"
                        autoComplete="tel"
                      />
                    </div>
                    <div className="fld">
                      <textarea
                        name="message"
                        value={form.message}
                        onChange={onChange}
                        placeholder="Describe your project…"
                        aria-label="Project description"
                        rows={4}
                      />
                    </div>
                    <p className="agree">
                      {'By submitting you agree to our '}
                      <Link to="/privacy">Privacy Policy</Link>.
                    </p>
                    <div className="submit">
                      <button
                        type="submit"
                        className="btn"
                        disabled={sending}
                        style={{
                          width: '100%',
                          justifyContent: 'center',
                        }}
                      >
                        {sending ? 'Sending…' : 'Send Message →'}
                      </button>
                    </div>
                    {error && (
                      <p className="form-error" role="alert">
                        {error}
                      </p>
                    )}
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
