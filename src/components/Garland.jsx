// The string of vintage C9 bulbs across the top of every screen.
const COLS = ['#FF1FA8', '#FFB23A', '#22D3F5', '#2EE08A', '#FF1FA8', '#FFC94A', '#22D3F5', '#FF8F2E']

// strip: true keeps the bulbs their real shape at any page width (the setup pages
// and phones), cropping the ends on narrow screens instead of squashing the bulbs.
export default function Garland({ count = 22, lit, strip = false }) {
  const w = strip ? count * 46 : 1000, sag = 26, seg = w / (strip ? Math.round(count / 4) : 6), loops = Math.round(w / seg)
  let d = 'M-10 6 '
  for (let i = 0; i < loops; i++) d += `Q ${i * seg + seg / 2} ${6 + sag * 2} ${(i + 1) * seg} 6 `
  const bulbs = Array.from({ length: count }, (_, i) => {
    const t = (i + 0.5) / count, k = Math.floor(t * loops), lt = t * loops - k
    const y = 6 + sag * 2 * 2 * lt * (1 - lt) * 0.5 + 4
    const slope = (sag * 2 * (1 - 2 * lt) * loops) / w
    const ang = -Math.atan(slope) * 57 * 0.9 + ((i * 37) % 13) - 6
    const c = lit?.[i] ?? COLS[i % COLS.length]
    return { x: t * w, y, ang, c }
  })
  return (
    <svg className={strip ? 'garland-strip' : 'garland'} viewBox={`0 0 ${w} 90`} preserveAspectRatio={strip ? 'xMidYMin slice' : 'none'} aria-hidden="true">
      <path d={d} stroke="#1F4A3A" strokeWidth="7" fill="none" />
      <path d={d} stroke="#3F8A62" strokeWidth="2.5" strokeDasharray="2 6" fill="none" />
      {bulbs.map((b, i) => (
        <g key={i} transform={`translate(${b.x} ${b.y}) rotate(${b.ang})`}>
          <ellipse cx="0" cy="18" rx="15" ry="17" fill={b.c} opacity=".35" className="glow" style={{ animationDelay: `${(i % 5) * 0.4}s` }} />
          <rect x="-4" y="0" width="8" height="8" rx="1.5" fill="#244A33" />
          <path d="M-5 8 C -11 14, -10 24, -3.5 30 Q 0 34 3.5 30 C 10 24, 11 14, 5 8 Z" fill={b.c} stroke="rgba(0,0,0,.35)" strokeWidth=".8" />
          <ellipse cx="0" cy="20" rx="3.5" ry="6" fill="#fff3d6" opacity=".85" />
          <ellipse cx="-2.2" cy="13" rx="1.1" ry="2.2" fill="#fff" opacity=".8" />
        </g>
      ))}
    </svg>
  )
}
