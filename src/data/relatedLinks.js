// Links between articles and service pages. Edit ARTICLE_SERVICES when you add an article:
// the article lists these services, and each of those service pages lists the article back.

export const ARTICLE_SERVICES = {
  'cloud-cost-optimization-strategies': ['/aws-solutions', '/cloud-migration', '/devops-cicd'],
  'hipaa-compliant-apps-checklist': ['/enterprise-software', '/mobile-app-development', '/api-integration'],
  'dedicated-mobile-team-signs': ['/mobile-app-development', '/ios-app-development', '/android-app-development'],
}

// Articles for service pages that no article names above.
const EXTRA_ARTICLES = {
  '/casual-mobile-games': ['dedicated-mobile-team-signs'],
}

const PORTFOLIO = '/portfolio'
const SHEETS = '/marketplace/category/digital-downloads/excel-google-sheets'
const REACT = '/marketplace/category/website-development/react-templates'
const HTML = '/marketplace/category/website-development/html-css-templates'
const SOCIAL = '/marketplace/category/digital-downloads/social-media-templates'
const CANVA = '/marketplace/category/digital-downloads/canva-templates'
const BUSINESS = '/marketplace/category/digital-downloads/business-templates'

// Matching portfolio work and marketplace categories (only categories that have products).
const EXTRA_LINKS = {
  '/pos-software-development': [
    { to: PORTFOLIO, h: 'Inventory Dashboard in Our Portfolio', p: 'See the inventory management dashboard and other business systems we have built.' },
    { to: SHEETS, h: 'Inventory & Stock Spreadsheets', p: 'Not ready for a full POS? Start with a ready-made stock or cash flow sheet.' },
  ],
  '/erp-software-development': [
    { to: PORTFOLIO, h: 'CRM & Management Systems in Our Portfolio', p: 'See the CRM, inventory and institute management dashboards we have built.' },
    { to: SHEETS, h: 'Accounting & Planning Spreadsheets', p: 'Not ready for an ERP? Start with a ready-made accounting, stock or project sheet.' },
  ],
  '/ecommerce-development': [{ to: PORTFOLIO, h: 'E-Commerce Stores in Our Portfolio', p: 'See online stores we have built.' }],
  '/react-nextjs-development': [{ to: REACT, h: 'React Templates', p: 'Ready-made dashboard, SaaS landing page and portfolio templates.' }],
  '/cms-solutions': [{ to: HTML, h: 'HTML & CSS Templates', p: 'Ready-made website templates you can download and edit.' }],
  '/seo-content': [{ to: SOCIAL, h: 'Social Media Templates', p: 'Content calendars and post templates to publish more often.' }],
  '/ppc-advertising': [{ to: SOCIAL, h: 'Social Media Templates', p: 'Ready-made designs you can adapt for posts and campaigns.' }],
  '/social-media-marketing': [{ to: SOCIAL, h: 'Social Media Templates', p: 'Post, story and carousel templates, plus a content calendar.' }],
  '/brand-strategy': [
    { to: CANVA, h: 'Canva Templates', p: 'Brand kit, business card and presentation templates.' },
    { to: BUSINESS, h: 'Business Templates', p: 'Company profile, business plan and invoice templates.' },
  ],
}

/** Slugs of the articles to show on a service page. */
export function articlesForService(path) {
  const named = Object.keys(ARTICLE_SERVICES).filter((slug) => ARTICLE_SERVICES[slug].includes(path))
  return [...new Set([...named, ...(EXTRA_ARTICLES[path] || [])])].slice(0, 3)
}

export const linksForService = (path) => EXTRA_LINKS[path] || []
