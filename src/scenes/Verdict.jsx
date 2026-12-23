import { useEffect } from 'react'
import { PIP_THINK, HOSTS } from '../lib/hosts.js'
import { hostSay, hushHost } from '../lib/hostVoice.js'
import { startedBy } from '../lib/pace.js'
import { isIn, THINK_AT, GATHER_MS } from '../lib/finale.js'
import { STANDS } from '../components/HostStand.jsx'
import { stillOf } from '../lib/puppets.js'
import { Fit } from './Stage.jsx'
import { Place, Title } from './Place.jsx'

// The scrolls the teams dropped in the mailbox, and Pip deciding who saved Christmas. Nothing
// here says how many points anybody has, or who is ahead: the teams stay in the same order
// and the light on them wanders about.

// One gold scroll for every team.
export function ScrollBoard({ teams, live, lit, note }) {
  return (
    <div className="tallies" style={{ '--cols': Math.min(5, Math.ceil(teams.length / 2)) }}>
      {teams.map((team, i) => {
        const here = !live || isIn(live, team)
        return (
          <div key={team.id} className={`tally ${here ? 'in' : ''} ${lit === i ? 'lit' : ''}`} style={{ '--i': i, '--team': team.colour }}>
            <Fit max={0.019} className="tally-name">{team.name}</Fit>
            {note && <span>{here ? '✓ In the mailbox' : 'Adding it up…'}</span>}
          </div>
        )
      })}
    </div>
  )
}

const STEP_MS = 620
const wander = (t, n) => { const k = Math.floor(t / STEP_MS); return (k * k * 3 + k * 7) % n }

export function Verdict({ data, t }) {
  const said = startedBy(THINK_AT, t) - 1
  const gathered = t >= GATHER_MS
  useEffect(() => { if (said >= 0 && !gathered) hostSay('pip', PIP_THINK[said], 'queue') }, [said]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => hushHost(), [])
  return (
    <Place painting="mailbox-1" className={`deciding ${gathered ? 'gathered' : ''} ${data.teams.length > 8 ? 'many' : ''}`}>
      <div className="dusk" />
      <Title>{gathered ? 'Who saved Christmas?' : 'Pip is deciding…'}</Title>
      <ScrollBoard teams={data.teams} lit={gathered ? -1 : wander(t, data.teams.length)} />
      <Crowd pip={false} run hidden={!gathered} />
      <div className="crier-box thinker">
        {said >= 0 && !gathered && <div className="crier-bubble" key={said}>{PIP_THINK[said]}</div>}
        {STANDS.mailbox()}
      </div>
    </Place>
  )
}

const BASE = `${import.meta.env.BASE_URL}art/`
// Everyone in the village, by where they stand: [picture, name, height, share of the row].
const LEFT = [['wick/wick', HOSTS.lightup, 1], ['bristle/bristle', HOSTS.trim, 0.74], ['hoot/hoot', HOSTS.letters, 0.76], ['crier/crier', HOSTS.tales, 1], ['tilly/tilly', HOSTS.globe, 0.72], ['orion/orion', HOSTS.express, 1.05]]
const RIGHT = [['elf/pip', HOSTS.mailbox, 0.84], ['puff/puff', HOSTS.jar, 1], ['flipflop/flipflop', HOSTS.snowball, 0.6], ['flashbulb/flashbulb', HOSTS.portraits, 1], ['goose/goose', { name: 'Silly Goose' }, 0.86], ['figgy/figgy', HOSTS.carols, 0.98]]

// They all come running for the news, and stay for the Golden Key. `run` brings them in from
// the sides. `hidden` loads the pictures before they're needed.
export function Crowd({ run, hidden, pip = true }) {
  const side = (who, name) => (
    <div className={`crowd-side ${name}`}>
      {who.filter(([art]) => pip || art !== 'elf/pip').map(([art, { name: who }, tall], i) => <img key={art} src={stillOf(art) ?? `${BASE}${art}-closed.png`} alt={who} style={{ '--i': i, '--tall': tall }} />)}
    </div>
  )
  return <div className={`crowd ${run ? 'run' : ''}`} hidden={hidden}>{side(LEFT, 'left')}{side(RIGHT, 'right')}</div>
}
