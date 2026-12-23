import { useEffect, useId } from 'react'
import MagicSign, { Letters } from './MagicSign.jsx'
import { teamArt } from '../lib/challenges.js'
import { HOSTS } from '../lib/hosts.js'
import { duckFor } from '../lib/voice.js'
import { DOOR_AT, signWords } from '../lib/sweetShop.js'

const BASE = import.meta.env.BASE_URL
const PRICES = [['Peppermints', '5¢'], ['Candy Canes', '10¢'], ['Gumdrops', '2¢'], ['Lollipops', '12¢'], ['Sugarplums', '6¢'], ['Toffee Bells', '8¢']]

// Peppermint Predictions, played inside the painted sweet shop: the price sign turns into
// the question, the clock is a peppermint, and every team is a candy jar on the counter.
export default function SweetShop({ q, teams, answers, points, left, turned, reveal, game, children }) {
  const { kicker, text } = signWords(q)
  const best = points ? Math.max(...Object.values(points)) : 0
  const magic = turned && !reveal && !q.remembering
  return (
    <div className="shop">
      <div className="shop-camera">
        <Room />
        {reveal && !q.remembering && <Shower />}
        <Sign text={text}>
          <MagicSign key={q.id} turned={turned} kicker={kicker} text={text} answer={reveal ? Number(q.answer).toLocaleString('en-US', { useGrouping: Math.abs(q.answer) >= 10000 }) : null}
            before={<Prices />} />
          {!reveal && <PeppermintClock left={left} total={q.seconds} />}
        </Sign>
        {magic && <Sparks key={q.id} />}
        <div className={`jars ${teams.length > 5 ? 'many' : ''}`} style={{ '--n': teams.length, '--room': teams.length > 5 ? 1.95 : 1 }}>
          {teams.map((t, i) => {
            const a = answers[t.id]
            return <TeamJar key={t.id} team={t} i={i} art={teamArt(t, game)} answer={a} reveal={reveal} points={points?.[t.id] ?? 0} won={reveal && points[t.id] > 0 && points[t.id] === best} />
          })}
        </div>
        {children}
      </div>
    </div>
  )
}

const Room = () => (
  <div className="shop-room" style={{ backgroundImage: `url(${BASE}art/stops/jar-2.jpg)` }}>
    <i className="lamp" style={{ left: '31.2%', top: '20.5%' }} /><i className="lamp two" style={{ left: '80.7%', top: '20.5%' }} />
  </div>
)
const Prices = () => <div className="prices">{PRICES.map(([name, cost]) => <div key={name}><Letters text={name} /><i className="ms-dots" /><b><Letters text={cost} /></b></div>)}</div>

// The sign is only as big as its question needs, so the painted shop is what you see.
const Sign = ({ text, children }) => (
  <div className={`shop-sign ${text.length <= 55 ? '' : text.length <= 110 ? 'medium' : 'long'}`}>
    <i className="chain" style={{ left: '16%' }} /><i className="chain" style={{ left: '84%' }} />
    <img src={`${BASE}art/set/price-sign.webp`} alt="" />
    <div className="shop-name">{HOSTS.jar.short}’s Sweet Prices</div>
    {children}
  </div>
)

// Arriving, once, when the round opens: up to the shop, in through the door, a look around,
// there's Miss Puff, and she walks us over to her sign. It ends on exactly the picture the
// first question starts from. The moves themselves are timed in shop.css.
export function ShopArrival({ stop, q, t, children }) {
  const opening = t >= DOOR_AT && t < DOOR_AT + 2000
  useEffect(() => {
    if (!opening) return
    const bell = new Audio(`${BASE}sound/shop-bell.mp3`)
    bell.volume = 0.5
    duckFor(bell)
    bell.play().catch(() => {})
  }, [opening])
  return (
    <div className="shop arriving">
      <div className="shop-through">
        <div className="shop-camera">
          <Room />
          <Sign text={q ? signWords(q).text : ''}><div className="magic-sign"><Prices /></div></Sign>
          {children}
        </div>
      </div>
      <div className="shop-front">
        <img className="shop-door" src={`${BASE}art/set/sweet-shop-door.webp`} alt="" />
        <img className="shop-wall" src={`${BASE}art/set/sweet-shop-front.webp`} alt="" />
        <div className="snow" />
      </div>
      <div className="shop-glow" />
      <div className="shop-title"><span>Next stop: {stop.place}</span><strong>{stop.name}</strong></div>
      <p className="shop-rules">{stop.what}</p>
    </div>
  )
}

const COLOURS = ['#E5283A', '#FF8F2E', '#FFC94A', '#2E9E4F', '#22B8E0', '#FF4FB4', '#8E4FC9']
function Sweet({ x, y, r, n }) {
  const mint = n % 3 === 0
  return (
    <g transform={`translate(${x} ${y}) rotate(${(n * 53) % 360})`}>
      <circle r={r} fill={mint ? '#FFF6EC' : COLOURS[n % COLOURS.length]} stroke="#3A1410" strokeWidth=".9" />
      {mint && [0, 120, 240].map(a => <path key={a} transform={`rotate(${a})`} d={`M0 0Q${r * 0.7} ${-r * 0.2} ${r * 0.85} ${-r * 0.5}A${r} ${r} 0 0 1 ${r * 0.72} ${r * 0.62}Q${r * 0.5} ${r * 0.2} 0 0`} fill="#D9202F" />)}
      <ellipse cx={-r * 0.3} cy={-r * 0.4} rx={r * 0.32} ry={r * 0.18} fill="#fff" opacity=".75" transform={`rotate(${-(n * 53) % 360})`} />
    </g>
  )
}

// Where the sweets lie in a jar, from the bottom up.
const PILE = [[22, 101], [36, 104], [50, 105], [64, 104], [78, 101], [29, 91], [43, 93], [57, 93], [71, 91], [17, 88], [83, 88], [22, 77], [36, 80], [50, 82], [64, 80], [78, 77], [15, 65], [29, 67], [43, 70], [57, 70], [71, 67], [85, 65], [22, 54], [36, 56], [50, 58], [64, 56], [78, 54], [29, 45], [43, 46], [57, 46], [71, 45]]

// One team's jar. A few sweets while they haven't answered, more once they have a guess,
// and full with the lid on when they lock in. The label turns over to show their guess.
function TeamJar({ team, i, art, answer, reveal, points, won }) {
  const id = useId()
  const locked = !!answer?.locked, guess = answer?.value
  const has = guess !== undefined && guess !== ''
  const full = locked ? PILE.length : has ? 11 : 4
  const name = team.name.replace(/^The /, '')
  const shown = has ? String(guess) : '—'
  return (
    <div className={`jar ${locked ? 'locked' : has ? 'thinking' : ''} ${reveal ? 'told' : ''} ${won ? 'won' : ''}`} style={{ '--team': team.colour, '--i': i }}
      role="img" aria-label={`${team.name}: ${reveal ? `guessed ${shown}${points > 0 ? ', and scored' : ''}` : locked ? 'locked in' : has ? 'thinking' : 'no guess yet'}`}>
      <div className="jar-glass">
        <svg viewBox="0 0 100 124" aria-hidden="true">
          <defs>
            <linearGradient id={`${id}g`}><stop offset="0" stopColor="#fff" stopOpacity=".5" /><stop offset=".18" stopColor="#DDF4FF" stopOpacity=".12" /><stop offset=".8" stopColor="#FFE2B0" stopOpacity=".1" /><stop offset="1" stopColor="#fff" stopOpacity=".4" /></linearGradient>
            <clipPath id={`${id}c`}><path d="M22 30H78C92 36 95 48 95 62V98C95 110 88 114 78 114H22C12 114 5 110 5 98V62C5 48 8 36 22 30Z" /></clipPath>
          </defs>
          <ellipse cx="50" cy="116" rx="50" ry="6" fill="#2A0E04" opacity=".5" />
          <path d="M22 30H78C92 36 95 48 95 62V98C95 110 88 114 78 114H22C12 114 5 110 5 98V62C5 48 8 36 22 30Z" fill="#5B2A17" opacity=".45" />
          <g clipPath={`url(#${id}c)`}>
            {PILE.map(([x, y], k) => <g key={k} className={`sweet ${k < full ? 'in' : ''}`} style={{ '--k': k }}><Sweet x={x} y={y} r={8.6} n={k + i * 5} /></g>)}
          </g>
          <path d="M22 30H78C92 36 95 48 95 62V98C95 110 88 114 78 114H22C12 114 5 110 5 98V62C5 48 8 36 22 30Z" fill={`url(#${id}g)`} stroke="#3A1A12" strokeWidth="2.4" />
          <path d="M14 54C14 44 20 39 26 37" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".8" />
          <path d="M20 24H80V32H20Z" fill={team.colour} stroke="#3A1A12" strokeWidth="2" />
          <g className="lid"><path d="M17 24C17 12 34 10 50 10S83 12 83 24Z" fill="#E9F3F5" stroke="#3A1A12" strokeWidth="2.4" /><path d="M26 19C32 14 40 13 48 13" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" /><circle cx="50" cy="7" r="5.5" fill="#F4D27A" stroke="#3A1A12" strokeWidth="2" /></g>
        </svg>
        <span className="jar-label"><img src={art} alt="" /></span>
        <span className="jar-guess" style={{ fontSize: `${Math.min(1, 3.6 / Math.max(1, shown.length))}em` }}><b>{shown}</b></span>
        {reveal && points > 0 && <span className="jar-points">★</span>}
      </div>
      <span className={`jar-name ${name.length > 18 ? 'wordy' : ''}`} style={{ '--long': name.length > 18 ? Math.ceil(name.length * 0.62) : name.length }}>{name}</span>
    </div>
  )
}

function PeppermintClock({ left, total }) {
  const pct = total ? Math.min(1, left / total) : 0
  return (
    <div className={`mint-clock ${left <= 5 ? 'hurry' : ''}`} aria-label={`${left} seconds left`}>
      <svg viewBox="-60 -60 120 120" aria-hidden="true">
        <circle r="56" fill="#2B1206" /><circle r="50" fill="none" stroke="#5E3216" strokeWidth="8" />
        <circle r="50" fill="none" stroke="#FFC94A" strokeWidth="8" strokeDasharray={`${pct * 314.2} 315`} transform="rotate(-90)" className="mint-ring" />
        <circle r="45" fill="#FFF6EC" />
        <g className="mint-swirl">{[0, 60, 120, 180, 240, 300].map(a => <path key={a} transform={`rotate(${a})`} d="M0 0Q24 -4 38 -24A45 45 0 0 1 45 0Q26 8 0 0" fill="#D9202F" />)}</g>
        <circle r="28" fill="#FFF6EC" stroke="#3A1410" strokeWidth="2" />
      </svg>
      <span>{left}</span>
    </div>
  )
}

// The magic flies from Miss Puff to the sign.
function Sparks() {
  return (
    <div className="sparks" aria-hidden="true">
      {Array.from({ length: 44 }, (_, i) => <i key={i} style={{ '--x': `${8 + ((i * 37) % 50)}vw`, '--y': `${14 + ((i * 23) % 32)}vh`, '--d': `${(i * 41) % 1500}ms`, '--s': `${1.1 + (i % 4) * 0.6}vw` }} />)}
    </div>
  )
}

function Shower() {
  return (
    <div className="candy-shower" aria-hidden="true">
      {Array.from({ length: 40 }, (_, i) => (
        <span key={i} style={{ left: `${(i * 37) % 100}%`, width: `${2.2 + (i % 4) * 0.7}vw`, animationDelay: `${0.5 + (i % 12) * 0.18}s`, animationDuration: `${2.4 + (i % 5) * 0.35}s` }}>
          <svg viewBox="-10 -10 20 20" style={{ display: 'block' }}><Sweet x={0} y={0} r={9} n={i} /></svg>
        </span>
      ))}
    </div>
  )
}
