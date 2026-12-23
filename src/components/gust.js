// The gust of sparkling snow that brings Father Christmas in and takes him away. It blows
// across the whole screen once, and a few flakes keep drifting while he's here.
const COLOURS = ['#FFFFFF', '#DDF1FF', '#A9D8FF', '#FFE9A8']
const WIDE = 960 // drawn small and stretched, so a computer without graphics can keep up
const BLOW = 1.05 // seconds for the gust to cross

const sprite = (size, draw) => { const c = document.createElement('canvas'); c.width = c.height = size; const k = c.getContext('2d'); if (k) { k.translate(size / 2, size / 2); draw(k, size / 2) } return c }
const glow = (k, r, colour, strength = 1) => {
  const g = k.createRadialGradient(0, 0, 0, 0, 0, r)
  g.addColorStop(0, colour); g.addColorStop(0.35, `${colour}66`); g.addColorStop(1, `${colour}00`)
  k.globalAlpha = strength; k.fillStyle = g; k.fillRect(-r, -r, 2 * r, 2 * r); k.globalAlpha = 1
}
let made = null
const sprites = () => made ??= {
  dots: COLOURS.map(c => sprite(24, (k, r) => glow(k, r, c))),
  stars: COLOURS.map(c => sprite(48, (k, r) => {
    glow(k, r * 0.6, c, 0.8)
    k.fillStyle = '#fff'
    for (let i = 0; i < 2; i++) { k.beginPath(); k.moveTo(0, -r); k.quadraticCurveTo(r * 0.06, -r * 0.06, r, 0); k.quadraticCurveTo(r * 0.06, r * 0.06, 0, r); k.quadraticCurveTo(-r * 0.06, r * 0.06, -r, 0); k.quadraticCurveTo(-r * 0.06, -r * 0.06, 0, -r); k.fill(); k.rotate(Math.PI / 4); k.scale(0.45, 0.45) }
  })),
  flakes: [sprite(40, (k, r) => {
    k.strokeStyle = '#EAF6FF'; k.lineWidth = 2; k.lineCap = 'round'
    for (let i = 0; i < 6; i++) { k.rotate(Math.PI / 3); k.beginPath(); k.moveTo(0, 0); k.lineTo(0, -r * 0.9); k.moveTo(0, -r * 0.55); k.lineTo(r * 0.28, -r * 0.8); k.moveTo(0, -r * 0.55); k.lineTo(-r * 0.28, -r * 0.8); k.stroke() }
  })],
  puff: sprite(256, (k, r) => glow(k, r, '#F2FAFF', 0.85)),
}
const any = (a, b) => a + Math.random() * (b - a)
const one = list => list[Math.floor(Math.random() * list.length)]

export function startGust(canvas) {
  const k = canvas.getContext('2d')
  if (!k) return { blow() {}, swirl() {}, stop() {} }
  const high = Math.round(WIDE * (canvas.clientHeight || 9) / (canvas.clientWidth || 16))
  canvas.width = WIDE; canvas.height = high
  const art = sprites()
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  let all = [], puffs = [], id, last = null, owed = 0
  const kind = () => { const r = Math.random(); return r < 0.68 ? art.dots : r < 0.9 ? art.stars : art.flakes }
  const speck = more => ({ pic: one(kind()), size: any(6, 30), turn: any(0, 6), spin: any(-3, 3), age: 0, phase: any(0, 6), ...more })
  // It comes in waves from the left, curling as it goes.
  const blow = () => {
    if (still) return
    for (let i = 0; i < 340; i++) { const wait = any(0, 0.5); all.push(speck({ x: any(-260, -10), y: any(-0.1, 1.05) * high, vx: any(1000, 1900), vy: any(-130, 130), wait, life: BLOW + wait + 0.4, curl: any(30, 130) })) }
    for (let i = 0; i < 20; i++) puffs.push({ x: any(-420, -160), y: any(-0.05, 1.05) * high, vx: any(1250, 1750), size: any(240, 480), wait: i * 0.022, age: 0 })
  }
  // Round and round him, when he turns into Santa.
  const swirl = () => {
    for (let i = 0; i < 190; i++) all.push(speck({ ring: any(50, 210), at: any(0, 6.3), rise: any(-60, high * 0.95), wait: any(0, 0.35), life: any(1.1, 1.9), size: any(7, 28) }))
    for (let i = 0; i < 9; i++) puffs.push({ x: WIDE / 2 + any(-110, 110), y: any(0.15, 0.95) * high, vx: any(-40, 40), size: any(260, 420), wait: any(0, 0.12), age: 0, fades: 1.1 })
  }
  const tick = ms => {
    id = requestAnimationFrame(tick)
    const dt = Math.min(0.05, (ms - (last ?? ms)) / 1000)
    last = ms
    for (owed += dt * (still ? 0 : 9); owed >= 1; owed--) all.push(speck({ x: any(0, WIDE), y: -10, vx: any(-12, 22), vy: any(28, 62), size: any(4, 13), life: 20, curl: 10 }))
    k.clearRect(0, 0, WIDE, high)
    puffs = puffs.filter(p => p.x - p.size < WIDE && !(p.fades && p.age > p.fades))
    for (const p of puffs) {
      if ((p.wait -= dt) > 0) continue
      p.age += dt; p.x += p.vx * dt
      k.globalAlpha = p.fades ? Math.sin(Math.PI * Math.min(1, p.age / p.fades)) : 0.8
      k.drawImage(art.puff, p.x - p.size / 2, p.y - p.size / 2, p.size, p.size)
    }
    all = all.filter(f => f.age < f.life && !(f.x > WIDE + 40) && !(f.y > high + 20))
    for (const f of all) {
      if ((f.age += dt) < (f.wait ?? 0)) continue
      let { x, y } = f
      if (f.ring) {
        f.at += dt * 5.5; f.rise -= dt * 60
        x = WIDE / 2 + Math.cos(f.at) * f.ring; y = f.rise + Math.sin(f.at) * f.ring * 0.2 + high * 0.05
      } else { f.x += f.vx * dt; f.y += (f.vy + Math.sin(f.age * 5 + f.phase) * f.curl) * dt }
      f.turn += f.spin * dt
      const t = f.age - (f.wait ?? 0), left = f.life - f.age
      k.globalAlpha = Math.min(1, t * 6, left * 3) * (0.72 + 0.28 * Math.sin(f.age * 11 + f.phase))
      k.setTransform(Math.cos(f.turn), Math.sin(f.turn), -Math.sin(f.turn), Math.cos(f.turn), x, y)
      k.drawImage(f.pic, -f.size / 2, -f.size / 2, f.size, f.size)
    }
    k.setTransform(1, 0, 0, 1, 0, 0); k.globalAlpha = 1
  }
  blow()
  id = requestAnimationFrame(tick)
  return { blow, swirl, stop: () => cancelAnimationFrame(id) }
}
