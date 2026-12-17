import { Link } from 'react-router-dom'
import { MessageCircle } from 'lucide-react'
import { WHATSAPP_HREF } from '../data/contact'

/** Primary contact CTA plus a WhatsApp button. */
export default function HeroCtas({ label = 'Book a Free Consultation' }) {
  return (
    <div className="hero-ctas">
      <Link to="/contact" className="btn btn-orange">{label}</Link>
      <a href={WHATSAPP_HREF} className="btn btn-wa" target="_blank" rel="noopener noreferrer">
        <MessageCircle size={17} strokeWidth={2} /> WhatsApp
      </a>
    </div>
  )
}
