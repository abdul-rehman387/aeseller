import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { AUTH_STORAGE_KEY, getSupabase } from './supabase'

const CHANGED = 'ae-auth-changed'

const subscribe = (cb) => {
  window.addEventListener('storage', cb)
  window.addEventListener(CHANGED, cb)
  return () => {
    window.removeEventListener('storage', cb)
    window.removeEventListener(CHANGED, cb)
  }
}
const readSession = () => {
  try {
    return window.localStorage.getItem(AUTH_STORAGE_KEY)
  } catch {
    return null
  }
}

/**
 * The signed-in visitor for the website header, or null. Reads the saved login straight from the
 * browser, so visitors without one never download supabase-js; role and photo follow for the rest.
 */
export default function useHeaderUser() {
  const raw = useSyncExternalStore(subscribe, readSession, () => null)
  const user = useMemo(() => {
    try {
      return JSON.parse(raw)?.user ?? null
    } catch {
      return null
    }
  }, [raw])
  const id = user?.id
  const [details, setDetails] = useState(null)

  useEffect(() => {
    if (!id) return
    let active = true
    ;(async () => {
      const supabase = await getSupabase()
      // Refreshes an old login, or removes it from the browser if it is no longer valid.
      const { data } = await supabase.auth.getSession()
      if (!data.session) return window.dispatchEvent(new Event(CHANGED))
      const [p, s] = await Promise.all([
        supabase.from('profiles').select('full_name, username, role').eq('id', id).maybeSingle(),
        supabase.from('seller_profiles').select('slug, avatar_url').eq('id', id).maybeSingle(),
      ])
      if (active) setDetails({ id, ...p.data, seller: s.data ?? null })
    })().catch(() => {}) // offline: the name from the saved login is still shown
    return () => {
      active = false
    }
  }, [id])

  if (!user) return null
  const d = details?.id === id ? details : null
  return {
    email: user.email,
    name: d?.full_name || d?.username || user.user_metadata?.full_name || user.email,
    isAdmin: d?.role === 'admin',
    seller: d?.seller ?? null,
  }
}

export async function signOutHere() {
  const supabase = await getSupabase()
  await supabase.auth.signOut({ scope: 'local' })
  window.dispatchEvent(new Event(CHANGED))
}
