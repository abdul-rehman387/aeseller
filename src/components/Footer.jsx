import { Link } from 'react-router-dom'
import { Mail, Phone, MessageCircle } from 'lucide-react'
import logo from '../assets/AE-Seller-Logo-light.webp'
import SocialLinks from './SocialIcons'
import { CONTACT_EMAIL, INFO_EMAIL, PHONE_HREF, WHATSAPP_DISPLAY, WHATSAPP_HREF } from '../data/contact'

const services = [
  { label: 'POS Software', href: '/pos-software-development' },
  { label: 'ERP & Management Software', href: '/erp-software-development' },
  { label: 'AI Agents & Chatbots', href: '/ai-agents-chatbots' },
  { label: 'Workflow Automation', href: '/workflow-automation' },
  { label: 'Telegram / Discord Bots', href: '/telegram-discord-bots' },
  { label: 'Crypto Trading Bots', href: '/crypto-trading-bots' },
  { label: 'Mining & Node Tools', href: '/mining-node-tools' },
  { label: 'Mobile App Development', href: '/mobile-app-development' },
  { label: 'SaaS Development', href: '/saas-development' },
  { label: 'React / Next.js', href: '/react-nextjs-development' },
  { label: 'E-Commerce Development', href: '/ecommerce-development' },
  { label: 'Smart Contracts', href: '/smart-contracts' },
]
const technologies = [
  'React / React Native','Node.js','Python','Java','.NET / C#',
  'Azure','AWS','Flutter','Unity 3D','PostgreSQL'
]

export default function Footer() {
  return (
    <footer>
      <div className="wrap">
        <div className="ready">
          <p className="small">READY TO START?</p>
          <h2>Let's Build Something<br /><span style={{color:'var(--orange)'}}>Extraordinary</span> Together</h2>
          <Link to="/contact" className="btn">Start Your Project</Link>
        </div>

        <div className="fcols">
          <div className="fcol">
            <h3>Services</h3>
            <div className="flink-grid">
              {services.map(s => <Link key={s.label} to={s.href}>{s.label}</Link>)}
            </div>
          </div>
          <div className="fcol">
            <h3>Technologies</h3>
            <div className="flink-grid">
              {technologies.map(t => <Link key={t} to="/technologies">{t}</Link>)}
            </div>
          </div>
          <div className="fcol">
            <h3>Company</h3>
            <Link to="/about">About AE Seller</Link>
            <Link to="/">Careers</Link>
            <Link to="/industries">Industries</Link>
            <Link to="/insights">Blog & Insights</Link>
            <Link to="/portfolio">Portfolio</Link>
            <Link to="/">Press & Media</Link>
            <Link to="/contact">Contact Us</Link>
          </div>
        </div>

        <div className="locs">
          <h3>Our Offices</h3>
          <div className="loc-codes">
            <span>Coquitlam, Canada</span>
            <span>Karachi, Pakistan</span>
          </div>
          <div className="loc-meta">
            <a href={`mailto:${INFO_EMAIL}`}><Mail size={16} strokeWidth={1.75} /> {INFO_EMAIL}</a>
            <a href={`mailto:${CONTACT_EMAIL}`}><Mail size={16} strokeWidth={1.75} /> {CONTACT_EMAIL}</a>
            <a href={PHONE_HREF}><Phone size={16} strokeWidth={1.75} /> {WHATSAPP_DISPLAY}</a>
            <a href={WHATSAPP_HREF} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} strokeWidth={1.75} /> WhatsApp</a>
          </div>
        </div>

        <div className="fbottom">
          <div className="fbottom-brand">
            <img src={logo} alt="AE Seller - Advanced Enterprise Seller" width="408" height="100" className="fbottom-logo" loading="lazy" />
            <p>© 2026 AE Seller (Advanced Enterprise Seller). All rights reserved.</p>
            <SocialLinks />
          </div>
          <div className="links">
            <Link to="/privacy">Privacy Policy</Link>
            <Link to="/terms">Terms of Service</Link>
            <Link to="/sitemap">Sitemap</Link>
            <Link to="/marketplace">Marketplace</Link>
            <Link to="/login" rel="nofollow">Client Login</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
