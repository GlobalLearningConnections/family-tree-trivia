// The magical Christmas train: an engine plus one car per team, drawn so it
// always has exactly the right number of cars (works for any team count).
// Cars follow the order given: first = Conductor (right behind the engine),
// last = Caboose.
const BULBS = ['#FF1FA8', '#FFB23A', '#22D3F5', '#2EE08A']
const CAR_W = 170, ENG_W = 250, H = 190, GAP = 10

function shade(hex, f) {
  const n = parseInt(hex.replace('#', ''), 16)
  const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v * f))))
  return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('')
}

function Wheel({ x, y, r = 15 }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="mt-wheel">
        <circle r={r} fill="#2A1A33" stroke="#E2B54A" strokeWidth="3.5" />
        <path d={`M${-r + 4} 0H${r - 4}M0 ${-r + 4}V${r - 4}`} stroke="#E2B54A" strokeWidth="2.5" />
        <circle r="3.5" fill="#E2B54A" />
      </g>
    </g>
  )
}

function Bulbs({ x0, x1, y, seed = 0 }) {
  const n = Math.max(3, Math.round((x1 - x0) / 20))
  const out = []
  for (let i = 0; i < n; i++) {
    const x = x0 + ((i + 0.5) * (x1 - x0)) / n
    const c = BULBS[(i + seed) % BULBS.length]
    out.push(
      <g key={i} transform={`translate(${x} ${y + 5})`}>
        <circle r="9" fill={c} opacity=".28" className="mt-glow" />
        <rect x="-2.5" y="-3" width="5" height="4" fill="#2C5A2E" />
        <path d="M0 1 C4 3 4.5 9 0 13 C-4.5 9 -4 3 0 1Z" fill={c} />
        <circle cx="-1.2" cy="5" r="1.2" fill="#fff" opacity=".8" />
      </g>,
    )
  }
  return <g><path d={`M${x0} ${y + 2} Q${(x0 + x1) / 2} ${y + 9} ${x1} ${y + 2}`} stroke="#1F3D22" strokeWidth="1.6" fill="none" />{out}</g>
}

function Engine({ x }) {
  return (
    <g transform={`translate(${x - 30} -45) scale(1.2)`}>
      {/* cow catcher (front, left) */}
      <path d="M6 168 L30 140 H46 V168 Z" fill="#C9A43A" stroke="#7A5A14" strokeWidth="2" />
      {/* boiler */}
      <rect x="36" y="92" width="120" height="58" rx="26" fill="#B0123F" stroke="#5E0820" strokeWidth="3" />
      <rect x="36" y="112" width="120" height="6" fill="#E2B54A" />
      <circle cx="44" cy="121" r="24" fill="#7A0C2C" stroke="#E2B54A" strokeWidth="4" />
      <circle cx="44" cy="121" r="11" fill="#FFE9A8" className="mt-glow" />
      {/* wreath on the nose */}
      <circle cx="44" cy="121" r="17" fill="none" stroke="#2E7D3A" strokeWidth="5" strokeDasharray="3 2" />
      <path d="M38 138 l6 -5 6 5 -6 3z" fill="#D23A2E" />
      {/* smokestack + puffs */}
      <path d="M70 92 V60 H62 L66 48 H94 L98 60 H90 V92 Z" fill="#2A1A33" stroke="#E2B54A" strokeWidth="2.5" />
      <circle cx="80" cy="34" r="12" fill="#fff" className="mt-puff" />
      <circle cx="96" cy="18" r="16" fill="#fff" className="mt-puff p2" />
      <circle cx="118" cy="6" r="20" fill="#fff" className="mt-puff p3" />
      <rect x="112" y="72" width="18" height="20" rx="8" fill="#E2B54A" />
      {/* cab */}
      <rect x="150" y="56" width="74" height="96" rx="6" fill="#8E0E33" stroke="#5E0820" strokeWidth="3" />
      <path d="M144 58 Q187 34 230 58 Z" fill="#2A1A33" />
      <path d="M144 56 Q187 30 230 56" stroke="#fff" strokeWidth="7" fill="none" strokeLinecap="round" />
      <rect x="162" y="70" width="48" height="34" rx="5" fill="#FFD36B" className="mt-glow" stroke="#E2B54A" strokeWidth="3" />
      <rect x="150" y="122" width="74" height="7" fill="#E2B54A" />
      <rect x="40" y="150" width="184" height="14" rx="4" fill="#3A1A2A" />
      <Bulbs x0={152} x1={222} y={50} seed={1} />
      <Wheel x={74} y={170} r={18} />
      <Wheel x={120} y={170} r={18} />
      <Wheel x={190} y={168} r={14} />
    </g>
  )
}

function Car({ x, team, role, last, pts, idx }) {
  const base = team.colour || '#2D5BC4'
  const body = `url(#mt-car-${idx})`
  const dark = shade(base, 0.5)
  const name = team.name || ''
  const long = name.length > 13
  return (
    <g transform={`translate(${x} 0)`}><g className="mt-car" style={{ animationDelay: `${idx * 0.12}s` }}>
      <defs>
        <linearGradient id={`mt-car-${idx}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={shade(base, 0.95)} />
          <stop offset=".55" stopColor={shade(base, 0.72)} />
          <stop offset="1" stopColor={shade(base, 0.5)} />
        </linearGradient>
      </defs>
      {/* coupler to the car in front */}
      <rect x={-GAP - 2} y="150" width={GAP + 4} height="6" fill="#2A1A33" />
      {last && (
        <g>
          <rect x={CAR_W * 0.36} y="40" width={CAR_W * 0.3} height="30" rx="4" fill={shade(base, 0.6)} stroke="#3A1A2A" strokeWidth="2" />
          <rect x={CAR_W * 0.42} y="46" width={CAR_W * 0.18} height="14" rx="3" fill="#FFD36B" className="mt-glow" />
          <path d={`M${CAR_W * 0.33} 42 H${CAR_W * 0.69}`} stroke="#fff" strokeWidth="6" strokeLinecap="round" />
          <circle cx={CAR_W - 4} cy="112" r="7" fill="#FF3B3B" className="mt-glow" />
        </g>
      )}
      {/* roof with snow */}
      <path d={`M0 74 Q${CAR_W / 2} 52 ${CAR_W} 74 V82 H0 Z`} fill="#2A1A33" />
      <path d={`M-2 72 Q${CAR_W / 2} 48 ${CAR_W + 2} 72`} stroke="#fff" strokeWidth="8" fill="none" strokeLinecap="round" />
      <Bulbs x0={6} x1={CAR_W - 6} y={64} seed={idx} />
      {/* body */}
      <rect x="0" y="80" width={CAR_W} height="72" rx="6" fill={body} stroke={dark} strokeWidth="3" />
      <rect x="0" y="80" width={CAR_W} height="8" fill={dark} />
      <rect x="0" y="140" width={CAR_W} height="6" fill="#E2B54A" />
      {/* windows */}
      {[0, 1, 2].map(k => (
        <rect key={k} x={14 + k * ((CAR_W - 28) / 3)} y="92" width={(CAR_W - 28) / 3 - 10} height="20" rx="4" fill="#FFD36B" className="mt-glow" stroke="#E2B54A" strokeWidth="2" />
      ))}
      {/* name plaque */}
      <rect x="10" y="116" width={CAR_W - 20} height="22" rx="5" fill="#FFF6E0" stroke="#E2B54A" strokeWidth="2" />
      <text x={CAR_W / 2} y="132" textAnchor="middle" className="mt-name"
        {...(long ? { textLength: CAR_W - 30, lengthAdjust: 'spacingAndGlyphs' } : {})}>{name}</text>
      {/* role flag above */}
      {role && (
        <g transform={`translate(${CAR_W / 2} ${last ? 22 : 30})`}>
          <rect x="-46" y="-14" width="92" height="22" rx="11" fill={role === 'Conductor' ? '#E2B54A' : '#FFF6E0'} stroke="#3A1A2A" strokeWidth="1.5" />
          <text y="2" textAnchor="middle" className="mt-role">{role === 'Conductor' ? '★ Conductor' : 'Caboose'}</text>
        </g>
      )}
      {pts != null && (
        <g transform={`translate(${CAR_W - 14} 92)`}>
          <circle r="14" fill="#FFF6E0" stroke={dark} strokeWidth="2" />
          <text y="5" textAnchor="middle" className="mt-pts">{pts}</text>
        </g>
      )}
      <rect x="6" y="150" width={CAR_W - 12} height="10" rx="3" fill="#3A1A2A" />
      <Wheel x={30} y={166} />
      <Wheel x={CAR_W - 30} y={166} />
    </g></g>
  )
}

export default function MagicTrain({ teams, sum, rolling = true, rails = true }) {
  const n = teams.length
  const W = ENG_W + n * (CAR_W + GAP) + 10
  return (
    <div className={`magic-train${rolling ? ' rolling' : ''}`}>
      <svg viewBox={`-6 -14 ${W + 12} ${H + 22}`} role="img" aria-label={`The Christmas train with ${n} cars: ${teams.map(t => t.name).join(', ')}`}>
        {rails && <g className="mt-rails">
          <rect x="-6" y={H - 10} width={W + 12} height="6" fill="#6B4A3A" />
          {Array.from({ length: Math.ceil(W / 26) + 1 }, (_, i) => <rect key={i} x={i * 26 - 6} y={H - 6} width="14" height="6" fill="#4A2E22" />)}
        </g>}
        <g className="mt-body">
          <Engine x={0} />
          {teams.map((t, i) => (
            <Car key={t.id ?? i} idx={i} x={ENG_W + GAP + i * (CAR_W + GAP)} team={t}
              role={n > 1 && i === 0 ? 'Conductor' : n > 1 && i === n - 1 ? 'Caboose' : null}
              last={i === n - 1} pts={sum ? (sum[t.id] ?? 0) : null} />
          ))}
        </g>
      </svg>
    </div>
  )
}
