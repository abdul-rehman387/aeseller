import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { hasStoredSession } from '../../lib/supabase'
import useHeaderUser from '../../lib/useHeaderUser'
import { STORE_PATH } from './catalog'

export const SIGNUP_TO_LIST = `/signup?type=seller&next=${encodeURIComponent('/account?tab=listings&new=1')}`

/** Marketplace home: /buyer or /seller when signed in, /marketplace for visitors and search engines. */
export const storePathFor = (user) => (user?.ready ? (user.seller ? '/seller' : '/buyer') : STORE_PATH)

/** On the marketplace home, moves to the address that fits the visitor. */
export default function useStoreHome() {
  const user = useHeaderUser()
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const home = storePathFor(user)
  const isHome = [STORE_PATH, '/buyer', '/seller'].includes(pathname)
  const ready = Boolean(user?.ready)

  useEffect(() => {
    if (!isHome || pathname === home) return
    // Signed in, but the account type has not loaded yet.
    if (!ready && hasStoredSession()) return
    navigate(home + search, { replace: true, state: { keepScroll: true } })
  }, [isHome, pathname, home, search, ready, navigate])

  return { user, home }
}
