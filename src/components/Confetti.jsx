import { useEffect, useRef } from 'react'

// Confetti in the colours of the village lights: a big burst from both sides after `delay`
// ms, then a gentle fall that goes on. Nothing moves for anyone who asks for less motion.
const COLOURS = ['#FF1FA8', '#FFB23A', '#FFC94A', '#22D3F5', '#2EE08A', '#FFF6E0']
const MOST = 260
const pick = a => a[Math.floor(Math.random() * a.length)]
const flake = more => ({ size: 0.006 + Math.random() * 0.006, colour: pick(COLOURS), turn: Math.random() * 6, spin: 2 + Math.random() * 5, sway: Math.random() * 6, round: Math.random() < 0.2, ...more })

export default function Confetti({ delay = 0 }) {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current, k = c.getContext('2d')
    if (!k) return
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    let all = [], frame, last, begin, burst = 0, owed = 0
    const fit = () => { c.width = c.clientWidth; c.height = c.clientHeight; if (still) draw() }
    // x and y are parts of the width; speeds are per second.
    const draw = () => {
      const w = c.width
      k.clearRect(0, 0, w, c.height)
      for (const f of all) {
        const s = f.size * w
        k.save()
        k.translate(f.x * w, f.y * w); k.rotate(f.turn)
        k.fillStyle = f.colour
        if (f.round) { k.beginPath(); k.arc(0, 0, s / 2, 0, 7); k.fill() }
        else { k.scale(1, Math.cos(f.turn * 1.7)); k.fillRect(-s / 2, -s * 0.35, s, s * 0.7) }
        k.restore()
      }
    }
    const pop = () => {
      const high = c.height / c.width
      for (const side of [0, 1]) for (let n = 0; n < 75; n++) {
        const speed = 0.45 + Math.random() * 0.55, a = (0.22 + Math.random() * 0.24) * Math.PI
        all.push(flake({ x: side, y: high * 0.92, vx: Math.cos(a) * speed * (side ? -1 : 1), vy: -Math.sin(a) * speed }))
      }
    }
    const tick = now => {
      begin ??= now
      const dt = Math.min(0.05, (now - (last ?? now)) / 1000), t = now - begin - delay
      last = now
      if (t >= 0 && burst < 3 && t > burst * 1400) { burst++; pop() }
      if (t > 0) {
        for (owed += dt * 22; owed >= 1; owed--) if (all.length < MOST) all.push(flake({ x: Math.random(), y: -0.02, vx: 0, vy: 0.05 }))
        const drag = Math.exp(-1.6 * dt), high = c.height / c.width
        for (const f of all) {
          f.vx *= drag; f.vy = f.vy * drag + 0.2 * dt
          f.x += (f.vx + Math.sin(now / 700 + f.sway) * 0.012) * dt; f.y += f.vy * dt; f.turn += f.spin * dt
        }
        all = all.filter(f => f.y < high + 0.03)
        draw()
      }
      frame = requestAnimationFrame(tick)
    }
    if (still) all = Array.from({ length: 90 }, () => flake({ x: Math.random(), y: Math.random() * 0.56 }))
    fit()
    window.addEventListener('resize', fit)
    if (!still) frame = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(frame); window.removeEventListener('resize', fit) }
  }, [delay])
  return <canvas ref={ref} className="confetti" aria-hidden="true" />
}
