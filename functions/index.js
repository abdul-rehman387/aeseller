// Lead-capture endpoint behind POST /api/lead (see the rewrite in firebase.json).
//
// The original function's source was not recoverable, so this is a fresh implementation of
// the contract the site's forms use (src/lib/useLeadForm.js):
//   request:  JSON { name, email, phone?, service?, message?, form, page, website, elapsedMs }
//   response: { ok: true } or { ok: false, error: "message shown to the visitor" }
//
// Leads are emailed over SMTP. Before deploying, set the secrets once:
//   firebase functions:secrets:set SMTP_HOST
//   firebase functions:secrets:set SMTP_USER
//   firebase functions:secrets:set SMTP_PASS
// Optional plain params (functions/.env): SMTP_PORT (default 465), LEAD_TO (default contact@aeseller.com)
import { onRequest } from 'firebase-functions/v2/https'
import { defineSecret, defineString } from 'firebase-functions/params'
import { logger } from 'firebase-functions'
import nodemailer from 'nodemailer'

const SMTP_HOST = defineSecret('SMTP_HOST')
const SMTP_USER = defineSecret('SMTP_USER')
const SMTP_PASS = defineSecret('SMTP_PASS')
const SMTP_PORT = defineString('SMTP_PORT', { default: '465' })
const LEAD_TO = defineString('LEAD_TO', { default: 'contact@aeseller.com' })

const GENERIC_ERROR =
  "We couldn't send your message right now. Please try again, or email contact@aeseller.com directly."
const MIN_FILL_MS = 2500 // faster than a person can fill the form: treat as a bot
const FORMS = new Set(['quote', 'consult', 'home', 'contact'])
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const clean = (v, max) => String(v ?? '').replace(/\r/g, '').trim().slice(0, max)
const oneLine = (v, max) => clean(v, max).replace(/\n+/g, ' ')

export const lead = onRequest(
  { region: 'us-central1', secrets: [SMTP_HOST, SMTP_USER, SMTP_PASS], maxInstances: 5 },
  async (req, res) => {
    if (req.method !== 'POST') {
      res.set('Allow', 'POST').status(405).json({ ok: false, error: 'Method not allowed' })
      return
    }

    const body = typeof req.body === 'object' && req.body ? req.body : {}

    // Spam checks: answer "ok" so bots learn nothing, but send nothing.
    const honeypot = clean(body.website, 200)
    const elapsed = Number(body.elapsedMs)
    if (honeypot || (Number.isFinite(elapsed) && elapsed < MIN_FILL_MS)) {
      logger.info('lead dropped as spam', { honeypot: Boolean(honeypot), elapsed })
      res.json({ ok: true })
      return
    }

    const entry = {
      name: oneLine(body.name, 120),
      email: oneLine(body.email, 200),
      phone: oneLine(body.phone, 60),
      service: oneLine(body.service, 120),
      message: clean(body.message, 5000),
      form: FORMS.has(body.form) ? body.form : 'unknown',
      page: oneLine(body.page, 300),
    }

    if (!entry.name) {
      res.status(400).json({ ok: false, error: 'Please enter your name.' })
      return
    }
    if (!EMAIL_RE.test(entry.email)) {
      res.status(400).json({ ok: false, error: 'Please enter a valid email address.' })
      return
    }

    const text = [
      `New ${entry.form} lead from aeseller.com`,
      '',
      `Name:    ${entry.name}`,
      `Email:   ${entry.email}`,
      `Phone:   ${entry.phone || '-'}`,
      `Service: ${entry.service || '-'}`,
      `Page:    ${entry.page || '-'}`,
      '',
      entry.message || '(no message)',
    ].join('\n')

    try {
      const transport = nodemailer.createTransport({
        host: SMTP_HOST.value(),
        port: Number(SMTP_PORT.value()),
        secure: Number(SMTP_PORT.value()) === 465,
        auth: { user: SMTP_USER.value(), pass: SMTP_PASS.value() },
      })
      await transport.sendMail({
        from: `"AE Seller Website" <${SMTP_USER.value()}>`,
        to: LEAD_TO.value(),
        replyTo: `"${entry.name.replace(/"/g, '')}" <${entry.email}>`,
        subject: `New lead: ${entry.name}${entry.service ? ` - ${entry.service}` : ''}`,
        text,
      })
      res.json({ ok: true })
    } catch (err) {
      logger.error('lead email failed', err)
      res.status(502).json({ ok: false, error: GENERIC_ERROR })
    }
  },
)
