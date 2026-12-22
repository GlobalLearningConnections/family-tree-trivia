// The magical Christmas train: an engine plus one car per team, drawn so it always has
// exactly the right number of cars. Cars follow the order given: first = Conductor
// (right behind the engine), last = Caboose. Each car's big window shows the crew
// photo the captain sent while boarding.
const BULBS = ['#FF1FA8', '#FFB23A', '#22D3F5', '#2EE08A']
const GOLD = '#F2C14E', GOLD_D = '#A87A1E', INK = '#2A1A33'
export const CAR_W = 200, ENG_W = 270, GAP = 12
const H = 250

function shade(hex, f) {
  const n = parseInt(hex.replace('#', ''), 16)
  const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v * f))))
  return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('')
}

function Wheel({ x, y, r = 17 }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r + 3} fill={GOLD} opacity=".25" className="mt-glow" />
      <g className="mt-wheel">
        <circle r={r} fill={INK} stroke={GOLD} strokeWidth="4" />
        {[0, 45, 90, 135].map(a => <rect key={a} x={-r + 4} y="-1.6" width={2 * r - 8} height="3.2" fill={GOLD} transform={`rotate(${a})`} />)}
        <circle r="5" fill={GOLD} stroke={GOLD_D} strokeWidth="1.5" />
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
        <circle r="11" fill={c} opacity=".35" className="mt-twinkle" style={{ animationDelay: `${((i * 7 + seed * 3) % 10) / 5}s` }} />
        <rect x="-2.5" y="-3" width="5" height="4" fill="#2C5A2E" />
        <path d="M0 1 C4 3 4.5 9 0 13 C-4.5 9 -4 3 0 1Z" fill={c} />
        <circle cx="-1.2" cy="5" r="1.3" fill="#fff" opacity=".85" />
      </g>,
    )
  }
  return <g><path d={`M${x0} ${y + 2} Q${(x0 + x1) / 2} ${y + 10} ${x1} ${y + 2}`} stroke="#1F3D22" strokeWidth="1.6" fill="none" />{out}</g>
}

// A little four-point sparkle.
const Sparkle = ({ x, y, s = 1, d = 0, c = '#FFF6C8' }) => (
  <path className="mt-spark" style={{ animationDelay: `${d}s` }} transform={`translate(${x} ${y}) scale(${s})`}
    d="M0 -10 C1.5 -2 2 -1.5 10 0 C2 1.5 1.5 2 0 10 C-1.5 2 -2 1.5 -10 0 C-2 -1.5 -1.5 -2 0 -10Z" fill={c} />
)

function Engine() {
  return (
    <g>
      {/* magic sparkle trail from the stack */}
      <g className="mt-trail">
        {[[60, 30, .9, 0], [96, 6, .6, .4], [140, -6, .8, .9], [190, 0, .5, 1.3], [240, -14, .7, .2], [300, -4, .5, 1.1], [350, -18, .6, .6]].map(([x, y, s, d], i) => <Sparkle key={i} x={x} y={y} s={s} d={d} />)}
      </g>
      {/* cow catcher */}
      <path d="M4 214 L34 176 H54 V214 Z" fill={GOLD} stroke={GOLD_D} strokeWidth="2.5" />
      <path d="M14 210 L38 180 M26 212 L44 182 M38 212 L50 186" stroke={GOLD_D} strokeWidth="2" />
      {/* boiler */}
      <rect x="40" y="120" width="140" height="70" rx="32" fill="#B0123F" stroke="#5E0820" strokeWidth="3" />
      <path d="M58 132 Q110 120 170 132" stroke="#E25A7A" strokeWidth="5" fill="none" opacity=".6" />
      {[78, 118, 158].map(x => <rect key={x} x={x - 4} y="121" width="8" height="68" fill={GOLD} />)}
      {/* star headlamp */}
      <circle cx="48" cy="152" r="30" fill="#7A0C2C" stroke={GOLD} strokeWidth="5" />
      <circle cx="48" cy="152" r="24" fill="none" stroke="#2E7D3A" strokeWidth="6" strokeDasharray="4 2" />
      <circle cx="48" cy="152" r="34" fill="#FFE9A8" opacity=".35" className="mt-twinkle" />
      <path d="M48 136 L52 147 L64 148 L55 155 L58 167 L48 160 L38 167 L41 155 L32 148 L44 147Z" fill="#FFE9A8" stroke={GOLD} strokeWidth="1.5" />
      <path d="M40 176 l8 -6 8 6 -8 4z" fill="#D23A2E" />
      {/* stack + steam */}
      <path d="M80 120 V82 H70 L76 66 H112 L118 82 H108 V120 Z" fill={INK} stroke={GOLD} strokeWidth="3" />
      <circle cx="94" cy="46" r="14" fill="#fff" className="mt-puff" />
      <circle cx="112" cy="26" r="18" fill="#fff" className="mt-puff p2" />
      <circle cx="136" cy="12" r="22" fill="#fff" className="mt-puff p3" />
      <path d="M128 100 h22 v20 h-22z" fill={GOLD} rx="9" />
      <circle cx="139" cy="98" r="11" fill={GOLD} stroke={GOLD_D} strokeWidth="2" />
      {/* cab */}
      <rect x="172" y="80" width="94" height="112" rx="8" fill="#8E0E33" stroke="#5E0820" strokeWidth="3" />
      <path d="M164 84 Q219 52 274 84 Z" fill={INK} />
      <path d="M164 82 Q219 48 274 82" stroke="#fff" strokeWidth="8" fill="none" strokeLinecap="round" />
      <rect x="186" y="96" width="66" height="44" rx="8" fill="#FFD36B" className="mt-glow" stroke={GOLD} strokeWidth="4" />
      <path d="M219 96 v44" stroke={GOLD} strokeWidth="3" />
      <path d="M186 160 q16 -12 33 0 q17 12 33 0" stroke={GOLD} strokeWidth="3" fill="none" />
      <rect x="172" y="170" width="94" height="8" fill={GOLD} />
      <rect x="44" y="190" width="222" height="16" rx="5" fill="#3A1A2A" />
      <Bulbs x0={174} x1={264} y={74} seed={1} />
      <Wheel x={86} y={212} r={22} />
      <Wheel x={142} y={212} r={22} />
      <Wheel x={226} y={214} r={17} />
    </g>
  )
}

function Car({ x, team, role, last, pts, idx }) {
  const base = team.colour || '#2D5BC4'
  const dark = shade(base, 0.45)
  const name = team.name || ''
  const long = name.length > 14
  const id = `mt-${idx}-${(team.id ?? idx).toString().replace(/[^a-z0-9]/gi, '')}`
  const win = { x: 14, y: 52, w: CAR_W - 28, h: 116 }
  return (
    <g transform={`translate(${x} 0)`}><g className="mt-car" style={{ animationDelay: `${idx * 0.12}s` }}>
      <defs>
        <linearGradient id={`${id}-b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={shade(base, 1.0)} />
          <stop offset=".5" stopColor={shade(base, 0.72)} />
          <stop offset="1" stopColor={shade(base, 0.45)} />
        </linearGradient>
        <clipPath id={`${id}-w`}><rect x={win.x} y={win.y} width={win.w} height={win.h} rx="14" /></clipPath>
        <radialGradient id={`${id}-glow`} cx=".5" cy=".55" r=".7"><stop offset="0" stopColor="#FFF1B8" /><stop offset=".6" stopColor="#FFC94A" /><stop offset="1" stopColor="#E0902A" /></radialGradient>
      </defs>
      <rect x={-GAP - 2} y="196" width={GAP + 4} height="7" fill={INK} />
      {last && (
        <g>
          <rect x={CAR_W * 0.34} y="-2" width={CAR_W * 0.32} height="34" rx="5" fill={shade(base, 0.6)} stroke="#3A1A2A" strokeWidth="2" />
          <rect x={CAR_W * 0.40} y="5" width={CAR_W * 0.2} height="16" rx="3" fill="#FFD36B" className="mt-glow" />
          <path d={`M${CAR_W * 0.31} 0 H${CAR_W * 0.69}`} stroke="#fff" strokeWidth="7" strokeLinecap="round" />
          <circle cx={CAR_W + 2} cy="140" r="8" fill="#FF3B3B" className="mt-twinkle" />
        </g>
      )}
      {/* roof with snow and lights */}
      <path d={`M-2 38 Q${CAR_W / 2} 12 ${CAR_W + 2} 38 V48 H-2 Z`} fill={INK} />
      <path d={`M-4 36 Q${CAR_W / 2} 8 ${CAR_W + 4} 36`} stroke="#fff" strokeWidth="9" fill="none" strokeLinecap="round" />
      <Bulbs x0={8} x1={CAR_W - 8} y={28} seed={idx} />
      {/* body */}
      <rect x="0" y="46" width={CAR_W} height="152" rx="10" fill={`url(#${id}-b)`} stroke={dark} strokeWidth="3.5" />
      <rect x="4" y="50" width={CAR_W - 8} height="144" rx="8" fill="none" stroke={GOLD} strokeWidth="2" opacity=".85" />
      {/* the big crew window */}
      <rect x={win.x - 4} y={win.y - 4} width={win.w + 8} height={win.h + 8} rx="17" fill={GOLD} stroke={GOLD_D} strokeWidth="2" />
      {team.photo ? (
        <g clipPath={`url(#${id}-w)`}>
          <rect x={win.x} y={win.y} width={win.w} height={win.h} fill="#FFE9A8" />
          <image href={team.photo} x={win.x} y={win.y} width={win.w} height={win.h} preserveAspectRatio="xMidYMid slice" />
          <rect x={win.x} y={win.y} width={win.w} height={win.h} fill="url(#mt-pane)" />
        </g>
      ) : (
        <g clipPath={`url(#${id}-w)`}>
          <rect x={win.x} y={win.y} width={win.w} height={win.h} fill={`url(#${id}-glow)`} className="mt-glow" />
          <path d={`M${win.x} ${win.y} q24 50 6 ${win.h} H${win.x}Z M${win.x + win.w} ${win.y} q-24 50 -6 ${win.h} H${win.x + win.w}Z`} fill="#B0123F" opacity=".85" />
          <path d={`M${CAR_W / 2} ${win.y + 40} l4 10 11 1 -8 7 3 11 -10 -6 -10 6 3 -11 -8 -7 11 -1z`} fill="#FFF6E0" opacity=".9" />
        </g>
      )}
      <rect x={win.x} y={win.y} width={win.w} height={win.h} rx="14" fill="none" stroke="#FFF6E0" strokeWidth="2" opacity=".6" />
      {/* name plaque */}
      <rect x="10" y="174" width={CAR_W - 20} height="22" rx="6" fill="#FFF6E0" stroke={GOLD} strokeWidth="2" />
      <text x={CAR_W / 2} y="190.5" textAnchor="middle" className="mt-name"
        {...(long ? { textLength: CAR_W - 32, lengthAdjust: 'spacingAndGlyphs' } : {})}>{name}</text>
      {role && (
        <g transform={`translate(${CAR_W / 2} ${last ? -20 : -8})`}>
          <rect x="-50" y="-15" width="100" height="24" rx="12" fill={role === 'Conductor' ? GOLD : '#FFF6E0'} stroke="#3A1A2A" strokeWidth="1.5" />
          <text y="2.5" textAnchor="middle" className="mt-role">{role === 'Conductor' ? '★ Conductor' : 'Caboose'}</text>
        </g>
      )}
      {pts != null && (
        <g transform={`translate(${CAR_W - 10} 54)`}>
          <circle r="16" fill="#FFF6E0" stroke={GOLD} strokeWidth="3" />
          <text y="5.5" textAnchor="middle" className="mt-pts">{pts}</text>
        </g>
      )}
      <rect x="8" y="196" width={CAR_W - 16} height="10" rx="3" fill="#3A1A2A" />
      <Wheel x={36} y={212} />
      <Wheel x={CAR_W - 36} y={212} />
      {[[18, 120, .5, .3], [CAR_W - 14, 112, .6, 1.2], [CAR_W / 2, 64, .45, .7]].map(([sx, sy, s, d], k) => <Sparkle key={k} x={sx} y={sy} s={s} d={d + idx * 0.37} />)}
    </g></g>
  )
}

export function trainWidth(n) { return ENG_W + GAP + n * (CAR_W + GAP) + 10 }

export default function MagicTrain({ teams, sum, rolling = true, rails = true }) {
  const n = teams.length
  const W = trainWidth(n)
  return (
    <div className={`magic-train${rolling ? ' rolling' : ''}`}>
      <svg viewBox={`-8 -64 ${W + 16} ${H + 68}`} role="img" aria-label={`The Christmas train with ${n} cars: ${teams.map(t => t.name).join(', ')}`}>
        <defs>
          <linearGradient id="mt-pane" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".28" /><stop offset=".35" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#FFD36B" stopOpacity=".12" /></linearGradient>
          <radialGradient id="mt-aura" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#FFE9A8" stopOpacity=".55" /><stop offset="1" stopColor="#FFE9A8" stopOpacity="0" /></radialGradient>
        </defs>
        <ellipse cx={W / 2} cy={H - 22} rx={W / 2 + 10} ry="30" fill="url(#mt-aura)" className="mt-twinkle" />
        {rails && <g className="mt-rails">
          <rect x="-8" y={H - 18} width={W + 16} height="6" fill="#6B4A3A" />
          {Array.from({ length: Math.ceil(W / 26) + 1 }, (_, i) => <rect key={i} x={i * 26 - 8} y={H - 13} width="14" height="6" fill="#4A2E22" />)}
        </g>}
        <g className="mt-body">
          <Engine />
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
