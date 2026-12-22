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
  return (
    <svg className={strip ? 'garland-strip' : 'garland'} viewBox={`0 0 ${w} 90`} preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <defs><filter id="bulb-halo" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="7" /></filter></defs>
      <path d={d} stroke="#16382A" strokeWidth="5" fill="none" />
      <path d={d} stroke="#2F6B4C" strokeWidth="1.6" strokeDasharray="2 7" fill="none" />
      {bulbs.map((b, i) => (
        <g key={i} transform={`translate(${b.x} ${b.y}) rotate(${b.ang})`}>
          <ellipse cx="0" cy="30" rx="13" ry="17" fill={GLOW[b.c]} opacity=".75" filter="url(#bulb-halo)" className="glow" style={{ animationDelay: `${(i % 5) * 0.4}s` }} />
          <image href={`${BASE}art/bulbs/${b.c}.png`} x="-10" y="0" width="20" height="42" />
        </g>
      ))}
    </svg>
  )
}
