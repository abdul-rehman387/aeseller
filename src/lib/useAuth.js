import { useCallback, useEffect, useState } from 'react'
import { getSupabase } from './supabase'

/**
 * Current login + profile row. `loading` is true on the server and until the browser has
 * checked for a saved session, so prerendered HTML and the first client render match.
 */
export default function useAuth() {
  const [state, setState] = useState({ loading: true, user: null, profile: null, supabase: null })

  const load = useCallback(async () => {
    const supabase = await getSupabase()
    const { data } = await supabase.auth.getSession()
    const user = data.session?.user ?? null
    let profile = null
    if (user) {
      const res = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle()
      profile = res.data ?? null
    }
    setState({ loading: false, user, profile, supabase })
  }, [])

  useEffect(() => {
    let sub
    let active = true
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load() only sets state after awaiting the network
    load()
    getSupabase().then((supabase) => {
      if (!active) return
      sub = supabase.auth.onAuthStateChange((event) => {
        if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') load()
      }).data.subscription
    })
    return () => {
      active = false
      sub?.unsubscribe()
    }
  }, [load])

  const signOut = useCallback(async () => {
    const supabase = await getSupabase()
    await supabase.auth.signOut()
  }, [])

  return { ...state, isAdmin: state.profile?.role === 'admin', reload: load, signOut }
}

/** Turns Supabase/PostgREST errors into something a visitor can act on. */
export function friendlyError(err) {
  const msg = String(err?.message || err || '')
  if (/invalid login credentials/i.test(msg)) return 'Wrong email/username or password.'
  if (/email not confirmed/i.test(msg)) return 'Please confirm your email first - check your inbox for the link.'
  if (/already registered|already exists/i.test(msg)) return 'An account with this email already exists. Try signing in.'
  if (/password should be at least/i.test(msg)) return 'Password must be at least 6 characters.'
  if (/rate limit|too many/i.test(msg)) return 'Too many attempts. Please wait a minute and try again.'
  if (/failed to fetch|network/i.test(msg)) return 'Network problem - check your connection and try again.'
  return msg || 'Something went wrong. Please try again.'
}
