import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { getSeo } from '../seo/routes'
import { applyHead } from '../lib/head'

/** Keeps <title> and the data-seo tags in <head> in sync with the current route. */
export default function Seo() {
  const { pathname } = useLocation()
  const first = useRef(true)

  useEffect(() => {
    // The page that was loaded already has the right tags from the build (empty store categories are
    // noindex there, which the browser cannot know yet).
    const loaded = first.current && document.head.querySelector('[data-seo]')
    first.current = false
    if (loaded) return
    const seo = getSeo(pathname)
    // Product pages write their own tags once the product has loaded; on first load the
    // prerendered (or shell) tags stay until then.
    if (seo.route.selfManaged && document.head.querySelector('[data-seo]')) return
    applyHead(seo)
  }, [pathname])

  return null
}
