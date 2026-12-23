import { useEffect, useRef } from 'react'

// The painted snow globe from the toy shop, with a photo inside the glass. The photo starts
// deep in thick, twinkling snow. Every stage leaves less snow, fewer twinkles and less blur,
// and at the reveal it's all clear. The glass, its glow and the snow settled at the bottom are
// cut from the painting (art/set/globe-glass.webp) and lie over the photo.
const SNOW = [1, 0.52, 0.25, 0.09, 0.015] // how much of the snow is left at each stage
const FLAKES = 850

const sprite = (size, paint) => {
  const c = document.createElement('canvas'); c.width = c.height = size
  const x = c.getContext('2d'); x.translate(size / 2, size / 2); paint(x, size / 2)
  return c
}
const glow = (x, r, stops) => {
  const g = x.createRadialGradient(0, 0, 0, 0, 0, r)
  stops.forEach(([at, c]) => g.addColorStop(at, c))
  x.fillStyle = g; x.fillRect(-r, -r, 2 * r, 2 * r)
}
const arms = (x, r, n, colour, width) => {
  x.strokeStyle = colour; x.lineWidth = width; x.lineCap = 'round'
  for (let i = 0; i < n; i++) { x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos((i / n) * 2 * Math.PI) * r, Math.sin((i / n) * 2 * Math.PI) * r); x.stroke() }
}
const sprites = () => ({
  dot: sprite(24, (x, r) => glow(x, r, [[0, '#fff'], [0.45, 'rgba(255,255,255,.95)'], [1, 'rgba(255,255,255,0)']])),
  soft: sprite(64, (x, r) => glow(x, r, [[0, 'rgba(255,255,255,.85)'], [0.5, 'rgba(250,250,255,.5)'], [1, 'rgba(255,255,255,0)']])),
  star: sprite(64, (x, r) => { glow(x, r, [[0, 'rgba(255,255,255,.7)'], [0.5, 'rgba(230,238,255,.16)'], [1, 'rgba(255,255,255,0)']]); arms(x, r * 0.72, 6, '#fff', 4.5) }),
  gold: sprite(64, (x, r) => { glow(x, r, [[0, '#fff'], [0.2, 'rgba(255,226,150,.8)'], [1, 'rgba(255,190,80,0)']]); arms(x, r * 0.85, 4, 'rgba(255,240,200,.95)', 3) }),
})

// `rank` is the order flakes leave in: the highest go first, so the big soft ones that hide
// the photo are gone after the first stage. Places are measured from the middle of the globe.
function makeFlake(i) {
  const rank = i / FLAKES, k = Math.random()
  const kind = rank > 0.5 && k < 0.14 ? 'soft' : k < 0.28 ? 'star' : k < 0.33 ? 'gold' : 'dot'
  const size = { soft: 0.07 + Math.random() * 0.08, star: 0.04 + Math.random() * 0.035, gold: 0.06 + Math.random() * 0.05, dot: 0.01 + Math.random() * 0.018 }[kind]
  const a = Math.random() * 2 * Math.PI, r = Math.sqrt(Math.random())
  return { rank, kind, size, x: Math.cos(a) * r, y: Math.sin(a) * r, fall: 0.05 + Math.random() * 0.09 + size * 0.4, sway: Math.random() * 6.3, blink: 1.2 + Math.random() * 2.6 }
}

function snowfall(canvas, stage) {
  const S = sprites(), flakes = Array.from({ length: FLAKES }, (_, i) => makeFlake(i))
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const ctx = canvas.getContext('2d')
  let left = SNOW[stage.current], shown = stage.current, swirl = 0.5, last = 0, id = 0
  const draw = t => {
    const past = (t - (last || t)) / 1000, dt = Math.min(0.05, past); last = t
    // Each stage gives the globe a gentle shake as the snow thins.
    if (stage.current !== shown) { shown = stage.current; swirl = 1.5 }
    left += (SNOW[shown] - left) * Math.min(1, past * (shown === 4 ? 2.4 : 1.3))
    swirl += (0.12 - swirl) * Math.min(1, dt * 0.7)
    const px = Math.round(canvas.clientWidth * Math.min(1.5, devicePixelRatio || 1))
    if (px && canvas.width !== px) canvas.width = canvas.height = px
    const R = px / 2
    ctx.clearRect(0, 0, px, px)
    for (const f of flakes) {
      const seen = Math.min(1, (left - f.rank) * 14)
      if (seen <= 0) continue
      if (!still) {
        const turn = swirl * dt * (1.3 - f.size * 2)
        f.x += -f.y * turn + Math.sin(t / 900 + f.sway) * 0.03 * dt; f.y += f.x * turn + f.fall * dt
        if (f.x * f.x + f.y * f.y > 1.02 || f.y > 0.76) { f.x = (Math.random() * 2 - 1) * 0.96; f.y = -Math.sqrt(1 - f.x * f.x) * (f.y > 0.76 ? 1 : Math.random()) }
      }
      const s = f.size * R * 2
      ctx.globalAlpha = seen * (f.kind === 'soft' ? 0.45 : 0.62 + 0.38 * Math.sin((t / 1000) * f.blink + f.sway))
      ctx.drawImage(S[f.kind], R + f.x * R - s / 2, R + f.y * R - s / 2, s, s)
    }
    id = requestAnimationFrame(draw)
  }
  id = requestAnimationFrame(draw)
  return () => cancelAnimationFrame(id)
}

export default function MagicGlobe({ img, stage }) {
  const canvas = useRef(null), now = useRef(stage)
  useEffect(() => { now.current = stage }, [stage])
  useEffect(() => snowfall(canvas.current, now), [])
  return (
    <div className={`magic-globe clear-${stage}`}>
      <div className="globe-inside">
        <div className="globe-round">
          <img src={img} alt="" />
          <canvas ref={canvas} aria-hidden="true" />
        </div>
      </div>
      <img className="painted-glass" src={`${import.meta.env.BASE_URL}art/set/globe-glass.webp`} alt="" />
    </div>
  )
}
