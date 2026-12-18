import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { getSeo } from '../seo/routes'
import { applyHead } from '../lib/head'

/** Keeps <title> and the data-seo tags in <head> in sync with the current route. */
export default function Seo() {
  const { pathname } = useLocation()

  useEffect(() => {
    const seo = getSeo(pathname)
    // Product pages write their own tags once the product has loaded; on first load the
    // prerendered (or shell) tags stay until then.
    if (seo.route.selfManaged && document.head.querySelector('[data-seo]')) return
    applyHead(seo)
  }, [pathname])

  return null
}
