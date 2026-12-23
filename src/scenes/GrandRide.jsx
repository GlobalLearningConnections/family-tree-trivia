// The grand train ride that opens the night. lib/grandRide.js has the story and the times.
import { useEffect, useMemo, useRef, useState } from 'react'
import Character from '../components/Character.jsx'
import { Said } from '../components/Captions.jsx'
import Orion3d from '../components/Orion3d.jsx'
import FatherChristmas from '../components/FatherChristmas.jsx'
import GoldPlay from '../opening/GoldPlay.jsx'
import { Train, Track } from './RollUp.jsx'
import { useStory } from './StoryTime.jsx'
import { STOPS } from '../lib/challenges.js'
import { HOSTS, ORION } from '../lib/hosts.js'
import { hostSay, playLine, hushHost } from '../lib/hostVoice.js'
import { duckFor } from '../lib/voice.js'
import { canDrive, setLive, now as clockNow } from '../lib/store.js'
import { watching } from '../lib/watch.js'
import { aboard } from '../lib/opening.js'
import { namesClip } from '../lib/rideVoices.js'
import { FATHER, RULES, BOARD_AT, PULL_AT, TOUR_AT, TOUR_MS, COLD_AT, GATES_AT, HELLO_AT, REVEAL_AT, NAMES_AT, LEAVE_AT, TRAIN_AT, rideAt, rollOf, startRoll, nameTimes, startRules } from '../lib/grandRide.js'
import './grandride.css'

const BASE = import.meta.env.BASE_URL
const ride = name => `${BASE}art/ride/${name}`
export const GATES = ride('gates.jpg')
const STREET = [1400, 1400, 1400, 735] // the tiles, in pixels, 720 tall
const LONG = STREET.reduce((a, b) => a + b)
const vh = px => `${(px / 7.2).toFixed(2)}vh`
// Who waves outside each shop: where they stand along the street, and how tall they are (vh).
const WAVERS = [['mailbox', 60, 31], ['letters', 400, 30], ['jar', 850, 33], ['lightup', 1500, 33], ['portraits', 2010, 32], ['globe', 2550, 32], ['tales', 3080, 34], ['carols', 3700, 33], ['trim', 4170, 30], ['snowball', 4640, 24]]
const FRAMES = { mailbox: [264, 403], letters: [296, 352], jar: [274, 408], lightup: [332, 408], portraits: [293, 386], globe: [303, 356], tales: [310, 415], carols: [298, 393], trim: [295, 338], snowball: [352, 245] }
const SHOPS = { letters: [0, 545], jar: [455, 580], lightup: [945, 760], portraits: [1615, 590], globe: [2115, 580], tales: [2605, 640], carols: [3155, 680], trim: [3745, 580], snowball: [4235, 700] }

// Fetched while everyone is still getting on the train.
const kept = []
export function packRide() {
  if (kept.length) return
  for (const src of [GATES, ride('driver.png'), ...STREET.map((_, i) => ride(`street-${i + 1}.jpg`)), ...WAVERS.map(([id]) => ride(`wave-${id}.webp`))]) { const i = new Image(); i.src = src; kept.push(i) }
  for (const src of [...Object.values(FATHER).map(f => f.src), RULES.src, WIND]) fetch(src).catch(() => {})
}
const WIND = `${BASE}sound/north-wind.mp3`

// Does something once, when its moment comes. A refresh doesn't do it again if it's long over.
function useMoment(on, t, at, fn, late = 2500) {
  const due = on && t >= at && t < at + late, done = useRef(false)
  useEffect(() => { if (due && !done.current) { done.current = true; fn() } }, [due]) // eslint-disable-line react-hooks/exhaustive-deps
}

export default function GrandRide({ data, now, voice }) {
  const { live, game } = data, { part, t: since, cold } = rideAt(data, now), t = now - live.at
  const first = aboard(data), teams = first.length ? first : data.teams
  const train = { teams, game, driver: true, labels: false }
  const say = key => voice && hostSay('express', ORION[key], 'now')
  const father = key => voice && playLine('father', FATHER[key].text, FATHER[key].src)
  useEffect(() => () => hushHost(), [])
  const [late] = useState(-t) // the moving pictures started this long ago
  const before = !live.rulesAt
  useMoment(before, t, 600, () => say('allaboard'))
  useMoment(before, t, TOUR_AT + 1500, () => say('wave'))
  useMoment(before, t, GATES_AT + 3200, () => say('gates'))
  useMoment(before, t, COLD_AT, () => voice && !watching && wind())
  useMoment(before, t, HELLO_AT, () => father('hello'))
  useMoment(before, t, REVEAL_AT, () => father('reveal'))
  useMoment(part === 'ready', since, 0, () => father('ready'), 6000)

  if (part === 'depart') return (
    <div className="scene-set ride-depart" style={{ '--t': `${late}ms` }}>
      <div className="stage"><img src={`${BASE}art/stops/express-2.jpg`} alt="" /></div>
      <Track><Train {...train} driver={t >= BOARD_AT + 500} className="pulling-out" /></Track>
      {t < BOARD_AT + 900 && <div className="ride-orion"><Orion3d><Character who="express" art="orion/orion" className="host-char orion" label={HOSTS.express.name} /></Orion3d></div>}
      {t >= BOARD_AT && <Steam />}
      <Says>{t < PULL_AT ? ORION.allaboard : ''}</Says>
    </div>
  )
  if (part === 'tour') return <Tour t={since} train={train} say={t >= TOUR_AT + 1500 && t < TOUR_AT + 8000 ? ORION.wave : ''} />

  const here = part === 'welcome' || part === 'ready' || part === 'rules'
  return (
    <div className={`scene-set ride-gates${cold || here ? ' cold' : ''}`}>
      <div className="stage"><img src={GATES} alt="" /></div>
      {part === 'gates' && <Track><Train {...train} className="stopping" /></Track>}
      {part === 'leave' && since >= TRAIN_AT - LEAVE_AT && <Track><Train {...train} className="passing" /></Track>}
      <div className="ride-chill" />
      {cold && <div className="ride-flurry" aria-hidden="true">{Array.from({ length: 22 }, (_, i) => <i key={i} style={{ '--i': i, top: `${(i * 37) % 96}%` }} />)}</div>}
      {part === 'gates' && <Says>{t >= GATES_AT + 3200 && !cold ? ORION.gates : ''}</Says>}
      {t >= HELLO_AT && part === 'gates' && <p className="ride-hello">Hello… there.</p>}
      <FatherChristmas scene={GATES} stays={here} side={part !== 'rules'} family={game.family}>
        {part === 'rules' ? <Rules key={live.rulesAt} data={data} t={since} voice={voice} /> : here && <Welcome data={data} t={t} voice={voice} asking={part === 'ready'} />}
      </FatherChristmas>
    </div>
  )
}

const Says = ({ children }) => children ? <p className="story-line ride-line" key={children} style={{ '--len': children.length }}><Said text={children} /></p> : null
const Steam = () => <div className="ride-steam" aria-hidden="true">{[0, 1, 2, 3, 4, 5, 6].map(i => <i key={i} style={{ '--i': i }} />)}</div>

function wind() {
  const a = new Audio(WIND)
  a.volume = 0.7
  duckFor?.(a)
  a.play().catch(() => {})
}

// Past every shop. The train stays in the picture and the village goes by.
function Tour({ t, train, say }) {
  const [late] = useState(-t)
  return (
    <div className="scene-set ride-tour" style={{ '--late': `${late}ms`, '--ms': `${TOUR_MS}ms`, '--long': vh(LONG) }}>
      <div className="street">
        {STREET.map((w, i) => <img key={i} src={ride(`street-${i + 1}.jpg`)} alt="" style={{ width: `calc(${vh(w)} + 1px)` }} />)}
        {STOPS.filter(s => SHOPS[s.id]).map(s => <b key={s.id} style={{ left: vh(SHOPS[s.id][0] + SHOPS[s.id][1] / 2) }}>{s.name}</b>)}
        {WAVERS.map(([id, x, h], i) => <i key={id} className="waver" style={{ '--d': `${-i * 170}ms`, left: vh(x), height: `${h}vh`, width: `${(h * FRAMES[id][0] / FRAMES[id][1]).toFixed(2)}vh`, backgroundImage: `url(${ride(`wave-${id}.webp`)})` }} />)}
      </div>
      <Track><Train {...train} className="touring" /></Track>
      <Says>{say}</Says>
    </div>
  )
}

// The scroll. He says each name as the pen writes it, and the paper rolls up as it fills.
function Welcome({ data, t, voice, asking }) {
  const code = data.game.code, at = clockNow(), drives = canDrive(code, data.game.settings)
  const roll = rollOf(data), { lines, starts, seconds, set } = roll
  // The computer on the TV says how long each recording is, just before he starts.
  const due = t >= NAMES_AT - 700 && !set && !data.live.rulesAt
  useEffect(() => { if (due && drives && !watching) startRoll(data, lines.map(l => (voice && namesClip(l.text)?.seconds) || null)) }, [due]) // eslint-disable-line react-hooks/exhaustive-deps
  const none = !lines.some(l => namesClip(l.text))
  useMoment(voice && set && none && !asking, t, NAMES_AT, () => playLine('father', FATHER.welcome.text, FATHER.welcome.src))
  const k = starts.findLastIndex(s => at >= s)
  const said = useRef(-1)
  useEffect(() => {
    if (k < 0 || !voice || asking || said.current === k) return
    said.current = k
    const clip = namesClip(lines[k].text)
    if (clip && clockNow() - starts[k] < 1500) playLine('father', '', clip.src) // the pen writes his words
  }, [k, voice, asking]) // eslint-disable-line react-hooks/exhaustive-deps
  const key = `${starts[0]}|${seconds.join()}|${lines.map(l => l.text).join()}`
  const ink = useMemo(() => lines.map((l, i) => {
    const times = nameTimes(l, seconds[i], namesClip(l.text)?.pauses)
    return l.names.map((n, j) => ({ ...n, at: starts[i] + times[j] * 1000 - 120, ms: Math.max(380, Math.min(1100, ((times[j + 1] ?? times[j] + 1.2) - times[j]) * 920)) }))
  }), [key]) // eslint-disable-line react-hooks/exhaustive-deps
  const paper = useRef(null), row = useRef(null)
  const [up, setUp] = useState(0)
  const all = ink.flat(), latest = all.findLast(n => at >= n.at)?.id
  // Keeps the name he's writing about two thirds of the way down.
  useEffect(() => {
    const p = paper.current, r = row.current
    if (p && r) setUp(Math.max(0, r.offsetTop + r.offsetHeight - p.parentElement.clientHeight * 0.68))
  }, [latest])
  return (
    <div className={`ride-scroll${asking ? ' asking' : ''}`}>
      <i className="scroll-rod top" />
      <div className="ride-paper"><div ref={paper} style={{ transform: `translateY(${-up}px)` }}>
        <h1>Welcome</h1>
        {lines.map((l, i) => l.memory
          ? <div key={i} className={`ride-memory${k >= i ? ' on' : ''}`}><h2>In loving memory</h2>{ink[i].map(n => <Name key={n.id} n={n} at={at} last={n.id === latest} row={row} />)}</div>
          : <div key={i} className="ride-names">{ink[i].map(n => <Name key={n.id} n={n} at={at} last={n.id === latest} row={row} />)}</div>)}
      </div></div>
      <i className="scroll-rod bottom" />
      {asking && <div className="ride-ready"><p>Are you ready to hear the rules?</p><GoldPlay label={drives ? 'Hear the rules' : 'Waiting for the host'} disabled={!drives} onClick={() => startRules(data)} /></div>}
    </div>
  )
}
function Name({ n, at, last, row }) {
  const on = at >= n.at, writing = on && at < n.at + n.ms + 350
  const long = n.write.length > 13
  return <span ref={last ? row : null} className={`ride-name${on ? ' on' : ''}${long ? ' long' : ''}`} style={{ '--ms': `${Math.round(n.ms)}ms`, '--size': Math.min(1, (long ? 28 : 13) / n.write.length) }}><span>{n.write}</span>{writing && <Quill />}</span>
}
const Quill = () => (
  <svg className="ride-quill" viewBox="0 0 100 140" aria-hidden="true">
    <path d="M4 136 C20 100 28 84 40 66" fill="none" stroke="#6b4a1a" strokeWidth="4" strokeLinecap="round" />
    <path d="M22 98 C10 60 40 14 96 2 C94 50 74 86 34 96 C40 84 58 58 74 34 C52 54 36 74 22 98Z" fill="#fffaf0" stroke="#b98a3a" strokeWidth="2.5" />
    <path d="M44 88 L52 72 M58 76 L66 58 M30 72 L42 66 M40 50 L54 50" stroke="#cdbb95" strokeWidth="2.5" />
    <circle cx="5" cy="135" r="5" fill="#ffd257" />
  </svg>
)

// Only him, and each line with its words lighting up as he says them.
function Rules({ data, t, voice }) {
  // The TV was refreshed while he was talking: he starts the rules again, so nobody misses any.
  useEffect(() => {
    if (t > 2500 && !watching && canDrive(data.game.code, data.game.settings)) setLive(data.game.code, { rulesAt: clockNow() })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const { k, said } = useStory(t, voice, RULES), line = RULES.lines[k]
  return line ? <p key={k} className="story-line ride-rule" style={{ '--len': line.text.length }}>{line.words.map((w, i) => <span key={i} className={i < said - 1 ? 'said' : i === said - 1 ? 'said on' : ''}>{w} </span>)}</p> : null
}
