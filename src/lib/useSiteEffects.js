import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { prefersReducedMotion } from './motion'


// Elements that fade/slide in when scrolled into view.
const REVEAL_SELECTOR =
  '.sec .head,.icard,.tcard-tech,.pf-case,.statbar,.cta-band,.featured-sec h2,.flogos,.clientele .top,.clogos,.svc,.blog,.scard,.eng,.plat,.pcard,.tst-card,.tcard,.office,.mission-card,.member,.sitemap-col,.ind,.sol-card,.why,.mod,.proc-step,.faq details,.spot-lists > div,.article-body > *'

// Cards that tilt toward the pointer.
const TILT_SELECTOR =
  '.icard,.tcard-tech,.scard,.plat,.eng,.blog,.pcard,.tst-card,.office,.mod,.why,.sol-card,.tilt'

const NUMBER_RE = /^(\D*?)(\d+(?:\.\d+)?)(\D*)$/

/** Count a text node such as "250+" up from 0 to its value. */
function countUp(textNode) {
  const original = textNode.nodeValue
  const m = original.trim().match(NUMBER_RE)
  if (!m) return
  const [, prefix, num, suffix] = m
  const target = parseFloat(num)
  const decimals = (num.split('.')[1] || '').length
  const start = performance.now()
  const step = (now) => {
    if (!textNode.isConnected) return
    const t = Math.min(1, (now - start) / 1500)
    const value = target * (1 - (1 - t) ** 3)
    textNode.nodeValue = t < 1 ? `${prefix}${value.toFixed(decimals)}${suffix}` : original
    if (t < 1) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}

/** Scroll-reveal animations, stat counters and card tilt, re-armed on every route change. */
export default function useSiteEffects() {
  const { pathname } = useLocation()

  useEffect(() => {
    if (prefersReducedMotion() || !('IntersectionObserver' in window)) return
    document.documentElement.classList.add('js-reveal')
    let observer
    const raf = requestAnimationFrame(() => {
      const els = new Set([...document.querySelectorAll(`${REVEAL_SELECTOR},.reveal`)])
      const vh = window.innerHeight
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue
            const el = entry.target
            el.classList.add('in')
            observer.unobserve(el)
            if (el.matches('.statbar,.stat-strip-grid > div')) {
              el.querySelectorAll('b').forEach((b) => {
                const node = b.firstChild
                if (node && node.nodeType === 3 && !b.dataset.counted) {
                  b.dataset.counted = '1'
                  countUp(node)
                }
              })
            }
          }
        },
        { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
      )
      for (const el of els) {
        if (el.classList.contains('in')) continue
        // Already on screen: show immediately, no animation.
        if (el.getBoundingClientRect().top < vh * 0.9) {
          el.classList.add('reveal', 'in')
          continue
        }
        el.classList.add('reveal')
        observer.observe(el)
      }
    })
    return () => {
      cancelAnimationFrame(raf)
      observer?.disconnect()
    }
  }, [pathname])

  useEffect(() => {
    if (prefersReducedMotion()) return
    let current = null
    const reset = (el) => {
      el.style.removeProperty('--rx')
      el.style.removeProperty('--ry')
    }
    const onMove = (e) => {
      if (e.pointerType === 'touch') return
      const card = e.target.closest?.(TILT_SELECTOR)
      if (current && current !== card) {
        reset(current)
        current = null
      }
      if (!card) return
      current = card
      card.classList.add('tilt')
      const r = card.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width - 0.5
      const y = (e.clientY - r.top) / r.height - 0.5
      const strength = card.offsetWidth > 420 ? 5 : 9
      card.style.setProperty('--rx', `${(-y * strength).toFixed(2)}deg`)
      card.style.setProperty('--ry', `${(x * strength).toFixed(2)}deg`)
      card.style.setProperty('--mx', `${((x + 0.5) * 100).toFixed(1)}%`)
      card.style.setProperty('--my', `${((y + 0.5) * 100).toFixed(1)}%`)
    }
    const onLeave = () => {
      if (current) {
        reset(current)
        current = null
      }
    }
    document.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerleave', onLeave)
    return () => {
      document.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
    }
  }, [])
}
