import { useEffect, useRef } from 'react'

// Gentle snow over a painting. Holds still for anyone who asks for less motion.
export default function Snowfall({ flakes = 80 }) {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current, k = c.getContext('2d')
    const all = Array.from({ length: flakes }, () => ({ x: Math.random(), y: Math.random(), r: 0.8 + Math.random() * 2, s: Math.random() * 6 }))
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    let frame, last
    const draw = t => {
      const dt = Math.min(60, t - (last ?? t))
      last = t
      k.clearRect(0, 0, c.width, c.height)
      k.fillStyle = 'rgba(255,250,240,.75)'
      for (const f of all) {
        f.y = (f.y + f.r * dt * 0.000018) % 1
        k.beginPath()
        k.arc(f.x * c.width + Math.sin(t / 1600 + f.s) * 12, f.y * c.height, f.r, 0, 7)
        k.fill()
      }
      if (!still) frame = requestAnimationFrame(draw)
    }
    const fit = () => { c.width = c.clientWidth; c.height = c.clientHeight; if (still) draw(0) }
    fit()
    if (!still) frame = requestAnimationFrame(draw)
    window.addEventListener('resize', fit)
    return () => { cancelAnimationFrame(frame); window.removeEventListener('resize', fit) }
  }, [flakes])
  return <canvas ref={ref} className="snowfall" aria-hidden="true" />
}
