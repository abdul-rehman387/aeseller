import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { buildHeadTags, getSeo } from '../seo/routes'

/** Keeps <title> and the data-seo tags in <head> in sync with the current route. */
export default function Seo() {
  const { pathname } = useLocation()

  useEffect(() => {
    const seo = getSeo(pathname)
    document.title = seo.title
    document.head.querySelectorAll('[data-seo]').forEach((el) => el.remove())
    for (const t of buildHeadTags(seo)) {
      const el = document.createElement(t.tag)
      for (const [k, v] of Object.entries(t.attrs)) el.setAttribute(k, v)
      if (t.text) el.textContent = t.text
      el.setAttribute('data-seo', '')
      document.head.appendChild(el)
    }
  }, [pathname])

  return null
}
