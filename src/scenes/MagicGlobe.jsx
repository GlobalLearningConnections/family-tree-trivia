import { useEffect, useRef } from 'react'

// The painted snow globe from the toy shop, with a photo inside the glass. The globe has just
// been shaken: snow whirls round and settles in the first three seconds. The colours and the
// shape of the person show from the start, and a patch of clear glass, as if a warm mitten
// rubbed it, wanders over the photo with everything sharp inside it. It starts out by the
// edge and swings round the bottom half, so the first clues are a sleeve or what's beside
// them, and rarely the face. Every stage the patch grows and moves
// further in and the rest gets clearer, until the reveal. The glass is cut from the painting
// (art/set/globe-glass.webp) and lies over the photo.
//
// It's all one canvas, drawn 30 times a second, and the soft photos are made once, because
// this can run next to the remote and a phone on the same laptop. Sizes are in globe radiuses.
const STAGES = [
  { soft: 20, patch: 0.31, out: 0.6, swing: 1.7, snow: 0.3 },
  { soft: 32, patch: 0.4, out: 0.48, swing: 1.9, snow: 0.2 },
  { soft: 52, patch: 0.52, out: 0.32, swing: 3, snow: 0.12 },
  { soft: 110, patch: 0.74, out: 0.14, swing: 3.1, snow: 0.06 },
  { soft: 0, patch: 1.5, out: 0, swing: 3.1, snow: 0.03 },
]
const FLAKES = 240
const PHOTO_HIGH = 0.87 // the photo stops where the snow lies at the bottom of the globe
const PX = 512

const canvasOf = (w, h = w) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) })
const sprite = (size, paint) => {
  const c = canvasOf(size), x = c.getContext('2d')
  x.translate(size / 2, size / 2); paint(x, size / 2)
  return c
}
const glow = (x, r, stops) => {
  const g = x.createRadialGradient(0, 0, 0, 0, 0, r)
  stops.forEach(([at, c]) => g.addColorStop(at, c))
  x.fillStyle = g; x.fillRect(-r, -r, 2 * r, 2 * r)
}
const sprites = () => ({
  dot: sprite(24, (x, r) => glow(x, r, [[0, '#fff'], [0.45, 'rgba(255,255,255,.95)'], [1, 'rgba(255,255,255,0)']])),
  star: sprite(64, (x, r) => {
    glow(x, r, [[0, 'rgba(255,255,255,.5)'], [0.5, 'rgba(230,238,255,.12)'], [1, 'rgba(255,255,255,0)']])
    x.strokeStyle = '#fff'; x.lineWidth = 4.5; x.lineCap = 'round'
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * Math.PI; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72); x.stroke() }
  }),
  frost: sprite(256, (x, r) => glow(x, r, [[0, 'rgba(255,255,255,0)'], [0.76, 'rgba(255,255,255,0)'], [0.86, 'rgba(255,255,255,.75)'], [1, 'rgba(255,255,255,0)']])),
})

// The photo cut to fill the globe, keeping the top of it, where faces are.
function fill(img, w, h) {
  const c = canvasOf(w, h), x = c.getContext('2d'), k = Math.max(w / img.naturalWidth, h / img.naturalHeight)
  const iw = img.naturalWidth * k, ih = img.naturalHeight * k
  x.imageSmoothingQuality = 'high'
  x.drawImage(img, (w - iw) / 2, (h - ih) * 0.3, iw, ih)
  // A photo taken in a dark room gets some light, so it can be made out across the living room.
  try {
    const tiny = canvasOf(16), y = tiny.getContext('2d'); y.drawImage(c, 0, 0, 16, 16)
    const d = y.getImageData(0, 0, 16, 16).data
    let sum = 0, seen = 0
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { sum += 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]; seen++ }
    const bright = seen ? sum / seen : 255
    if (bright < 85) {
      const copy = canvasOf(w, h); copy.getContext('2d').drawImage(c, 0, 0)
      x.globalCompositeOperation = 'lighter'
      for (let more = Math.min(1.6, 95 / Math.max(20, bright) - 1); more > 0.02; more -= 1) { x.globalAlpha = Math.min(1, more); x.drawImage(copy, 0, 0) }
    }
  } catch { /* the browser won't let us look at a photo from another site */ }
  return c
}
// A soft copy: shrunk to `across` dots, then doubled back up so it has no hard squares. Every
// browser can do this, and it costs nothing once it's made. A little light keeps a dark photo
// from turning into a dark smudge.
function soften(photo, across, light) {
  const step = (from, w) => {
    const c = canvasOf(w, (w * photo.height) / photo.width), x = c.getContext('2d')
    x.imageSmoothingQuality = 'high'; x.drawImage(from, 0, 0, c.width, c.height)
    return c
  }
  let c = photo
  while (c.width / 2 > across) c = step(c, c.width / 2)
  c = step(c, across)
  while (c.width * 2 < 400) c = step(c, c.width * 2)
  const x = c.getContext('2d')
  x.globalCompositeOperation = 'soft-light'; x.fillStyle = `rgba(255,255,255,${light})`; x.fillRect(0, 0, c.width, c.height)
  return c
}

// Grown to its size on screen once, so it needn't be stretched again for every picture.
function fit(c) {
  const big = canvasOf(PX, PX * PHOTO_HIGH), x = big.getContext('2d')
  x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, big.width, big.height)
  return big
}

function makeFlake(i) {
  const star = Math.random() < 0.22, a = Math.random() * 2 * Math.PI, r = Math.sqrt(Math.random())
  const size = star ? 0.035 + Math.random() * 0.03 : 0.01 + Math.random() * 0.018
  return { rank: i / FLAKES, kind: star ? 'star' : 'dot', size, x: Math.cos(a) * r, y: Math.sin(a) * r, fall: 0.07 + Math.random() * 0.09 + size, sway: Math.random() * 6.3, blink: 0.8 + Math.random() * 1.4 }
}

function globe(canvas, src, stage) {
  const S = sprites(), flakes = Array.from({ length: FLAKES }, (_, i) => makeFlake(i))
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const ctx = canvas.getContext('2d'), R = PX / 2, high = Math.round(PX * PHOTO_HIGH)
  canvas.width = canvas.height = PX
  let photo = null, soft = [], id = 0, last = 0
  let at = stage.current, before = at, mixed = 1
  let { patch, out, swing } = STAGES[at], snow = at ? STAGES[at].snow : 1, swirl = at ? 0.2 : 4.5
  let phase = Math.random() * 2 * Math.PI
  const img = new Image()
  img.onload = () => { photo = fill(img, PX, high); soft = STAGES.map((s, i) => (s.soft ? fit(soften(photo, s.soft, 0.4 - i * 0.1)) : photo)) }
  // Asked for in a way that lets us measure how dark it is. If that's refused, just show it.
  img.crossOrigin = 'anonymous'
  img.onerror = () => { img.onerror = null; img.removeAttribute('crossorigin'); img.src = src }
  img.src = src

  const draw = t => {
    id = requestAnimationFrame(draw)
    if (last && t - last < 30) return
    const past = Math.min(1, (t - (last || t)) / 1000), dt = Math.min(0.06, past); last = t
    if (stage.current !== at) { before = at; at = stage.current; mixed = 0; swirl = 1.6 }
    const S1 = STAGES[at], ease = k => Math.min(1, past * k)
    mixed = Math.min(1, mixed + past / 1.4)
    patch += (S1.patch - patch) * ease(1.5); out += (S1.out - out) * ease(1.2); swing += (S1.swing - swing) * ease(0.6)
    snow += (S1.snow - snow) * ease(1); swirl += (0.08 - swirl) * ease(0.95)
    if (!still) phase += dt * 0.34
    const angle = Math.PI / 2 + swing * Math.sin(phase)

    ctx.globalAlpha = 1; ctx.clearRect(0, 0, PX, PX)
    if (photo) {
      if (mixed < 1) ctx.drawImage(soft[before], 0, 0, PX, high)
      ctx.globalAlpha = mixed; ctx.drawImage(soft[at], 0, 0, PX, high); ctx.globalAlpha = 1
      if (!(at === 4 && mixed === 1)) {
        // The clear patch: the sharp photo inside a circle, whose edge is under the frosty ring.
        const d = patch * PX, cx = R + Math.cos(angle) * out * R, cy = R * 0.9 + Math.sin(angle) * out * R * 0.85, px = cx - d / 2, py = cy - d / 2
        const x0 = Math.max(0, Math.floor(px)), y0 = Math.max(0, Math.floor(py)), w = Math.min(PX, Math.ceil(px + d)) - x0, h = Math.min(high, Math.ceil(py + d)) - y0
        ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, d * 0.44, 0, 2 * Math.PI); ctx.clip()
        if (w > 0 && h > 0) ctx.drawImage(photo, x0, y0, w, h, x0, y0, w, h)
        ctx.restore()
        ctx.globalAlpha = at === 4 ? 0.7 * (1 - mixed) : 0.7; ctx.drawImage(S.frost, px, py, d, d)
      }
    }
    for (const f of flakes) {
      const seen = Math.min(1, (snow - f.rank) * 12)
      if (seen <= 0) continue
      if (!still) {
        const turn = swirl * dt * (1.3 - f.size * 4)
        f.x += -f.y * turn + Math.sin(t / 900 + f.sway) * 0.04 * dt; f.y += f.x * turn + f.fall * dt
        if (f.x * f.x + f.y * f.y > 1.02 || f.y > 0.76) { f.x = (Math.random() * 2 - 1) * 0.96; f.y = -Math.sqrt(1 - f.x * f.x) * (f.y > 0.76 ? 1 : Math.random()) }
      }
      const s = f.size * PX
      ctx.globalAlpha = seen * (0.72 + 0.2 * Math.sin((t / 1000) * f.blink + f.sway))
      ctx.drawImage(S[f.kind], R + f.x * R - s / 2, R + f.y * R - s / 2, s, s)
    }
  }
  id = requestAnimationFrame(draw)
  return () => { cancelAnimationFrame(id); img.onload = img.onerror = null }
}

export default function MagicGlobe({ img, stage }) {
  const canvas = useRef(null), now = useRef(stage)
  useEffect(() => { now.current = stage }, [stage])
  useEffect(() => globe(canvas.current, img, now), [img])
  return (
    <div className={`magic-globe clear-${stage}`}>
      <div className="globe-inside"><div className="globe-round"><canvas ref={canvas} aria-hidden="true" /></div></div>
      <img className="painted-glass" src={`${import.meta.env.BASE_URL}art/set/globe-glass.webp`} alt="" />
    </div>
  )
}
