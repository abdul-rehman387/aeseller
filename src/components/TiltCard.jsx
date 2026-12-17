import { useRef } from 'react'
import { prefersReducedMotion } from '../lib/motion'

/** A card that tilts toward the pointer (CSS uses --rx/--ry/--mx/--my). */
export default function TiltCard({ as: Tag = 'div', className = '', children, max = 10, ...rest }) {
  const ref = useRef(null)

  const onPointerMove = (e) => {
    if (e.pointerType === 'touch' || prefersReducedMotion()) return
    const el = ref.current
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    el.style.setProperty('--rx', `${(-y * max).toFixed(2)}deg`)
    el.style.setProperty('--ry', `${(x * max).toFixed(2)}deg`)
    el.style.setProperty('--mx', `${((x + 0.5) * 100).toFixed(1)}%`)
    el.style.setProperty('--my', `${((y + 0.5) * 100).toFixed(1)}%`)
  }

  const onPointerLeave = () => {
    const el = ref.current
    el.style.setProperty('--rx', '0deg')
    el.style.setProperty('--ry', '0deg')
  }

  return (
    <Tag ref={ref} className={`tilt ${className}`} onPointerMove={onPointerMove} onPointerLeave={onPointerLeave} {...rest}>
      {children}
    </Tag>
  )
}
