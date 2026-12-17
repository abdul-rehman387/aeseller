// Supabase Edge Function: POST /functions/v1/lead
//
// Receives the website lead forms (src/lib/useLeadForm.js), saves each lead to public.leads,
// then emails it to LEAD_TO (default contact@aeseller.com).
//   request:  JSON { name, email, phone?, service?, message?, form, page, website, elapsedMs }
//   response: { ok: true } or { ok: false, error: "message shown to the visitor" }
//
// Secrets (supabase secrets set ...): SMTP_HOST, SMTP_USER, SMTP_PASS, optional SMTP_PORT (465),
// LEAD_TO, SMTP_FROM. SUPABASE_URL and the secret/service key are injected by Supabase.
// Without SMTP secrets, leads are still saved (email_status = 'skipped').
// If the visitor is signed in (Authorization: Bearer <access token>), the lead is linked to their
// login so it appears in their client portal.
import { createClient } from 'npm:@supabase/supabase-js@2'
import nodemailer from 'npm:nodemailer@6'

const GENERIC_ERROR =
  "We couldn't send your message right now. Please try again, or email contact@aeseller.com directly."
const MIN_FILL_MS = 2500 // faster than a person can fill the form: treat as a bot
const FORMS = new Set(['quote', 'consult', 'home', 'contact', 'portal'])
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const ALLOWED_ORIGINS = [
  /^https:\/\/(www\.)?aeseller\.com$/,
  /^https:\/\/ae-seler(--[\w-]+)?\.web\.app$/, // live + Firebase preview channels
  /^https:\/\/ae-seler\.firebaseapp\.com$/,
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/,
]

const env = (k: string, d = '') => Deno.env.get(k) ?? d
const clean = (v: unknown, max: number) => String(v ?? '').replace(/\r/g, '').trim().slice(0, max)
const oneLine = (v: unknown, max: number) => clean(v, max).replace(/\n+/g, ' ')

function corsHeaders(origin: string | null): Record<string, string> {
  const h: Record<string, string> = {
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'content-type, apikey, authorization, x-client-info',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  }
  if (origin && ALLOWED_ORIGINS.some((re) => re.test(origin))) h['Access-Control-Allow-Origin'] = origin
  return h
}

function serviceKey(): string {
  // New API keys (sb_secret_...) are injected as SUPABASE_SECRET_KEYS (JSON); legacy as SERVICE_ROLE.
  try {
    const keys = JSON.parse(env('SUPABASE_SECRET_KEYS', '{}'))
    const first = Object.values(keys)[0]
    if (typeof first === 'string' && first) return first
  } catch { /* fall through */ }
  return env('SUPABASE_SECRET_KEY') || env('SUPABASE_SERVICE_ROLE_KEY')
}

Deno.serve(async (req) => {
  const cors = corsHeaders(req.headers.get('origin'))
  const json = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
  if (req.method !== 'POST') return json(405, { ok: false, error: 'Method not allowed' })

  let body: Record<string, unknown> = {}
  try {
    const parsed = await req.json()
    if (parsed && typeof parsed === 'object') body = parsed
  } catch {
    return json(400, { ok: false, error: GENERIC_ERROR })
  }

  // Spam checks: answer "ok" so bots learn nothing, but store/send nothing.
  const honeypot = clean(body.website, 200)
  const elapsed = Number(body.elapsedMs)
  if (honeypot || (Number.isFinite(elapsed) && elapsed < MIN_FILL_MS)) {
    console.log('lead dropped as spam', { honeypot: Boolean(honeypot), elapsed })
    return json(200, { ok: true })
  }

  const lead = {
    name: oneLine(body.name, 120),
    email: oneLine(body.email, 200),
    phone: oneLine(body.phone, 60) || null,
    service: oneLine(body.service, 120) || null,
    message: clean(body.message, 5000) || null,
    form: FORMS.has(String(body.form)) ? String(body.form) : 'unknown',
    page: oneLine(body.page, 300) || null,
    user_agent: oneLine(req.headers.get('user-agent'), 300) || null,
  }
  if (!lead.name) return json(400, { ok: false, error: 'Please enter your name.' })
  if (!EMAIL_RE.test(lead.email)) return json(400, { ok: false, error: 'Please enter a valid email address.' })

  const db = createClient(env('SUPABASE_URL'), serviceKey(), { auth: { persistSession: false } })

  // Signed-in client? Link the lead to their account.
  let userId: string | null = null
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '')
  if (token.split('.').length === 3) {
    const { data } = await db.auth.getUser(token)
    userId = data?.user?.id ?? null
  }

  // 1. Save to the database first, so a lead is never lost if email fails.
  const { data: row, error: dbError } = await db
    .from('leads')
    .insert({ ...lead, user_id: userId })
    .select('id')
    .single()
  if (dbError) console.error('lead insert failed', dbError)

  // 2. Email it.
  let emailStatus = 'skipped'
  let emailError: string | null = null
  const host = env('SMTP_HOST')
  const user = env('SMTP_USER')
  const pass = env('SMTP_PASS')
  if (host && user && pass) {
    const port = Number(env('SMTP_PORT', '465'))
    const text = [
      `New ${lead.form} lead from aeseller.com`,
      '',
      `Name:    ${lead.name}`,
      `Email:   ${lead.email}`,
      `Phone:   ${lead.phone || '-'}`,
      `Service: ${lead.service || '-'}`,
      `Page:    ${lead.page || '-'}`,
      userId ? 'Account: registered client (reply in the admin panel)' : '',
      row ? `Lead #:  ${row.id}` : '',
      '',
      lead.message || '(no message)',
    ].join('\n')
    try {
      const transport = nodemailer.createTransport({ host, port, secure: port === 465, auth: { user, pass } })
      await transport.sendMail({
        from: `"AE Seller Website" <${env('SMTP_FROM', user)}>`,
        to: env('LEAD_TO', 'contact@aeseller.com'),
        replyTo: `"${lead.name.replace(/"/g, '')}" <${lead.email}>`,
        subject: `New lead: ${lead.name}${lead.service ? ` - ${lead.service}` : ''}`,
        text,
      })
      emailStatus = 'sent'
    } catch (err) {
      emailStatus = 'failed'
      emailError = String(err instanceof Error ? err.message : err).slice(0, 500)
      console.error('lead email failed', err)
    }
  }

  if (row) {
    await db.from('leads').update({ email_status: emailStatus, email_error: emailError }).eq('id', row.id)
  }

  // Success if the lead reached us by at least one route.
  if (row || emailStatus === 'sent') return json(200, { ok: true })
  return json(502, { ok: false, error: GENERIC_ERROR })
})
