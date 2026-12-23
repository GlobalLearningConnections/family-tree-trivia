// The string of glowing vintage C9 bulbs across the top of every screen, painted to
// match the toy shop window lights. The four colours repeat evenly: pink, amber,
// blue, green. The bulbs keep their real shape at any width; narrow screens just
// show fewer of them.
const BULBS = ['pink', 'amber', 'blue', 'green']
const GLOW = { pink: '#FF1FA8', amber: '#FFB23A', blue: '#22A8F5', green: '#2EE08A' }
const BASE = import.meta.env.BASE_URL

export default function Garland({ count = 40, strip = false }) {
  const step = 46, w = count * step, sag = 22, per = 4, loops = Math.ceil(count / per), seg = w / loops
  let d = 'M-10 6 '
  for (let i = 0; i < loops; i++) d += `Q ${i * seg + seg / 2} ${6 + sag * 2} ${(i + 1) * seg} 6 `
  const bulbs = Array.from({ length: count }, (_, i) => {
    const t = (i + 0.5) / count, k = Math.floor(t * loops), lt = t * loops - k
    const y = 6 + sag * 2 * 2 * lt * (1 - lt) * 0.5
    const slope = (sag * 2 * (1 - 2 * lt) * loops) / w
    const ang = -Math.atan(slope) * 57 * 0.9 + ((i * 37) % 9) - 4
    return { x: t * w, y, ang, c: BULBS[i % 4] }
  })
  const box = { viewBox: `0 0 ${w} 90`, preserveAspectRatio: 'xMidYMin slice' }
  // The halos twinkle in five groups. Each group is a picture of its own that only fades, so
  // the soft edges are drawn once and not sixty times a second.
  return (
    <div className={strip ? 'garland-strip' : 'garland'} aria-hidden="true">
      {[0, 1, 2, 3, 4].map(g => (
        <svg key={g} {...box} className="glow" style={{ animationDelay: `${g * 0.4}s` }}>
          <defs>{BULBS.map(c => <radialGradient key={c} id={`halo-${c}`}><stop offset="0" stopColor={GLOW[c]} /><stop offset=".35" stopColor={GLOW[c]} stopOpacity=".8" /><stop offset="1" stopColor={GLOW[c]} stopOpacity="0" /></radialGradient>)}</defs>
          {bulbs.map((b, i) => i % 5 === g && <ellipse key={i} transform={`translate(${b.x} ${b.y}) rotate(${b.ang})`} cx="0" cy="30" rx="25" ry="29" fill={`url(#halo-${b.c})`} />)}
        </svg>
      ))}
      <svg {...box}>
        <path d={d} stroke="#16382A" strokeWidth="5" fill="none" />
        <path d={d} stroke="#2F6B4C" strokeWidth="1.6" strokeDasharray="2 7" fill="none" />
        {bulbs.map((b, i) => <image key={i} transform={`translate(${b.x} ${b.y}) rotate(${b.ang})`} href={`${BASE}art/bulbs/${b.c}.png`} x="-10" y="0" width="20" height="42" />)}
      </svg>
    </div>
  )
}
