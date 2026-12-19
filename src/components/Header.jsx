import { useState, useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import logo from '../assets/AE-Seller-Logo.webp'
import QuoteModal from './QuoteModal'
import UserMenu from './UserMenu'
import useHeaderUser from '../lib/useHeaderUser'
import { storePathFor } from '../pages/market/useStorePath'
import { ArrowRight, Users } from 'lucide-react'
import { CATALOG, categoryPath } from '../pages/market/catalog'
import { CategoryIcon } from '../pages/market/ProductCard'

const megaLinks = [
  {
    cat: 'AI & Web3 Automation',
    href: '/services',
    hot: true,
    links: [
      { label: 'Custom AI Agents & Chatbots', href: '/ai-agents-chatbots' },
      { label: 'Workflow Automation', href: '/workflow-automation' },
      { label: 'Telegram / Discord Bots', href: '/telegram-discord-bots' },
      { label: 'Crypto Trading Bots', href: '/crypto-trading-bots' },
      { label: 'Mining & Node Tools', href: '/mining-node-tools' },
    ]
  },
  {
    cat: 'Mobile App Development',
    href: '/mobile-app-development',
    links: [
      { label: 'iOS App Development', href: '/ios-app-development' },
      { label: 'Android App Development', href: '/android-app-development' },
      { label: 'Cross-Platform Apps', href: '/cross-platform-apps' },
      { label: 'React Native Apps', href: '/react-native-apps' },
    ]
  },
  {
    cat: 'Custom Software Development',
    href: '/services',
    links: [
      { label: 'ERP & Management Software', href: '/erp-software-development' },
      { label: 'POS Software', href: '/pos-software-development' },
      { label: 'Enterprise Software', href: '/enterprise-software' },
      { label: 'SaaS Development', href: '/saas-development' },
      { label: 'Legacy Modernization', href: '/legacy-modernization' },
      { label: 'API Integration', href: '/api-integration' },
    ]
  },
  {
    cat: 'Web Development',
    href: '/services',
    links: [
      { label: 'React / Next.js', href: '/react-nextjs-development' },
      { label: 'Node.js Back-End', href: '/nodejs-development' },
      { label: 'E-Commerce', href: '/ecommerce-development' },
      { label: 'CMS Solutions', href: '/cms-solutions' },
    ]
  },
  {
    cat: 'Blockchain Development',
    href: '/services',
    links: [
      { label: 'Smart Contracts', href: '/smart-contracts' },
      { label: 'DeFi Platforms', href: '/defi-platforms' },
      { label: 'NFT Marketplace', href: '/nft-marketplace' },
      { label: 'Web3 Integration', href: '/web3-integration' },
    ]
  },
  {
    cat: 'Cloud Services',
    href: '/services',
    links: [
      { label: 'AWS Solutions', href: '/aws-solutions' },
      { label: 'Azure DevOps', href: '/azure-devops' },
      { label: 'Cloud Migration', href: '/cloud-migration' },
      { label: 'DevOps CI/CD', href: '/devops-cicd' },
    ]
  },
  {
    cat: 'Game Development',
    href: '/services',
    links: [
      { label: 'Unity 3D Games', href: '/unity-3d-games' },
      { label: 'Unreal Engine', href: '/unreal-engine' },
      { label: 'AR/VR Games', href: '/ar-vr-games' },
      { label: 'Casual Mobile Games', href: '/casual-mobile-games' },
    ]
  },
  {
    cat: 'Digital Marketing',
    href: '/services',
    links: [
      { label: 'SEO / Content', href: '/seo-content' },
      { label: 'PPC Advertising', href: '/ppc-advertising' },
      { label: 'Social Media', href: '/social-media-marketing' },
      { label: 'Brand Strategy', href: '/brand-strategy' },
    ]
  },
]

export default function Header() {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  // Which mega menu is open: 'services', 'marketplace' or null.
  const [megaOpen, setMegaOpen] = useState(null)
  const [quoteOpen, setQuoteOpen] = useState(false)
  const megaTimer = useRef(null)
  const { pathname } = useLocation()
  const user = useHeaderUser()
  const storePath = storePathFor(user)
  const inStore = /^\/(marketplace|buyer|seller)(\/|$)/.test(pathname)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close menus on route change (derived during render, not in an effect).
  const [lastPath, setLastPath] = useState(pathname)
  if (pathname !== lastPath) {
    setLastPath(pathname)
    setMenuOpen(false)
    setMegaOpen(null)
  }

  const openMega = (which) => { clearTimeout(megaTimer.current); setMegaOpen(which) }
  const closeMega = () => { megaTimer.current = setTimeout(() => setMegaOpen(null), 160) }
  const keepMega = () => clearTimeout(megaTimer.current)

  const isActive = (path) => pathname === path ? 'active' : ''

  return (
    <>
      <header className={scrolled || menuOpen ? 'scrolled' : ''}>
      <div className="wrap">
        <nav className="nav">
          <Link to="/" className="logo">
            <img src={logo} alt="AE Seller - Advanced Enterprise Seller" width="408" height="100" />
          </Link>

          <div className={`menu${menuOpen ? ' open' : ''}`}>
            <Link to="/" className={isActive('/')}>Home</Link>

            <div
              className={`has-mega${megaOpen === 'services' ? ' open' : ''}`}
              onMouseEnter={() => openMega('services')}
              onMouseLeave={closeMega}
            >
              <Link to="/services" className={isActive('/services')} aria-haspopup="true" aria-expanded={megaOpen === 'services'} onFocus={() => openMega('services')}>
                Services <span className="chevron">▾</span>
              </Link>
            </div>

            <div
              className={`has-mega${megaOpen === 'marketplace' ? ' open' : ''}`}
              onMouseEnter={() => openMega('marketplace')}
              onMouseLeave={closeMega}
            >
              <Link to={storePath} className={inStore ? 'active' : ''} aria-haspopup="true" aria-expanded={megaOpen === 'marketplace'} onFocus={() => openMega('marketplace')}>
                Marketplace <span className="chevron">▾</span>
              </Link>
            </div>

            <Link to="/technologies" className={isActive('/technologies')}>Technologies</Link>
            <Link to="/portfolio" className={isActive('/portfolio')}>Portfolio</Link>
            <Link to="/about" className={isActive('/about')}>About Us</Link>
            {!user && <Link to="/login" rel="nofollow" className={`nav-login ${isActive('/login')}`.trim()}>Login</Link>}
            <button className="btn btn-sm hide-mobile" style={{marginLeft:8}} onClick={() => setQuoteOpen(true)}>Get a Quote</button>
            <button className="btn mobile-cta" onClick={() => setQuoteOpen(true)}>Get a Quote</button>
          </div>

          {user && <UserMenu user={user} />}

          <button
            className={`burger${menuOpen ? ' open' : ''}`}
            onClick={() => setMenuOpen(v => !v)}
            aria-label="Toggle menu"
          >
            <span /><span /><span />
          </button>
        </nav>
      </div>

      <div
        className={`mega-menu${megaOpen === 'services' ? ' open' : ''}`}
        onMouseEnter={keepMega}
        onMouseLeave={closeMega}
        aria-hidden={megaOpen !== 'services'}
      >
        <div className="wrap">
          <div className="mega-inner">
            <div className="mega-promo">
              <h3>Put AI to Work</h3>
              <p>AE Seller builds AI agents, bots, and automations that run your operations around the clock.</p>
              <img
                src="https://images.unsplash.com/photo-1677442136019-21780ecad995?w=480&q=80&auto=format"
                alt=""
              />
              <Link to="/ai-agents-chatbots" className="btn btn-sm">Explore AI Services</Link>
            </div>
            <div className="mega-cols">
              {megaLinks.map((col) => (
                <div key={col.cat} className={`mega-col-group${col.hot ? ' hot' : ''}`}>
                  <Link to={col.href} className="mega-cat">
                    {col.cat}{col.hot && <span className="mega-new">NEW</span>}
                  </Link>
                  <ul className="mega-links">
                    {col.links.map((l) => {
                      const label = typeof l === 'string' ? l : l.label
                      const href = typeof l === 'string' ? col.href : l.href
                      return <li key={label}><Link to={href}>{label}</Link></li>
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div
        className={`mega-menu mega-market${megaOpen === 'marketplace' ? ' open' : ''}`}
        onMouseEnter={keepMega}
        onMouseLeave={closeMega}
        aria-hidden={megaOpen !== 'marketplace'}
      >
        <div className="wrap">
          <div className="mm-cols">
            {CATALOG.map((c) => (
              <div key={c.slug} className="mm-col">
                <Link to={categoryPath(c.slug)} className="mm-head" tabIndex={megaOpen === 'marketplace' ? 0 : -1}>
                  <span className="mm-icon"><CategoryIcon name={c.icon} size={20} /></span>
                  <span>
                    <strong>{c.name}</strong>
                    <small>{c.short}</small>
                  </span>
                </Link>
                <ul className="mega-links">
                  {c.subs.map((s) => (
                    <li key={s.slug}>
                      <Link to={categoryPath(c.slug, s.slug)} tabIndex={megaOpen === 'marketplace' ? 0 : -1}>{s.name}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="mm-foot">
            <p>Templates, automations, software and AI tools from AE Seller - instant access after purchase.</p>
            <div>
              <Link to="/marketplace/developers" className="mm-dev" tabIndex={megaOpen === 'marketplace' ? 0 : -1}>
                <Users size={16} /> Hire Developers
              </Link>
              <Link to={storePath} className="btn btn-sm" tabIndex={megaOpen === 'marketplace' ? 0 : -1}>
                View All Products <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </div>
      </div>
      </header>
      {quoteOpen && <QuoteModal onClose={() => setQuoteOpen(false)} />}
    </>
  )
}
