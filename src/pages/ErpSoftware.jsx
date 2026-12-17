import {
  Boxes, Briefcase, ChartColumn, CodeXml, Factory, GraduationCap, Headphones, Layers, Lock, Rocket, Search,
  Stethoscope, Store, Truck, Users, Wallet, Workflow,
} from 'lucide-react'
import BusinessSystemPage from '../components/BusinessSystemPage'
import { ERP_FAQ } from '../seo/routes'

export default function ErpSoftware() {
  return (
    <BusinessSystemPage
      ghost="ERP"
      crumb="ERP Software"
      eyebrow="ERP & Business Management Software"
      h1="Custom ERP & Management Software Development"
      lead="Replace spreadsheets and disconnected apps with one ERP built around how your business works - inventory, accounting, HR, payroll, CRM, and reporting, with role-based access for every team."
      pillars={[
        'Modules You Actually Need',
        'No Per-User Licence Fees',
        'Cloud or On-Premise',
        'Data Migration Included',
      ]}
      formTitle={`Scope Your
ERP Project`}
      features={{
        title: 'One System for Your Whole Operation',
        sub: 'Every department works from the same live data, so decisions are faster and errors disappear.',
        items: [
          {
            ic: Boxes,
            h: 'Inventory & Warehouse',
            p: 'Multi-location stock, batches, serial numbers, transfers, and automatic reorder points.',
          },
          {
            ic: Wallet,
            h: 'Accounting & Finance',
            p: 'Invoicing, payables, receivables, expenses, tax, and financial statements.',
          },
          {
            ic: Users,
            h: 'HR & Payroll',
            p: 'Employee records, attendance, leave, payroll runs, and payslips.',
          },
          {
            ic: Workflow,
            h: 'Automated Workflows',
            p: 'Approvals, notifications, and recurring tasks that run without manual follow-up.',
          },
          {
            ic: ChartColumn,
            h: 'Dashboards & Reports',
            p: 'Real-time KPIs for owners and managers, with exports to Excel and PDF.',
          },
          {
            ic: Lock,
            h: 'Security & Audit',
            p: 'Role-based permissions, audit logs, encrypted data, and automatic backups.',
          },
        ],
      }}
      modulesTitle="ERP Modules We Build"
      modules={[
        {
          h: 'Sales & CRM',
          p: 'Leads, quotations, orders, invoices, and customer history in one place.',
        },
        {
          h: 'Purchasing',
          p: 'Requisitions, purchase orders, goods received, and supplier management.',
        },
        {
          h: 'Manufacturing',
          p: 'Bills of materials, production planning, work orders, and costing.',
        },
        {
          h: 'Projects & Tasks',
          p: 'Project budgets, timesheets, milestones, and client billing.',
        },
        {
          h: 'POS & E-commerce',
          p: 'Store and online sales flowing straight into stock and accounts.',
        },
        {
          h: 'Integrations & API',
          p: 'Connect banks, payment gateways, courier services, and existing tools.',
        },
      ]}
      audienceTitle="Management Software for Your Industry"
      audience={[
        {
          ic: Store,
          h: 'Retail & Distribution',
          p: 'Stock, purchasing, multi-branch sales, and dealer management.',
        },
        {
          ic: Factory,
          h: 'Manufacturing',
          p: 'Production planning, raw materials, quality checks, and costing.',
        },
        {
          ic: GraduationCap,
          h: 'Schools & Institutes',
          p: 'Admissions, fees, attendance, exams, and parent portals.',
        },
        {
          ic: Stethoscope,
          h: 'Clinics & Healthcare',
          p: 'Appointments, patient records, billing, and pharmacy stock.',
        },
        {
          ic: Truck,
          h: 'Logistics',
          p: 'Fleet, shipments, warehouse operations, and delivery tracking.',
        },
        {
          ic: Briefcase,
          h: 'Services & Agencies',
          p: 'Projects, timesheets, contracts, and client invoicing.',
        },
      ]}
      steps={[
        {
          ic: Search,
          h: 'Discover',
          p: 'Workshops with each department to map processes and priorities.',
        },
        {
          ic: Layers,
          h: 'Design',
          p: 'Module plan, data model, and screen designs agreed before coding.',
        },
        {
          ic: CodeXml,
          h: 'Build in Phases',
          p: 'Core modules first, so your team starts using the ERP early.',
        },
        {
          ic: Rocket,
          h: 'Migrate & Launch',
          p: 'Data migration, parallel run, training, and go-live support.',
        },
        {
          ic: Headphones,
          h: 'Support',
          p: 'Maintenance, new modules, and improvements as you grow.',
        },
      ]}
      faqTitle="ERP Software FAQs"
      faqs={ERP_FAQ}
      related={[
        {
          h: 'POS Software',
          p: 'Point-of-sale systems that feed sales straight into your ERP.',
          href: '/pos-software-development',
        },
        {
          h: 'Workflow Automation',
          p: 'Automate approvals, reports, and data entry with AI.',
          href: '/workflow-automation',
        },
        {
          h: 'Legacy Modernization',
          p: 'Move off outdated systems without losing data.',
          href: '/legacy-modernization',
        },
      ]}
      cta={{
        h: 'Ready to Run Your Business From One System?',
        p: 'Share how your teams work today and we will propose the right modules with a free, itemised estimate.',
        img: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&q=80&auto=format',
        alt: 'ERP analytics dashboard with business reports and charts',
      }}
    />
  )
}
