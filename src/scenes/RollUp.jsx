import { useEffect } from 'react'
import MagicTrain from '../components/MagicTrain.jsx'
import { STANDS } from '../components/HostStand.jsx'
import { trainWidth } from '../lib/trainSize.js'
import { RIDE_MS, HELLO_MS, WELCOME, arrivalPart, welcomeTimes, readyAt } from '../lib/arrival.js'
import { startedBy } from '../lib/pace.js'
import { hostSay, hushHost } from '../lib/hostVoice.js'
import { Arrive } from './Stage.jsx'
import { loadEntrance } from './Entrance.jsx'
import './rollup.css'

const art = name => `${import.meta.env.BASE_URL}art/${name}.jpg`
// These paintings have no train of their own, so the teams' train is drawn pulling in.
const NO_TRAIN = ['snowball', 'mailbox', 'northpole']
const outside = id => art(`stops/${id === 'express' ? 'express-3' : id + '-1'}`)

// A stop whose questions aren't played in a painted set, but that has a room to walk into.
const INSIDE = { snowball: 'snowball-in' }

// The train rolling up to a stop (lib/arrival.js has the times). `set` is the painting the
// round is played in. A stop without one stays outside. `children` is the sweet shop's own
// arrival. `wait` holds
// everyone on the platform, for the screens that have no stop to walk into.
export default function RollUp({ stop, set, t, teams, game, wait, children }) {
  const id = stop.id
  const part = arrivalPart(id, t)
  useEffect(() => { loadEntrance(id) }, [id]) // while the train is still on its way
  const ready = id !== 'jar' && t >= readyAt(id)
  if (part === 'ride') return <Ride stop={stop} teams={teams} game={game} />
  if (part === 'hello' || wait) return (
    <div className="scene-set roll-up">
      <div className={`stage pull-in ${NO_TRAIN.includes(id) ? 'plain' : ''}`}><img src={outside(id)} alt="" /></div>
      {NO_TRAIN.includes(id)
        ? <Track><Train teams={teams} game={game} className="stopping" /></Track>
        : <div className="steam" aria-hidden="true">{[0, 1, 2, 3, 4, 5].map(i => <i key={i} style={{ '--i': i }} />)}</div>}
      <Welcome id={id} t={t} ready={ready} />
    </div>
  )
  const inside = set ?? INSIDE[id]
  if (inside) return (
    <div className={`walk-in into-${id}`}>
      <Arrive stop={stop} set={inside} note={id === 'snowball' && game.settings?.bet !== false && <strong> Place your bet on your phones now!</strong>} />
      <div className={`crier-box at-${id}`}>{ready && <Ready />}{STANDS[id]()}</div>
    </div>
  )
  if (id === 'jar') return children // the sweet shop has its own way in
  return (
    <div className="scene-set roll-up walk-in">
      <div className="stage"><img src={outside(id)} alt="" /></div>
      <p className="arrive-rules">{stop.what}</p>
      <div className={`crier-box at-${id}`}>{ready && <Ready />}{STANDS[id]()}</div>
    </div>
  )
}
const Ready = () => <div className="crier-bubble ready">Ready to begin?</div>

export const Train = ({ teams, game, className, ...more }) => (
  <div className={`roll-train ${className}`} style={{ width: `${(trainWidth(teams.length) / trainWidth(Math.max(teams.length, 4))) * 92}%` }}>
    <MagicTrain teams={teams} rails={false} game={game} {...more} />
  </div>
)
export const Track = ({ children }) => <div className="roll-track"><i className="rail-bed" />{children}<i className="snow-bank" /></div>

export function Ride({ stop, teams, game, kicker = `Next stop: ${stop.place}`, labels }) {
  return (
    <div className="scene-set roll-up ride">
      <img className="ride-village" src={art('village')} alt="" />
      <Track><Train teams={teams} game={game} className="passing" labels={labels} /></Track>
      <div className="arrive-title"><span>{kicker}</span><strong>{stop.name}</strong></div>
    </div>
  )
}

// The stop's character comes out to meet the train.
function Welcome({ id, t, ready }) {
  const lines = WELCOME[id]
  const speak = t >= RIDE_MS + HELLO_MS
  useEffect(() => { if (speak) for (const [who, line] of lines) hostSay(who, line, 'queue') }, [speak]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => hushHost(), [])
  const now = lines[startedBy(welcomeTimes(id).starts, t) - 1]
  return (
    <div className={`crier-box meeting at-${id}`}>
      {ready ? <Ready /> : now && <div className={`crier-bubble by-${now[0]}`} key={now[1]}>{now[1].replaceAll('♪', '').trim()}</div>}
      {STANDS[id]()}
    </div>
  )
}
