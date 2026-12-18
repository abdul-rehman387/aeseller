// Supabase Edge Function: POST /functions/v1/delete-account
// Permanently deletes the signed-in user's account (Google Play requires in-app account deletion).
// Removes their marketplace images, then the login; database rows cascade (profile, seller profile,
// portfolio, services, requests). Website enquiries they sent stay, unlinked from the account.
import { createClient } from 'npm:@supabase/supabase-js@2'

const ALLOWED_ORIGINS = [
  /^https:\/\/(www\.)?aeseller\.com$/,
  /^https:\/\/[\w-]+\.vercel\.app$/,
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/,
]
const env = (k: string, d = '') => Deno.env.get(k) ?? d

function cors(origin: string | null): Record<string, string> {
  const h: Record<string, string> = {
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'content-type, apikey, authorization, x-client-info',
    Vary: 'Origin',
  }
  if (origin && ALLOWED_ORIGINS.some((re) => re.test(origin))) h['Access-Control-Allow-Origin'] = origin
  return h
}

function serviceKey(): string {
  try {
    const first = Object.values(JSON.parse(env('SUPABASE_SECRET_KEYS', '{}')))[0]
    if (typeof first === 'string' && first) return first
  } catch { /* fall through */ }
  return env('SUPABASE_SECRET_KEY') || env('SUPABASE_SERVICE_ROLE_KEY')
}

Deno.serve(async (req) => {
  const headers = cors(req.headers.get('origin'))
  const json = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { ...headers, 'Content-Type': 'application/json' } })

  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers })
  if (req.method !== 'POST') return json(405, { ok: false, error: 'Method not allowed' })

  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '')
  const admin = createClient(env('SUPABASE_URL'), serviceKey(), { auth: { persistSession: false } })
  const { data, error } = token ? await admin.auth.getUser(token) : { data: null, error: true }
  const user = data?.user
  if (error || !user) return json(401, { ok: false, error: 'Please sign in again.' })

  // Remove uploaded images (folder = user id).
  const bucket = admin.storage.from('marketplace')
  const { data: files } = await bucket.list(user.id, { limit: 1000 })
  if (files?.length) await bucket.remove(files.map((f) => `${user.id}/${f.name}`))

  const { error: delError } = await admin.auth.admin.deleteUser(user.id)
  if (delError) {
    console.error('delete-account failed', delError)
    return json(500, { ok: false, error: 'Could not delete the account. Please email contact@aeseller.com.' })
  }
  return json(200, { ok: true })
})
