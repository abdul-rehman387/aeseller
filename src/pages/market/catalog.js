// Digital products store: categories, filters and helpers (no React, also used by the SEO module).
// Category / subcategory slugs are stored in products.category / products.subcategory.

/** Our own images load from the current site: going through the bare domain costs a redirect that some networks drop. */
export const imgSrc = (url) => url?.replace(/^https:\/\/(www\.)?aeseller\.com(?=\/)/, '').replace(/^\/store-covers\/[^?]+$/, '$&?v=2') // v=2: some browsers had stored a "not found" reply

export const STORE_PATH = '/marketplace'
export const DEVELOPERS_PATH = '/seller/developers'

export const CATALOG = [
  {
    slug: 'digital-downloads',
    name: 'Digital Download Products',
    icon: 'download',
    short: 'Ready-made templates, sheets and guides',
    description:
      'Instant-download business templates, Excel and Google Sheets tools, Canva and social media templates, ebooks and design assets to save hours of work.',
    subs: [
      { slug: 'business-templates', name: 'Business Templates' },
      { slug: 'excel-google-sheets', name: 'Excel & Google Sheets' },
      { slug: 'canva-templates', name: 'Canva Templates' },
      { slug: 'ebooks-guides', name: 'Ebooks & Guides' },
      { slug: 'social-media-templates', name: 'Social Media Templates' },
      { slug: 'graphics-design-assets', name: 'Graphics & Design Assets' },
    ],
  },
  {
    slug: 'ai-automation',
    name: 'AI Automation Packages',
    icon: 'workflow',
    short: 'Plug-and-play workflows that run your business',
    description:
      'Pre-built n8n, Make.com and Zapier automations, plus WhatsApp, email and e-commerce workflows you can import and run in minutes.',
    subs: [
      { slug: 'n8n-workflows', name: 'n8n Workflows' },
      { slug: 'make-automation', name: 'Make.com Automation' },
      { slug: 'zapier-automation', name: 'Zapier Automation' },
      { slug: 'whatsapp-automation', name: 'WhatsApp Automation' },
      { slug: 'email-automation', name: 'Email Automation' },
      { slug: 'ecommerce-automation', name: 'Ecommerce Automation' },
    ],
  },
  {
    slug: 'website-development',
    name: 'Website & Development Products',
    icon: 'code',
    short: 'Themes, templates, scripts and UI kits',
    description:
      'WordPress, Elementor, WooCommerce and Shopify themes, HTML/CSS and React templates, PHP scripts and Figma UI kits for faster, better-looking websites and apps.',
    subs: [
      { slug: 'wordpress-themes', name: 'WordPress Themes' },
      { slug: 'elementor-templates', name: 'Elementor Templates' },
      { slug: 'woocommerce-templates', name: 'WooCommerce Templates' },
      { slug: 'shopify-themes', name: 'Shopify Themes' },
      { slug: 'html-css-templates', name: 'HTML & CSS Templates' },
      { slug: 'react-templates', name: 'React Templates' },
      { slug: 'php-scripts', name: 'PHP Scripts' },
      { slug: 'figma-ui-kits', name: 'Figma UI Kits' },
    ],
  },
  {
    slug: 'business-software',
    name: 'Business Management Software',
    icon: 'building',
    short: 'CRM, POS, ERP and inventory systems',
    description:
      'Ready-to-deploy CRM, POS, inventory, institute management, HR and payroll, accounting and ERP software built by the AE Seller team.',
    subs: [
      { slug: 'crm-software', name: 'CRM Software' },
      { slug: 'pos-software', name: 'POS Software' },
      { slug: 'inventory-management', name: 'Inventory Management' },
      { slug: 'institute-management', name: 'Institute Management' },
      { slug: 'hr-payroll', name: 'HR & Payroll' },
      { slug: 'accounting-software', name: 'Accounting Software' },
      { slug: 'erp-systems', name: 'ERP Systems' },
    ],
  },
  {
    slug: 'ai-business-tools',
    name: 'AI Business Tools',
    icon: 'sparkles',
    short: 'AI chatbots, agents and growth tools',
    description:
      'AI chatbots, customer support agents, content and SEO generators, marketing and lead generation tools, and AI voice agents for growing businesses.',
    subs: [
      { slug: 'ai-chatbots', name: 'AI Chatbots' },
      { slug: 'ai-customer-support', name: 'AI Customer Support' },
      { slug: 'ai-content-generators', name: 'AI Content Generators' },
      { slug: 'ai-seo-tools', name: 'AI SEO Tools' },
      { slug: 'ai-marketing-tools', name: 'AI Marketing Tools' },
      { slug: 'ai-lead-generation', name: 'AI Lead Generation' },
      { slug: 'ai-voice-agents', name: 'AI Voice Agents' },
    ],
  },
]

export const PRODUCT_TYPES = [
  { id: 'download', name: 'Digital Downloads' },
  { id: 'software', name: 'Software' },
  { id: 'saas', name: 'SaaS' },
  { id: 'template', name: 'Templates' },
  { id: 'automation', name: 'Automation' },
]

/** Same names as the Industries page (src/data/industries.js). */
export const INDUSTRIES = [
  { slug: 'corporate', name: 'Corporate' },
  { slug: 'ecommerce', name: 'Ecommerce' },
  { slug: 'education', name: 'Education' },
  { slug: 'logistics', name: 'Logistics' },
  { slug: 'saas', name: 'SaaS' },
  { slug: 'cloud', name: 'Cloud' },
]

export const SORTS = [
  { id: 'featured', name: 'Featured' },
  { id: 'newest', name: 'Newest' },
  { id: 'bestselling', name: 'Best selling' },
  { id: 'rating', name: 'Top rated' },
  { id: 'trending', name: 'Trending' },
  { id: 'price-asc', name: 'Price: low to high' },
  { id: 'price-desc', name: 'Price: high to low' },
]

export const SHOWCASE = [
  { id: 'featured', title: 'Featured Products', test: (p) => p.featured, sort: 'featured' },
  { id: 'trending', title: 'Trending Products', test: (p) => p.view_count > 0, sort: 'trending' },
  { id: 'bestselling', title: 'Best Selling Products', test: (p) => p.bestseller || p.sales_count > 0, sort: 'bestselling' },
  { id: 'new', title: 'New Arrivals', test: () => true, sort: 'newest' },
  { id: 'rating', title: 'Top Rated Products', test: (p) => p.rating_count > 0, sort: 'rating' },
]

export const getCategory = (slug) => CATALOG.find((c) => c.slug === slug) || null
export const getSub = (cat, slug) => cat?.subs.find((s) => s.slug === slug) || null

export const categoryPath = (cat, sub) =>
  cat ? `${STORE_PATH}/category/${cat}${sub ? `/${sub}` : ''}` : STORE_PATH
export const productPath = (slug) => `${STORE_PATH}/product/${slug}`

/** Price the buyer pays. */
export const effectivePrice = (p) => Number(p.sale_price ?? p.price ?? 0)
export const isDiscounted = (p) => p.sale_price !== null && p.sale_price !== undefined && Number(p.sale_price) < Number(p.price)
export const discountPercent = (p) =>
  isDiscounted(p) && Number(p.price) > 0 ? Math.round((1 - Number(p.sale_price) / Number(p.price)) * 100) : 0

export function priceLabel(amount, currency = 'USD') {
  const n = Number(amount || 0)
  if (n === 0) return 'Free'
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: n % 1 ? 2 : 0 }).format(n)
  } catch {
    return `${currency} ${n}`
  }
}

/** Sort a product list in place-safe way. */
export function sortProducts(list, sort) {
  const by = {
    featured: (a, b) => b.featured - a.featured || b.bestseller - a.bestseller || b.sales_count - a.sales_count || dateDesc(a, b),
    newest: dateDesc,
    bestselling: (a, b) => b.sales_count - a.sales_count || b.bestseller - a.bestseller || dateDesc(a, b),
    rating: (a, b) => b.rating_avg - a.rating_avg || b.rating_count - a.rating_count,
    trending: (a, b) => b.view_count - a.view_count || b.sales_count - a.sales_count,
    'price-asc': (a, b) => effectivePrice(a) - effectivePrice(b),
    'price-desc': (a, b) => effectivePrice(b) - effectivePrice(a),
  }[sort] || dateDesc
  return [...list].sort(by)
}
const dateDesc = (a, b) => String(b.published_at || b.created_at).localeCompare(String(a.published_at || a.created_at))

/** Columns the store lists need (no description). */
export const PRODUCT_LIST_COLS =
  'id, slug, title, short_description, category, subcategory, product_type, industries, tags, price, sale_price, currency, thumbnail_url, seller_name, featured, bestseller, sales_count, view_count, rating_avg, rating_count, created_at, published_at'

export const ORDER_STATUS = {
  pending: 'Awaiting payment',
  completed: 'Completed',
  cancelled: 'Cancelled',
  refunded: 'Refunded',
}
