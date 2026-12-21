// Per-route SEO metadata (title, description, breadcrumbs, schema.org JSON-LD).
// Plain JS with no React so it can also be used by the build-time prerender.
import { blogPosts } from '../data/blogPosts.js'
import { SOCIAL_LINKS } from '../data/contact.js'
import { CATALOG, STORE_PATH, categoryPath, effectivePrice, productPath } from '../pages/market/catalog.js'

export const SITE_URL = 'https://aeseller.com'
export const SITE_NAME = 'AE Seller'
export const SITE_ALT_NAME = 'Advanced Enterprise Seller'
export const SITE_FULL_NAME = 'AE Seller - Advanced Enterprise Seller'
export const SITE_DESCRIPTION =
  'AE Seller (Advanced Enterprise Seller) is a software development company providing custom software, web apps, POS systems, ERP and management software, e-commerce, mobile apps, AI automation, and IT solutions.'
const SCHEMA_PHONE = '+1-424-441-6410'
// Share picture for WhatsApp, Facebook, LinkedIn and X (1200x630).
export const DEFAULT_IMAGE = `${SITE_URL}/og-cover.png`
const LOGO_URL = `${SITE_URL}/favicon-512.png`
const ORG_ID = `${SITE_URL}/#organization`
const WEBSITE_ID = `${SITE_URL}/#website`
const EMAILS = ['info@aeseller.com', 'contact@aeseller.com']
const SAME_AS = SOCIAL_LINKS.map((s) => s.href)

const KNOWS_ABOUT = [
  'Custom Software Development',
  'Web Application Development',
  'POS Software',
  'ERP Software',
  'Business Management Software',
  'E-commerce Development',
  'Mobile App Development',
  'SaaS Development',
  'AI Agents and Chatbots',
  'Workflow Automation',
  'Cloud Computing',
  'DevOps',
  'IT Solutions',
]

const OFFER_CATALOG = [
  { name: 'Custom Software Development', path: '/enterprise-software' },
  { name: 'Web App Development', path: '/react-nextjs-development' },
  { name: 'POS Software Development', path: '/pos-software-development' },
  { name: 'ERP & Management Software Development', path: '/erp-software-development' },
  { name: 'E-commerce Development', path: '/ecommerce-development' },
  { name: 'Mobile App Development', path: '/mobile-app-development' },
  { name: 'AI Agents & Chatbots', path: '/ai-agents-chatbots' },
  { name: 'Cloud & IT Solutions', path: '/aws-solutions' },
]

export const HOME_FAQ = [
  {
    q: 'What does AE Seller do?',
    a: 'AE Seller (Advanced Enterprise Seller) is a software development company. We build custom software, web applications, POS systems, ERP and business management software, e-commerce stores, mobile apps, and AI automation, and we provide IT solutions such as cloud setup, DevOps, and ongoing support.',
  },
  {
    q: 'Can you build a custom POS system for my business?',
    a: 'Yes. We build point-of-sale software for retail stores, restaurants, pharmacies, and multi-branch businesses, including billing, barcode scanning, inventory, offline mode, receipts, and reports. The POS can connect to your e-commerce store, accounting tool, or ERP so stock and sales stay in sync.',
  },
  {
    q: 'What is included in your ERP and management software?',
    a: 'Our ERP and management systems are built around the modules you actually need, such as inventory, purchasing, sales, accounting, HR and payroll, CRM, and reporting dashboards, with role-based access for every team. We also build focused systems like school, clinic, booking, and payroll management software.',
  },
  {
    q: 'Do you build e-commerce websites?',
    a: 'Yes. We build e-commerce stores on Shopify, WooCommerce, and custom Next.js or headless stacks, with payment gateways, inventory sync, fast product pages, and technical SEO built in from the start.',
  },
  {
    q: 'How much does a software project cost?',
    a: 'Every project is quoted individually after a free discovery call, because cost depends on scope, integrations, and timeline. Tell us about your project through the contact form or WhatsApp and we will send a clear, itemised estimate.',
  },
  {
    q: 'How long does it take to build a web app, POS, or ERP?',
    a: 'A focused web app or POS typically takes 4 to 10 weeks, and a multi-module ERP is usually delivered in phases over 3 to 6 months, with a working version you can use early in the project. We confirm the timeline in writing before work starts.',
  },
  {
    q: 'Do I own the source code?',
    a: 'Yes. You own the source code, designs, and data for everything we build for you, and we hand over full access to repositories and hosting accounts.',
  },
  {
    q: 'Where is AE Seller located and which countries do you serve?',
    a: 'AE Seller has teams in Coquitlam, Canada and Karachi, Pakistan, and works with clients worldwide, including the United States, Canada, the UK, the Middle East, and Pakistan.',
  },
  {
    q: 'How can I contact AE Seller?',
    a: 'Email contact@aeseller.com, message or call us on WhatsApp at +1 (424) 441-6410, or use the contact form on this website. We reply within one business day.',
  },
]

export const POS_FAQ = [
  {
    q: 'Which businesses do you build POS software for?',
    a: 'Retail stores, supermarkets, restaurants and cafes, pharmacies, salons, and multi-branch chains. Each POS is configured around how your counter, kitchen, or warehouse actually works.',
  },
  {
    q: 'Does the POS work without internet?',
    a: 'Yes. We build offline-first POS apps that keep billing while the connection is down and sync sales and stock automatically when it comes back.',
  },
  {
    q: 'Can the POS connect to my online store and accounting software?',
    a: 'Yes. We integrate POS systems with Shopify, WooCommerce, custom e-commerce stores, QuickBooks, Xero, and ERPs so inventory, orders, and revenue stay in one place.',
  },
  {
    q: 'What hardware is supported?',
    a: 'Standard barcode scanners, receipt printers, cash drawers, card terminals, label printers, and weighing scales, on Windows, Android tablets, iPad, or the web.',
  },
  {
    q: 'How is a custom POS priced?',
    a: 'We quote each POS project after a free discovery call based on the modules, number of branches, and integrations you need. There are no per-terminal licence fees for software we build for you.',
  },
]

export const ERP_FAQ = [
  {
    q: 'Why choose a custom ERP instead of off-the-shelf software?',
    a: "A custom ERP follows your processes instead of forcing you into someone else's, has no per-user licence fees, and can integrate with any tool you already use. You only build and pay for the modules you need.",
  },
  {
    q: 'Which ERP modules can you build?',
    a: 'Inventory and warehouse, purchasing, sales and invoicing, accounting, HR and payroll, CRM, manufacturing and production planning, project management, and reporting dashboards, plus industry systems like school, clinic, and booking management.',
  },
  {
    q: 'Can you migrate data from spreadsheets or our current system?',
    a: 'Yes. We migrate data from Excel, Google Sheets, QuickBooks, Tally, Odoo, and legacy databases, validate it, and run the old and new systems side by side until your team is confident.',
  },
  {
    q: 'Is the ERP cloud-based or on-premise?',
    a: 'Either. We deploy on AWS, Azure, Google Cloud, or your own servers, with backups, role-based access, and audit logs.',
  },
  {
    q: 'How is ERP development priced?',
    a: 'ERP projects are scoped and quoted individually after a free discovery call, and are usually delivered in phases so your team starts using core modules early.',
  },
]

/** Generic FAQ used on every service page that has no FAQ of its own. */
export function serviceFaq(service) {
  const s = service.replace(/ Services?$/, '').toLowerCase()
  return [
    {
      q: `How much does ${s} cost?`,
      a: `Every ${s} project is quoted individually after a free consultation, because cost depends on scope, features, integrations, and timeline. Share your requirements through the contact form or WhatsApp at +1 (424) 441-6410 and AE Seller will send a clear, itemised estimate.`,
    },
    {
      q: `How long does a ${s} project take?`,
      a: `Most ${s} projects deliver a first working version within 4 to 10 weeks, and larger platforms are delivered in phases. AE Seller confirms the timeline in writing before work starts and shares a demo every two weeks.`,
    },
    {
      q: `Will I own the code and data for my ${s} project?`,
      a: 'Yes. You own all source code, designs, and data, and AE Seller hands over full access to repositories, hosting, and third-party accounts at launch.',
    },
    {
      q: 'Do you provide support after launch?',
      a: `Yes. AE Seller offers ongoing maintenance for ${s} projects, including monitoring, security updates, bug fixes, and new features, with clear response times.`,
    },
    {
      q: 'How do I get started with AE Seller?',
      a: 'Book a free consultation through the contact form, email contact@aeseller.com, or message +1 (424) 441-6410 on WhatsApp. We reply within one business day with next steps.',
    },
  ]
}

const SERVICES = { name: 'Services', path: '/services' }
const MOBILE = { name: 'Mobile App Development', path: '/mobile-app-development' }

export const PAGE_ROUTES = [
  {
    path: '/',
    title: 'Custom Software, POS & ERP Development | AE Seller',
    description: 'AE Seller (Advanced Enterprise Seller): custom software, web apps, POS systems, ERP and management software, e-commerce, and IT solutions for businesses.',
    faq: HOME_FAQ,
    updated: '2026-11-20',
  },
  { path: '/services', title: 'Software Development Services | AE Seller', description: 'Explore AE Seller software development services: custom and enterprise software, web and mobile apps, SaaS, AI agents, workflow automation, cloud and DevOps.', name: 'Services' },
  { path: '/industries', title: 'Industries We Serve | Custom Software by AE Seller', description: 'AI agents, bots, and automation built for IT service providers, SaaS companies, fintech, and Web3 teams - designed around how technology businesses operate.', name: 'Industries' },
  { path: '/technologies', title: 'Our Technology Stack | AE Seller', description: 'The languages, frameworks, and cloud platforms AE Seller uses to build software - React, Node.js, Python, .NET, Flutter, AWS, Azure, PostgreSQL and more.', name: 'Technologies' },
  { path: '/insights', title: 'Software Development Blog & Insights | AE Seller', description: 'Practical, engineering-led articles on software development, mobile apps, AI, cloud, and DevOps from the AE Seller team.', name: 'Insights' },
  { path: '/marketplace', title: 'Digital Products Marketplace: Templates, Software & AI Tools', description: 'Buy digital products from AE Seller: business templates, n8n and Zapier automations, WordPress and Shopify themes, POS, CRM and ERP software, and AI business tools.', name: 'Marketplace', type: 'CollectionPage' },
  { path: '/seller/developers', title: 'Hire Developers & IT Services | AE Seller Marketplace', description: 'Find verified developers and agencies on the AE Seller Marketplace: browse portfolios, compare services and prices, and contact sellers directly.', name: 'Hire Developers', crumbs: [{ name: 'Marketplace', path: '/marketplace' }] },
  { path: '/portfolio', title: 'Software Development Portfolio | AE Seller', description: 'Browse AE Seller projects: e-commerce stores, CRM and inventory dashboards, institute management systems, tracking apps, and mobile applications.', name: 'Portfolio' },
  { path: '/mobile-app-development', title: 'Mobile App Development Company | AE Seller', description: 'Native iOS, Android, and cross-platform mobile app development - from product strategy and UI/UX to App Store and Google Play launch and ongoing support.', name: 'Mobile App Development', service: 'Mobile App Development' },
  { path: '/ios-app-development', title: 'iOS App Development Services | AE Seller', description: 'Native iOS apps in Swift and SwiftUI - polished, secure, and App Store-ready - for startups launching a first product and businesses extending to Apple devices.', name: 'iOS App Development', crumbs: [MOBILE], service: 'iOS App Development' },
  { path: '/android-app-development', title: 'Android App Development Services | AE Seller', description: 'Native Android apps in Kotlin and Jetpack Compose, tested across real devices and taken all the way to a successful Google Play launch.', name: 'Android App Development', crumbs: [MOBILE], service: 'Android App Development' },
  { path: '/cross-platform-apps', title: 'Cross-Platform App Development | AE Seller', description: 'iOS and Android apps from one shared codebase - lower development time and cost without sacrificing native performance or platform feel.', name: 'Cross-Platform Apps', crumbs: [SERVICES], service: 'Cross-Platform App Development' },
  { path: '/react-native-apps', title: 'React Native App Development | AE Seller', description: 'React Native app development: one JavaScript codebase with real native UI on iOS and Android, built by engineers who ship production apps.', name: 'React Native Apps', crumbs: [SERVICES], service: 'React Native App Development' },
  {
    path: '/pos-software-development',
    title: 'Custom POS Software Development Company | AE Seller',
    description: 'Custom POS software for retail, restaurants, pharmacies, and multi-branch stores - fast billing, real-time inventory, offline mode, and e-commerce sync.',
    name: 'POS Software',
    crumbs: [SERVICES],
    service: 'POS Software Development',
    faq: POS_FAQ,
    updated: '2026-11-20',
  },
  {
    path: '/erp-software-development',
    title: 'Custom ERP Software Development Services | AE Seller',
    description: 'Custom ERP and business management software - inventory, accounting, HR, payroll, CRM, and reporting in one system built around how your business works.',
    name: 'ERP Software',
    crumbs: [SERVICES],
    service: 'ERP Software Development',
    faq: ERP_FAQ,
    updated: '2026-11-20',
  },
  { path: '/enterprise-software', title: 'Enterprise Software Development | AE Seller', description: 'Custom enterprise software development: internal systems, ERPs, and multi-tenant platforms integrated with your existing infrastructure.', name: 'Enterprise Software', crumbs: [SERVICES], service: 'Enterprise Software Development' },
  { path: '/saas-development', title: 'SaaS Product Development Services | AE Seller', description: 'SaaS product development from prototype to billing-ready multi-tenant platform - subscription billing, usage metering, and role-based access built in.', name: 'SaaS Development', crumbs: [SERVICES], service: 'SaaS Development' },
  { path: '/legacy-modernization', title: 'Legacy System Modernization Services | AE Seller', description: 'Modernize legacy systems into maintainable platforms in phases - no risky rip-and-replace and no disruption to the business that depends on them.', name: 'Legacy Modernization', crumbs: [SERVICES], service: 'Legacy System Modernization' },
  { path: '/api-integration', title: 'API Development & Integration Services | AE Seller', description: 'API development and integration services: connect third-party SaaS tools or build the public API for your own platform - reliable, secure, and documented.', name: 'API Integration', crumbs: [SERVICES], service: 'API Development and Integration' },
  { path: '/react-nextjs-development', title: 'React & Next.js Development Services | AE Seller', description: 'Fast, SEO-friendly web applications built with React and Next.js - from marketing sites with strong Core Web Vitals to complex authenticated dashboards.', name: 'React / Next.js', crumbs: [SERVICES], service: 'React and Next.js Web Development' },
  { path: '/nodejs-development', title: 'Node.js Development Services | AE Seller', description: 'Node.js back-end development: REST and GraphQL APIs, event-driven services, and the infrastructure to keep them fast and reliable in production.', name: 'Node.js Back-End', crumbs: [SERVICES], service: 'Node.js Back-End Development' },
  { path: '/ecommerce-development', title: 'E-Commerce Development Services | AE Seller', description: 'E-commerce development from headless storefronts to full platform migrations - built for conversion, page speed, and reliable checkout.', name: 'E-Commerce', crumbs: [SERVICES], service: 'E-Commerce Development' },
  { path: '/cms-solutions', title: 'CMS Development Services | AE Seller', description: 'CMS development and integration that lets marketing teams publish without waiting on engineering - without sacrificing performance or design control.', name: 'CMS Solutions', crumbs: [SERVICES], service: 'CMS Development' },
  { path: '/machine-learning', title: 'Machine Learning Development Services | AE Seller', description: 'Machine learning models designed, trained, and deployed to solve a specific business problem - production systems, not notebook demos.', name: 'Machine Learning', crumbs: [SERVICES], service: 'Machine Learning Development' },
  { path: '/computer-vision', title: 'Computer Vision Development Services | AE Seller', description: 'Computer vision systems that detect, classify, and track objects in real time - from production-line quality control to automated document processing.', name: 'Computer Vision', crumbs: [SERVICES], service: 'Computer Vision Development' },
  { path: '/nlp-solutions', title: 'NLP Development Services | AE Seller', description: 'Natural language processing systems that read, classify, summarize, and respond to text and speech - for document intelligence and intent-aware search.', name: 'NLP Solutions', crumbs: [SERVICES], service: 'Natural Language Processing Development' },
  { path: '/ai-consulting', title: 'AI Consulting Services | AE Seller', description: 'AI consulting that identifies which AI use cases are worth building - and which are not - so your investment lands on measurable business outcomes.', name: 'AI Consulting', crumbs: [SERVICES], service: 'AI Consulting' },
  { path: '/ai-agents-chatbots', title: 'AI Agent & Chatbot Development Company | AE Seller', description: 'Custom AI agents and chatbots trained on your business - answering customers, qualifying leads, and automating back-office tasks around the clock.', name: 'AI Agents & Chatbots', crumbs: [SERVICES], service: 'AI Agent and Chatbot Development' },
  { path: '/workflow-automation', title: 'AI Workflow Automation Services | AE Seller', description: 'Workflow automation that connects your tools and removes busywork - lead routing, order processing, reporting, and data entry with AI decision steps.', name: 'Workflow Automation', crumbs: [SERVICES], service: 'Workflow Automation' },
  { path: '/telegram-discord-bots', title: 'Telegram & Discord Bot Development | AE Seller', description: 'Custom Telegram and Discord bots that moderate, engage, and monetize your community - AI assistants, verification flows, alerts, and gated access.', name: 'Telegram / Discord Bots', crumbs: [SERVICES], service: 'Telegram and Discord Bot Development' },
  { path: '/crypto-trading-bots', title: 'Crypto Trading Bot Development | AE Seller', description: 'Custom crypto trading bots that execute your strategy on centralized and decentralized exchanges, with backtesting, risk controls, and live monitoring.', name: 'Crypto Trading Bots', crumbs: [SERVICES], service: 'Crypto Trading Bot Development' },
  { path: '/mining-node-tools', title: 'Blockchain Node & Mining Tools | AE Seller', description: 'Tooling for blockchain infrastructure: automated node deployment, validator monitoring, and mining fleet dashboards with alerts before issues cause downtime.', name: 'Mining & Node Tools', crumbs: [SERVICES], service: 'Blockchain Node and Mining Tools Development' },
  { path: '/smart-contracts', title: 'Smart Contract Development Services | AE Seller', description: 'Smart contracts designed, reviewed, and deployed with a security-first process - because a production bug in a contract can mean lost funds.', name: 'Smart Contracts', crumbs: [SERVICES], service: 'Smart Contract Development' },
  { path: '/defi-platforms', title: 'DeFi Platform Development | AE Seller', description: 'DeFi platform development - lending protocols, DEXs, and yield products engineered for security, liquidity, and a usable experience.', name: 'DeFi Platforms', crumbs: [SERVICES], service: 'DeFi Platform Development' },
  { path: '/nft-marketplace', title: 'NFT Marketplace Development | AE Seller', description: 'NFT marketplaces and minting platforms - from single-collection drop sites to multi-category marketplaces with royalties, auctions, and cross-chain support.', name: 'NFT Marketplace', crumbs: [SERVICES], service: 'NFT Marketplace Development' },
  { path: '/web3-integration', title: 'Web3 Integration Services | AE Seller', description: 'Add wallet connections, on-chain data, and token-gated features to an existing product without rebuilding your app from scratch.', name: 'Web3 Integration', crumbs: [SERVICES], service: 'Web3 Integration' },
  { path: '/aws-solutions', title: 'AWS Solutions & Development Services | AE Seller', description: 'AWS infrastructure design, migration, and management for production workloads - right-sized from day one so you only pay for what you need.', name: 'AWS Solutions', crumbs: [SERVICES], service: 'AWS Cloud Services' },
  { path: '/azure-devops', title: 'Azure DevOps Services | AE Seller', description: 'Azure DevOps CI/CD pipelines that move code from commit to production safely, with automated testing, staged rollouts, and built-in rollback.', name: 'Azure DevOps', crumbs: [SERVICES], service: 'Azure DevOps Services' },
  { path: '/cloud-migration', title: 'Cloud Migration Services | AE Seller', description: 'Phased cloud migration of on-premise and legacy workloads to modern infrastructure - tested at every step so the business never feels the move.', name: 'Cloud Migration', crumbs: [SERVICES], service: 'Cloud Migration' },
  { path: '/devops-cicd', title: 'DevOps & CI/CD Pipeline Services | AE Seller', description: 'DevOps and CI/CD pipeline services so your team can ship several times a day - automated tests, staged deploys, and rollback on every release.', name: 'DevOps CI/CD', crumbs: [SERVICES], service: 'DevOps and CI/CD' },
  { path: '/unity-3d-games', title: 'Unity Game Development Services | AE Seller', description: 'Unity game development for mobile, PC, and console - from prototype to live, monetized title, tuned to hit frame-rate targets on real hardware.', name: 'Unity 3D Games', crumbs: [SERVICES], service: 'Unity Game Development' },
  { path: '/unreal-engine', title: 'Unreal Engine Development Services | AE Seller', description: 'High-fidelity games and interactive experiences built in Unreal Engine for teams that need console-quality visuals on a realistic budget.', name: 'Unreal Engine', crumbs: [SERVICES], service: 'Unreal Engine Development' },
  { path: '/ar-vr-games', title: 'AR & VR Game Development | AE Seller', description: 'AR and VR games and experiences for Quest, Vision Pro, and mobile AR - designed around comfort and presence rather than ported flat-screen games.', name: 'AR/VR Games', crumbs: [SERVICES], service: 'AR and VR Game Development' },
  { path: '/casual-mobile-games', title: 'Casual Mobile Game Development | AE Seller', description: 'Casual mobile games engineered for retention - fast load times, tight core loops, and monetization that does not ruin the fun.', name: 'Casual Mobile Games', crumbs: [SERVICES], service: 'Casual Mobile Game Development' },
  { path: '/seo-content', title: 'SEO & Content Marketing Services | AE Seller', description: 'SEO and content marketing that compounds - technical SEO, content that answers real search intent, and the link-building to support it.', name: 'SEO / Content', crumbs: [SERVICES], service: 'SEO and Content Marketing' },
  { path: '/ppc-advertising', title: 'PPC Advertising Management | AE Seller', description: 'Paid search and social campaigns managed around cost per qualified lead - and how to bring that number down every month.', name: 'PPC Advertising', crumbs: [SERVICES], service: 'PPC Advertising Management' },
  { path: '/social-media-marketing', title: 'Social Media Marketing Services | AE Seller', description: 'Social media content planned, created, and scheduled to grow a real audience - tied to business goals, not just filling a content calendar.', name: 'Social Media', crumbs: [SERVICES], service: 'Social Media Marketing' },
  { path: '/brand-strategy', title: 'Brand Strategy Services | AE Seller', description: 'Brand strategy: positioning, voice, and visual identity that make your brand recognizable and consistent everywhere customers meet you.', name: 'Brand Strategy', crumbs: [SERVICES], service: 'Brand Strategy' },
  { path: '/about', title: 'About AE Seller | Software & Automation Company', description: 'AE Seller builds software, bots, and automation that help businesses run smoother and grow faster, with a team across Karachi, Pakistan and Coquitlam, Canada.', name: 'About Us', type: 'AboutPage' },
  { path: '/contact', title: 'Contact AE Seller | Start Your Software Project', description: 'Contact AE Seller to discuss a software, web, mobile, or AI automation project. Email info@aeseller.com or send a message - we reply within one business day.', name: 'Contact', type: 'ContactPage' },
  { path: '/privacy', title: 'Privacy Policy | AE Seller', description: 'How AE Seller collects, uses, and protects information submitted through this website, and the choices you have.', name: 'Privacy Policy' },
  { path: '/terms', title: 'Terms of Service | AE Seller', description: 'The terms that apply when you use the AE Seller website or engage AE Seller for software development services.', name: 'Terms of Service' },
  { path: '/sitemap', title: 'Sitemap | AE Seller', description: 'A directory of every page on the AE Seller website - services, company information, insights, and legal pages.', name: 'Sitemap' },
]

const INSIGHTS = { name: 'Insights', path: '/insights' }

export const ARTICLE_ROUTES = blogPosts.map((post) => ({
  path: `/insights/${post.slug}`,
  title: post.h.length <= 48 ? `${post.h} | AE Seller` : post.h,
  description: post.metaDescription || post.p,
  name: post.h,
  crumbs: [INSIGHTS],
  image: `https://images.unsplash.com/photo-${post.img}?w=1200&q=80&auto=format`,
  article: post,
  updated: post.updated,
}))

/** Every indexable route, in sitemap order. */
const MARKETPLACE = { name: 'Marketplace', path: '/marketplace' }

/** One indexable page per store category and subcategory (see src/pages/market/catalog.js). */
export const STORE_ROUTES = CATALOG.flatMap((c) => [
  {
    path: categoryPath(c.slug),
    title: `${c.name} | AE Seller Marketplace`,
    description: c.description,
    name: c.name,
    crumbs: [MARKETPLACE],
    type: 'CollectionPage',
  },
  ...c.subs.map((s) => ({
    path: categoryPath(c.slug, s.slug),
    title: `${s.name} - Buy & Download | AE Seller Marketplace`,
    description: `Buy ${s.name} from AE Seller: ${c.short.toLowerCase()}. Instant access after purchase, with support from the AE Seller team.`,
    name: s.name,
    crumbs: [MARKETPLACE, { name: c.name, path: categoryPath(c.slug) }],
    type: 'CollectionPage',
  })),
])

export const ROUTES = [...PAGE_ROUTES, ...STORE_ROUTES, ...ARTICLE_ROUTES]

/**
 * Products shown on a store page: all of them on /marketplace, or one category or subcategory.
 * Returns null for pages that are not store pages. Used by the build (scripts/prerender.mjs).
 */
export function storePageProducts(path, products) {
  if (path === STORE_PATH) return products
  const [, cat, sub] = path.match(/^\/marketplace\/category\/([^/]+)(?:\/([^/]+))?$/) || []
  return cat ? products.filter((p) => p.category === cat && (!sub || p.subcategory === sub)) : null
}

export const NOT_FOUND_ROUTE = {
  path: '/404',
  title: 'Page Not Found | AE Seller',
  description: 'The page you are looking for does not exist or has been removed.',
  name: 'Page Not Found',
  noindex: true,
}

/** Client portal + admin panel: prerendered as noindex shells, never in the sitemap. */
export const PRIVATE_ROUTES = [
  { path: '/login', title: 'Sign In | AE Seller Client Portal', description: 'Sign in to the AE Seller client portal to see your messages and replies from our team.', name: 'Sign In', noindex: true },
  { path: '/signup', title: 'Create Account | AE Seller Client Portal', description: 'Create an AE Seller client portal account to message our team and track replies.', name: 'Create Account', noindex: true },
  { path: '/account', title: 'My Account | AE Seller Client Portal', description: 'Your AE Seller client portal: messages, replies and profile.', name: 'My Account', noindex: true },
  { path: '/admin', title: 'Admin Panel | AE Seller', description: 'AE Seller admin panel.', name: 'Admin Panel', noindex: true },
  // The marketplace home for signed-in visitors; search engines use /marketplace.
  { path: '/buyer', title: 'Buyer Marketplace | AE Seller', description: 'Browse digital products on the AE Seller Marketplace.', name: 'Buyer Marketplace', noindex: true },
  { path: '/seller', title: 'Seller Marketplace | AE Seller', description: 'Browse and list digital products on the AE Seller Marketplace.', name: 'Seller Marketplace', noindex: true },
  // Shell for /seller/<seller> (vercel.json rewrites every seller URL to it); the page sets its own title.
  { path: '/seller/profile', title: 'Seller Profile | AE Seller Marketplace', description: 'A seller on the AE Seller Marketplace: portfolio, services and contact details.', name: 'Seller Profile', noindex: true, crumbs: [{ name: 'Hire Developers', path: '/seller/developers' }] },
  { path: '/cart', title: 'Your Cart | AE Seller Marketplace', description: 'Products in your AE Seller Marketplace cart.', name: 'Cart', noindex: true },
  { path: '/wishlist', title: 'Your Wishlist | AE Seller Marketplace', description: 'Products you saved on the AE Seller Marketplace.', name: 'Wishlist', noindex: true },
  // Shell for /marketplace/product/<slug> when the product was added after the last build
  // (vercel.json rewrite). The product page writes its own title, canonical and JSON-LD.
  // Shell for /insights/<slug> when the post was written in the admin panel after the last build
  { path: '/insights/post', title: 'Article | AE Seller Blog', description: 'An article from the AE Seller blog.', name: 'Article', selfManaged: true, noindex: true, crumbs: [{ name: 'Insights', path: '/insights' }] },
  { path: '/marketplace/product', title: 'Product | AE Seller Marketplace', description: 'A digital product on the AE Seller Marketplace.', name: 'Product', selfManaged: true, crumbs: [MARKETPLACE] },
]

const BY_PATH = new Map([...ROUTES, ...PRIVATE_ROUTES].map((r) => [r.path, r]))

function normalizePath(p) {
  if (!p) return '/'
  const t = p.replace(/\/+$/, '')
  return t === '' ? '/' : t
}

export function getRoute(pathname) {
  const p = normalizePath(pathname)
  if (BY_PATH.has(p)) return BY_PATH.get(p)
  if (/^\/marketplace\/product\/[a-z0-9-]+$/.test(p)) return BY_PATH.get('/marketplace/product')
  if (/^\/seller\/[a-z0-9-]+$/.test(p)) return BY_PATH.get('/seller/profile')
  if (/^\/insights\/[a-z0-9-]+$/.test(p)) return BY_PATH.get('/insights/post')
  return null
}

export const absUrl = (path) => (path === '/' ? `${SITE_URL}/` : `${SITE_URL}${path}`)

const organization = (withCatalog = false) => ({
  '@type': 'Organization',
  '@id': ORG_ID,
  name: SITE_NAME,
  alternateName: [SITE_ALT_NAME, SITE_FULL_NAME, 'Advanced Enterprise', 'aeseller.com'],
  image: `${SITE_URL}/ae-seller-logo-full.png`,
  description: SITE_DESCRIPTION,
  url: `${SITE_URL}/`,
  logo: { '@type': 'ImageObject', url: LOGO_URL, width: 512, height: 512 },
  email: EMAILS[0],
  telephone: SCHEMA_PHONE,
  contactPoint: [
    {
      '@type': 'ContactPoint',
      contactType: 'sales',
      telephone: SCHEMA_PHONE,
      email: EMAILS[1],
      areaServed: 'Worldwide',
      availableLanguage: ['English', 'Urdu'],
    },
    {
      '@type': 'ContactPoint',
      contactType: 'customer service',
      email: EMAILS[0],
      areaServed: 'Worldwide',
      availableLanguage: ['English', 'Urdu'],
    },
  ],
  address: [
    {
      '@type': 'PostalAddress',
      streetAddress: '1462 Moore Pl',
      addressLocality: 'Coquitlam',
      addressRegion: 'BC',
      postalCode: 'V3E 3B9',
      addressCountry: 'CA',
    },
    {
      '@type': 'PostalAddress',
      streetAddress: 'Shahrah-e-Faisal',
      addressLocality: 'Karachi',
      addressRegion: 'Sindh',
      addressCountry: 'PK',
    },
  ],
  areaServed: 'Worldwide',
  knowsAbout: KNOWS_ABOUT,
  ...(withCatalog
    ? {
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: 'Software Development & IT Services',
          itemListElement: OFFER_CATALOG.map((o) => ({
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: o.name, url: absUrl(o.path) },
          })),
        },
      }
    : {}),
  ...(SAME_AS.length ? { sameAs: SAME_AS } : {}),
})

const ORG_REF = { '@id': ORG_ID }

function breadcrumbs(route) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: [{ name: 'Home', path: '/' }, ...(route.crumbs || []), { name: route.name, path: route.path }].map(
      (c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: absUrl(c.path) }),
    ),
  }
}

function buildJsonLd(route, url) {
  if (route.noindex || route.selfManaged) return null
  const graph = [organization(route.path === '/')]
  if (route.path === '/') {
    graph.push({
      '@type': 'WebSite',
      '@id': WEBSITE_ID,
      url: `${SITE_URL}/`,
      name: SITE_NAME,
      alternateName: [SITE_ALT_NAME, SITE_FULL_NAME],
      description: SITE_DESCRIPTION,
      publisher: ORG_REF,
      inLanguage: 'en',
    })
  } else {
    graph.push(breadcrumbs(route))
  }
  if (route.type) {
    graph.push({
      '@type': route.type,
      url,
      name: route.title,
      description: route.description,
      isPartOf: { '@id': WEBSITE_ID },
    })
  }
  if (route.service) {
    graph.push({
      '@type': 'Service',
      name: route.service,
      serviceType: route.service,
      description: route.description,
      url,
      provider: ORG_REF,
      areaServed: 'Worldwide',
    })
  }
  const faq = route.faq || (route.service ? serviceFaq(route.service) : null)
  if (faq?.length) {
    graph.push({
      '@type': 'FAQPage',
      url,
      mainEntity: faq.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    })
  }
  if (route.article) {
    graph.push({
      '@type': 'BlogPosting',
      headline: route.article.h,
      description: route.description,
      image: route.image,
      url,
      mainEntityOfPage: url,
      author: ORG_REF,
      publisher: ORG_REF,
      inLanguage: 'en',
      ...(route.article.published ? { datePublished: route.article.published } : {}),
      ...(route.article.updated ? { dateModified: route.article.updated } : {}),
    })
  }
  return { '@context': 'https://schema.org', '@graph': graph }
}

/** Resolve everything the <head> needs for a pathname (falls back to the 404 entry). */
export function getSeo(pathname) {
  return seoFor(getRoute(pathname) || NOT_FOUND_ROUTE)
}

/** Head tags for a blog post written in the admin panel (row from blog_posts). */
export function blogSeo(row) {
  const title = row.title.length <= 48 ? `${row.title} | AE Seller` : row.title
  return seoFor({
    path: `/insights/${row.slug}`,
    title: clip(title, 70),
    description: clip(row.meta_description || row.excerpt, 160),
    name: row.title,
    crumbs: [INSIGHTS],
    image: row.cover_url || DEFAULT_IMAGE,
    article: { h: row.title, published: row.published_at?.slice(0, 10), updated: row.updated_at?.slice(0, 10) },
  })
}

function seoFor(route) {
  const url = absUrl(route.path)
  return {
    route,
    title: route.title,
    description: route.description,
    canonical: route.noindex || route.selfManaged ? null : url,
    robots: route.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large',
    image: route.image || DEFAULT_IMAGE,
    ogType: route.article ? 'article' : 'website',
    url,
    jsonLd: buildJsonLd(route, url),
  }
}

/** The tags written into <head> (each gets a data-seo attribute). */
export function buildHeadTags(seo) {
  const tags = [
    { tag: 'meta', attrs: { name: 'description', content: seo.description } },
    { tag: 'meta', attrs: { name: 'robots', content: seo.robots } },
  ]
  if (seo.canonical) tags.push({ tag: 'link', attrs: { rel: 'canonical', href: seo.canonical } })
  if (seo.route.preloadImage) {
    tags.push({
      tag: 'link',
      attrs: { rel: 'preload', as: 'image', href: seo.route.preloadImage, fetchpriority: 'high' },
    })
  }
  tags.push(
    { tag: 'meta', attrs: { property: 'og:site_name', content: SITE_NAME } },
    { tag: 'meta', attrs: { property: 'og:locale', content: 'en_US' } },
    { tag: 'meta', attrs: { property: 'og:type', content: seo.ogType } },
    { tag: 'meta', attrs: { property: 'og:title', content: seo.title } },
    { tag: 'meta', attrs: { property: 'og:description', content: seo.description } },
    { tag: 'meta', attrs: { property: 'og:url', content: seo.url } },
    { tag: 'meta', attrs: { property: 'og:image', content: seo.image } },
    ...(seo.image === DEFAULT_IMAGE
      ? [
          { tag: 'meta', attrs: { property: 'og:image:width', content: '1200' } },
          { tag: 'meta', attrs: { property: 'og:image:height', content: '630' } },
        ]
      : []),
    { tag: 'meta', attrs: { property: 'og:image:alt', content: seo.title } },
    { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } },
    { tag: 'meta', attrs: { name: 'twitter:title', content: seo.title } },
    { tag: 'meta', attrs: { name: 'twitter:description', content: seo.description } },
    { tag: 'meta', attrs: { name: 'twitter:image', content: seo.image } },
  )
  if (seo.jsonLd) {
    tags.push({ tag: 'script', attrs: { type: 'application/ld+json' }, text: JSON.stringify(seo.jsonLd) })
  }
  return tags
}

const clip = (t, n) => {
  const v = String(t || '').replace(/\s+/g, ' ').trim()
  return v.length > n ? `${v.slice(0, n - 1).replace(/[\s,.;:-]+\S*$/, '')}…` : v
}

/**
 * <head> data for one product page (same shape as getSeo). Used by the product page in the
 * browser and by the prerender for products that exist at build time. `p` is a products row.
 */
export function productSeo(p) {
  const path = productPath(p.slug)
  const url = absUrl(path)
  const cat = CATALOG.find((c) => c.slug === p.category)
  const sub = cat?.subs.find((x) => x.slug === p.subcategory)
  const crumbs = [MARKETPLACE, ...(cat ? [{ name: cat.name, path: categoryPath(cat.slug) }] : []), ...(sub ? [{ name: sub.name, path: categoryPath(cat.slug, sub.slug) }] : [])]
  const route = { path, name: p.title, crumbs, title: clip(`${p.title} | AE Seller Marketplace`, 70) }
  const description = clip(p.short_description || p.description || `${p.title} by ${p.seller_name || SITE_NAME}.`, 160)
  const image = p.thumbnail_url || DEFAULT_IMAGE
  const price = effectivePrice(p)
  const product = {
    '@type': 'Product',
    '@id': `${url}#product`,
    name: p.title,
    description: clip(p.description || p.short_description || p.title, 5000),
    image: [image, ...(p.gallery || [])].slice(0, 6),
    sku: p.id,
    url,
    category: [cat?.name, sub?.name].filter(Boolean).join(' > ') || undefined,
    brand: { '@type': 'Brand', name: p.seller_name || SITE_NAME },
    offers: {
      '@type': 'Offer',
      url,
      price: price.toFixed(2),
      priceCurrency: p.currency || 'USD',
      availability: 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: ORG_REF,
    },
    ...(p.rating_count > 0
      ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: Number(p.rating_avg).toFixed(1), reviewCount: p.rating_count, bestRating: 5, worstRating: 1 } }
      : {}),
  }
  return {
    route,
    title: route.title,
    description,
    canonical: url,
    robots: 'index, follow, max-image-preview:large',
    image,
    ogType: 'product',
    url,
    jsonLd: { '@context': 'https://schema.org', '@graph': [organization(), breadcrumbs(route), product] },
  }
}
