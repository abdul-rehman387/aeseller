// Supabase project for the lead forms, client portal and admin panel.
// The publishable key is public by design: Row Level Security in supabase/migrations decides
// what each visitor can read or change. Never put the secret key in front-end code.
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://bmsmomoaagrzmozayoqt.supabase.co'
export const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_N3vwiRdfW72A0ZsXqnMitg_Ia1NT5m_'

const PROJECT_REF = new URL(SUPABASE_URL).hostname.split('.')[0]
export const AUTH_STORAGE_KEY = `sb-${PROJECT_REF}-auth-token`

let clientPromise = null

/** Loads supabase-js on first use, so marketing pages don't download it. */
export function getSupabase() {
  clientPromise ||= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: AUTH_STORAGE_KEY },
    }),
  )
  return clientPromise
}

/** True if this browser has a saved login (cheap check, no network). */
export function hasStoredSession() {
  try {
    return Boolean(window.localStorage.getItem(AUTH_STORAGE_KEY))
  } catch {
    return false
  }
}

/** Access token of the signed-in user, or null. */
export async function getAccessToken() {
  if (!hasStoredSession()) return null
  const supabase = await getSupabase()
  const { data } = await supabase.auth.getSession()
  return data.session?.access_token ?? null
}
