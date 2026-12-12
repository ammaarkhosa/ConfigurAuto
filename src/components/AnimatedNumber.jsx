import { useEffect, useRef, useState } from 'react'
import { animate } from 'framer-motion'

export function AnimatedNumber({ value, format = (n) => n.toLocaleString(), className = '' }) {
  const [display, setDisplay] = useState(value)
  const prev = useRef(value)

  useEffect(() => {
    const from = prev.current
    const controls = animate(from, value, {
      duration: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 0.55,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setDisplay(v),
    })
    prev.current = value
    return () => controls.stop()
  }, [value])

  return (
    <span className={`font-tabular ${className}`}>
      {format(display)}
    </span>
  )
}
