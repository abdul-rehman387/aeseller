export const INFO_EMAIL = 'info@aeseller.com'
export const CONTACT_EMAIL = 'contact@aeseller.com'

// All lead-capture forms are delivered to this inbox.
export const LEAD_INBOX = CONTACT_EMAIL

export const SERVICE_OPTIONS = [
  'Custom AI Agents & Chatbots', 'Workflow Automation', 'Telegram / Discord Bots',
  'Crypto Trading Bots', 'Mining & Node Tools',
  'Mobile App Development', 'Custom Software Development', 'Web Development',
  'POS Software', 'ERP / Management Software', 'E-Commerce Development',
  'Blockchain Development', 'Cloud Services',
  'Game Development', 'Digital Marketing', 'Staff Augmentation', 'IT Consulting',
]

// WhatsApp / phone
export const WHATSAPP_DISPLAY = '+1 (424) 441-6410'
export const WHATSAPP_NUMBER = '+14244416410'
export const PHONE_HREF = `tel:${WHATSAPP_NUMBER}`
export const WHATSAPP_HREF = `https://wa.me/${WHATSAPP_NUMBER.slice(1)}?text=Hi%20AE%20Seller%2C%20I'd%20like%20to%20discuss%20a%20project.`

// Official social accounts. Also used as schema.org sameAs, so Google links them to the brand.
export const SOCIAL_LINKS = [
  { id: 'instagram', label: 'Instagram', handle: '@aesellerofficial', href: 'https://www.instagram.com/aesellerofficial/' },
  { id: 'facebook', label: 'Facebook', handle: '@aesellerofficial', href: 'https://www.facebook.com/aesellerofficial' },
  { id: 'linkedin', label: 'LinkedIn', handle: 'AE Seller', href: 'https://www.linkedin.com/company/aeseller' },
]
