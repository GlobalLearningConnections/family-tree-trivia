// The magical Christmas train: a painted engine plus one painted carriage per team, so it
// always has exactly the right number of cars. Cars follow the order given: first =
// Conductor (right behind the engine), last = Caboose. Each car's window shows the crew
// photo the captain sent, or the team's painted picture until the photo arrives.
import { teamArt } from '../lib/challenges.js'
import { trainRole } from '../lib/score.js'
import { CAR_W, ENG_W, GAP, trainWidth } from '../lib/trainSize.js'

const ART = `${import.meta.env.BASE_URL}art/train/`
const BASE = 200 // where the wheels meet the rails
// The painted pieces, at CAR_W wide. win = the window cut out of each painting. The windows
// are 4:3, the shape of a landscape phone photo, so crew photos fit without cropping.
const PIECES = {
  car: { src: 'car-tall.png', h: CAR_W * 515 / 720, win: [190.5, 108.6, 338.6, 254.5].map(v => v * CAR_W / 720) },
  caboose: { src: 'caboose-tall.png', h: CAR_W * 535 / 720, win: [225.0, 174.8, 270.0, 202.8].map(v => v * CAR_W / 720) },
}
const ENG_H = ENG_W * 436 / 720
const DRIVER = [505 / 720, 82 / 720, 208 / 720] // left, top and width, on the engine painting

const Sparkle = ({ x, y, s = 1, d = 0, c = '#FFF6C8' }) => (
  <path className="mt-spark" style={{ animationDelay: `${d}s` }} transform={`translate(${x} ${y}) scale(${s})`}
    d="M0 -10 C1.5 -2 2 -1.5 10 0 C2 1.5 1.5 2 0 10 C-1.5 2 -2 1.5 -10 0 C-2 -1.5 -1.5 -2 0 -10Z" fill={c} />
)

function Engine({ driver }) {
  const top = BASE - ENG_H
  return (
    <g>
      <g className="mt-trail">
        {[[46, top - 6, .8, 0], [78, top - 22, .55, .4], [120, top - 30, .7, .9], [168, top - 26, .45, 1.3], [215, top - 36, .6, .2], [265, top - 30, .45, 1.1]].map(([x, y, s, d], i) => <Sparkle key={i} x={x} y={y} s={s} d={d} />)}
      </g>
      <circle cx={ENG_W * 0.06} cy={top + ENG_H * 0.36} r="16" fill="#FFE9A8" opacity=".55" className="mt-twinkle" />
      <image href={`${ART}engine.png`} x="0" y={top} width={ENG_W} height={ENG_H} />
      {/* Conductor Orion, looking out of the cab */}
      {driver && <image className="mt-driver" href={`${import.meta.env.BASE_URL}art/ride/driver.png`} x={ENG_W * DRIVER[0]} y={top + ENG_W * DRIVER[1]} width={ENG_W * DRIVER[2]} height={ENG_W * DRIVER[2] * 335 / 430} />}
    </g>
  )
}

function Car({ team, x, idx, role, last, pts, game }) {
  const p = last ? PIECES.caboose : PIECES.car
  const top = BASE - p.h
  const [wx, wy, ww, wh] = p.win
  const id = `mt-${idx}`
  const pic = team.waiting ? null : team.photo || teamArt(team, game)
  const name = team.name || ''
  const long = name.length > 15
  return (
    <g transform={`translate(${x} 0)`} className={team.waiting ? 'mt-wait' : 'mt-on'}><g className="mt-car" style={{ animationDelay: `${idx * 0.12}s` }}>
      <defs><clipPath id={`${id}-w`}><rect x={wx - 2} y={top + wy - 2} width={ww + 4} height={wh + 4} rx="6" /></clipPath></defs>
      {/* the window: crew photo, or the team's painted picture until it arrives */}
      <g clipPath={`url(#${id}-w)`}>
        <rect x={wx - 2} y={top + wy - 2} width={ww + 4} height={wh + 4} fill={pic ? 'url(#mt-warm)' : '#1a1030'} className={pic ? 'mt-glow' : undefined} />
        {pic && <image href={pic} x={wx - 2} y={top + wy - 2} width={ww + 4} height={wh + 4} preserveAspectRatio={team.photo ? "xMidYMid slice" : "xMidYMax meet"} />}
        <rect x={wx - 2} y={top + wy - 2} width={ww + 4} height={wh + 4} fill="url(#mt-pane)" />
      </g>
      <image href={`${ART}${p.src}`} x="0" y={top} width={CAR_W} height={p.h} />
      {/* name board above the roof, in the team's colour */}
      <g transform={`translate(${CAR_W / 2} ${top - 16})`}>
        <rect x={-CAR_W / 2 + 14} y="-13" width={CAR_W - 28} height="26" rx="8" fill={team.colour || '#B0123F'} stroke="#F2C14E" strokeWidth="2.5" />
        <text y="6" textAnchor="middle" className="mt-name" {...(long ? { textLength: CAR_W - 44, lengthAdjust: 'spacingAndGlyphs' } : {})}>{name}</text>
      </g>
      {role && (
        <g transform={`translate(${CAR_W / 2} ${top - 42})`}>
          <rect x="-46" y="-10" width="92" height="20" rx="10" fill="#FFF6E0" stroke="#F2C14E" strokeWidth="2" />
          <text y="5" textAnchor="middle" className="mt-role">{role === 'Conductor' ? '★ Conductor' : 'Caboose'}</text>
        </g>
      )}
      {pts != null && (
        <g transform={`translate(${CAR_W - 12} ${top - 30})`}>
          <circle r="15" fill="#FFF6E0" stroke="#F2C14E" strokeWidth="2.5" />
          <text y="5.5" textAnchor="middle" className="mt-pts">{pts}</text>
        </g>
      )}
      {[[14, top + 20, .45, .3], [CAR_W - 10, top + 30, .5, 1.2]].map(([sx, sy, s, d], k) => <Sparkle key={k} x={sx} y={sy} s={s} d={d + idx * 0.37} />)}
    </g></g>
  )
}



// `sum` only says who is the Conductor. `scores` shows everyone's points, which stay secret
// until the Golden Key.
export default function MagicTrain({ teams, sum, scores, rolling = true, rails = true, labels = true, driver, game }) {
  const n = teams.length
  const W = trainWidth(n)
  return (
    <div className={`magic-train${rolling ? ' rolling' : ''}`}>
      <svg viewBox={`-8 -10 ${W + 16} ${BASE + 22}`} role="img" aria-label={`The Christmas train with ${n} cars: ${teams.map(t => t.name).join(', ')}`}>
        <defs>
          <linearGradient id="mt-pane" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".22" /><stop offset=".35" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#FFD36B" stopOpacity=".1" /></linearGradient>
          <radialGradient id="mt-warm" cx=".5" cy=".55" r=".7"><stop offset="0" stopColor="#FFF1B8" /><stop offset=".6" stopColor="#FFC94A" /><stop offset="1" stopColor="#E0902A" /></radialGradient>
          <radialGradient id="mt-aura" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#FFE9A8" stopOpacity=".5" /><stop offset="1" stopColor="#FFE9A8" stopOpacity="0" /></radialGradient>
        </defs>
        <ellipse cx={W / 2} cy={BASE - 4} rx={W / 2 + 10} ry="22" fill="url(#mt-aura)" className="mt-twinkle" />
        {rails && <g className="mt-rails">
          <rect x="-8" y={BASE - 2} width={W + 16} height="5" fill="#6B4A3A" />
          {Array.from({ length: Math.ceil(W / 22) + 1 }, (_, i) => <rect key={i} x={i * 22 - 8} y={BASE + 2} width="12" height="5" fill="#4A2E22" />)}
        </g>}
        <g className="mt-body">
          <Engine driver={driver} />
          {teams.map((t, i) => (
            <Car game={game} key={t.id ?? i} idx={i} x={ENG_W + GAP + i * (CAR_W + GAP)} team={t}
              role={!labels || t.waiting ? null : sum ? trainRole(sum, teams, i) : n > 1 && i === 0 ? 'Conductor' : n > 1 && i === n - 1 ? 'Caboose' : null}
              last={n > 1 && i === n - 1} pts={scores ? (scores[t.id] ?? 0) : null} />
          ))}
        </g>
      </svg>
    </div>
  )
}
