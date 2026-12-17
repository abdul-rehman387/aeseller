import {
  Barcode, Boxes, Building2, ChartColumn, CodeXml, Coffee, CreditCard, Headphones, Layers, Pill, Rocket,
  Search, ShoppingBag, Store, Users, WifiOff,
} from 'lucide-react'
import BusinessSystemPage from '../components/BusinessSystemPage'
import { POS_FAQ } from '../seo/routes'

export default function PosSoftware() {
  return (
    <BusinessSystemPage
      ghost="POS"
      crumb="POS Software"
      eyebrow="Point of Sale Systems"
      h1="Custom POS Software Development"
      lead="Fast, reliable point-of-sale software for retail stores, restaurants, pharmacies, and multi-branch businesses - with billing, inventory, offline mode, and real-time reports in one system you own."
      pillars={[
        'Retail & Restaurant POS',
        'Offline-First Billing',
        'Multi-Branch Inventory',
        'E-commerce & ERP Sync',
      ]}
      formTitle={`Plan Your
POS System`}
      features={{
        title: 'Everything Your Counter Needs',
        sub: 'A POS designed around your products, staff, and customers - not a one-size-fits-all template.',
        items: [
          {
            ic: Barcode,
            h: 'Fast Billing & Scanning',
            p: 'Barcode and QR scanning, quick keys, split bills, discounts, returns, and printed or digital receipts.',
          },
          {
            ic: Boxes,
            h: 'Real-Time Inventory',
            p: 'Every sale updates stock instantly, with low-stock alerts, transfers, and purchase orders across branches.',
          },
          {
            ic: WifiOff,
            h: 'Works Offline',
            p: 'Keep selling when the internet drops - sales sync automatically as soon as the connection is back.',
          },
          {
            ic: CreditCard,
            h: 'Payments & Hardware',
            p: 'Card terminals, cash drawers, receipt and label printers, weighing scales, and customer displays.',
          },
          {
            ic: Users,
            h: 'Customers & Loyalty',
            p: 'Customer profiles, loyalty points, gift cards, credit sales, and SMS or WhatsApp receipts.',
          },
          {
            ic: ChartColumn,
            h: 'Reports & Analytics',
            p: 'Daily sales, profit, top products, staff performance, and tax reports on any device.',
          },
        ],
      }}
      modulesTitle="POS Modules We Build"
      modules={[
        {
          h: 'Sales & Checkout',
          p: 'Cart, held orders, split payments, refunds, and end-of-day cash reconciliation.',
        },
        {
          h: 'Inventory & Stock',
          p: 'Variants, batches and expiry, stock counts, adjustments, and branch transfers.',
        },
        {
          h: 'Purchasing & Suppliers',
          p: 'Purchase orders, goods received, supplier balances, and reorder suggestions.',
        },
        {
          h: 'Restaurant & Kitchen',
          p: 'Table maps, modifiers, kitchen display, order tickets, and delivery or takeaway.',
        },
        {
          h: 'Staff & Permissions',
          p: 'Role-based access, shifts, PIN login, and an audit trail of every action.',
        },
        {
          h: 'Integrations',
          p: 'Shopify, WooCommerce, QuickBooks, Xero, payment gateways, and your ERP.',
        },
      ]}
      audienceTitle="POS Systems for Every Kind of Store"
      audience={[
        {
          ic: Store,
          h: 'Retail & Supermarkets',
          p: 'High-volume checkout, barcode scanning, and stock control for thousands of SKUs.',
        },
        {
          ic: Coffee,
          h: 'Restaurants & Cafes',
          p: 'Table service, kitchen display, modifiers, and online order integration.',
        },
        {
          ic: Pill,
          h: 'Pharmacies',
          p: 'Batch and expiry tracking, prescriptions, and supplier management.',
        },
        {
          ic: ShoppingBag,
          h: 'Fashion & Boutiques',
          p: 'Size and colour variants, exchanges, and loyalty programmes.',
        },
        {
          ic: Building2,
          h: 'Multi-Branch Chains',
          p: 'Central dashboard, branch-level stock, transfers, and consolidated reports.',
        },
        {
          ic: Layers,
          h: 'Omnichannel Brands',
          p: 'One inventory shared between your physical stores and online shop.',
        },
      ]}
      steps={[
        {
          ic: Search,
          h: 'Discover',
          p: 'We study your counter, products, and reports to define the exact POS scope.',
        },
        {
          ic: Layers,
          h: 'Design',
          p: 'Fast, touch-friendly screens your cashiers can learn in minutes.',
        },
        {
          ic: CodeXml,
          h: 'Build',
          p: 'Agile sprints with demos every two weeks and hardware testing.',
        },
        {
          ic: Rocket,
          h: 'Launch',
          p: 'Data import, staff training, and a smooth go-live in each branch.',
        },
        {
          ic: Headphones,
          h: 'Support',
          p: 'Updates, monitoring, and new features as your business grows.',
        },
      ]}
      faqTitle="POS Software FAQs"
      faqs={POS_FAQ}
      related={[
        {
          h: 'ERP & Management Software',
          p: 'Connect POS sales to accounting, purchasing, HR, and reporting.',
          href: '/erp-software-development',
        },
        {
          h: 'E-commerce Development',
          p: 'Sell online with stock shared with your stores.',
          href: '/ecommerce-development',
        },
        {
          h: 'Mobile App Development',
          p: 'Customer loyalty apps and staff mobile tools.',
          href: '/mobile-app-development',
        },
      ]}
      cta={{
        h: 'Ready for a POS That Fits Your Business?',
        p: 'Tell us about your store and we will send a clear plan and a free, itemised estimate.',
        img: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=800&q=80&auto=format',
        alt: 'Point of sale terminal processing a card payment in a store',
      }}
    />
  )
}
