import { teamArt } from '../lib/challenges.js'
import { trainOrder, leadersOf } from '../lib/score.js'
import { homeOrder, scrollOf, linesText, pointsText, winnersTitle, NAMED_MS, TOWN_MS, GATES_MS } from '../lib/finale.js'
import { Ride, Track, Train } from './RollUp.jsx'
import { Fit } from './Stage.jsx'
import Confetti from '../components/Confetti.jsx'
import './finale.css'

// The grand finale on the TV, scene by scene (lib/finale.js has the order and the times).
// Everything is an existing painting with a few pieces drawn over it.
const art = name => `${import.meta.env.BASE_URL}art/stops/${name}.jpg`

const Place = ({ painting, className = '', children, after }) => (
  <div className={`scene-set finale ${className}`}>
    <div className="stage"><div className="stage-paint"><img src={art(painting)} alt="" /></div>{children}</div>
    {after}
  </div>
)
const Title = ({ kicker, children, className = '' }) => (
  <div className={`finale-title ${className}`}>{kicker && <span>{kicker}</span>}<strong>{children}</strong></div>
)
const Key = () => (
  <svg className="gold-key" viewBox="0 0 200 90" aria-hidden="true">
    <defs><linearGradient id="gk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFF3B8" /><stop offset=".45" stopColor="#FFC94A" /><stop offset="1" stopColor="#A86A12" /></linearGradient></defs>
    <g fill="none" stroke="url(#gk)" strokeWidth="9"><circle cx="34" cy="28" r="15" /><circle cx="20" cy="52" r="13" /><circle cx="48" cy="56" r="13" /></g>
    <g fill="url(#gk)" stroke="#8A560E" strokeWidth="1"><rect x="56" y="38" width="128" height="10" rx="4" /><rect x="62" y="33" width="8" height="20" rx="3" /><path d="M150 46h9v22h-9zM166 46h12v28h-12v-8h5v-6h-5z" /></g>
    <circle cx="34" cy="28" r="5" fill="#FF4F8B" />
  </svg>
)
const Mascot = ({ team, game, className = '', style }) => <img className={`finale-mascot ${className}`} style={style} src={teamArt(team.name, game)} alt={team.name} />

// The last question is over. Everything waits for the host.
export function Rest() {
  return <div className="finale resting"><Title kicker="That was the very last question!">The scores are sealed…</Title><p className="finale-note">One last ride is waiting</p></div>
}

// The train crosses the village and pulls in to the town square, under the lit tree.
export function TrainHome({ data, t }) {
  const order = homeOrder(data.live, data.teams)
  if (t < TOWN_MS) return <Ride stop={{ name: 'Back to town we go!' }} kicker="All aboard!" teams={order} game={data.game} labels={false} />
  return (
    <Place painting="lightup-3" className="roll-up" after={<><Track><Train teams={order} game={data.game} className="stopping" labels={false} /></Track><Title>Home to the village square</Title></>} />
  )
}

// Every team's scroll flies into the mailbox, which counts its lines.
export function MailboxScene({ data, pip }) {
  const lines = data.teams.map(team => ({ team, n: scrollOf(data, team).count })).sort((a, b) => a.n - b.n || a.team.name.localeCompare(b.team.name))
  return (
    <Place painting="mailbox-1" className={`mailing ${lines.length > 8 ? 'many' : ''}`} after={pip}>
      <Title>The Enchanted Mailbox</Title>
      <div className="slot-glow" style={{ '--n': lines.length }} />
      {lines.map(({ team }, i) => <i key={team.id} className="flying-scroll" style={{ '--i': i, '--team': team.colour }} />)}
      <div className="tallies" style={{ '--cols': Math.min(5, Math.ceil(lines.length / 2)) }}>
        {lines.map(({ team, n }, i) => (
          <div key={team.id} className="tally" style={{ '--i': i, '--team': team.colour }}>
            <Fit max={0.019} className="tally-name">{team.name}</Fit>
            <span>{linesText(n)}</span>
          </div>
        ))}
      </div>
    </Place>
  )
}

// "The Golden Key goes to..." and then the name, with the orchestra.
export function GoldenKey({ data, sum, t }) {
  const winners = leadersOf(sum, data.teams)
  const named = t >= NAMED_MS
  return (
    <Place painting="mailbox-1" className={`keyed ${named ? 'named' : ''}`}>
      <div className="dusk" />
      <div className="rays" />
      <Key />
      <p className="goes-to">The Golden Key goes to…</p>
      {named && <>
        <Fit as="h1" max={0.085} className="key-names" deps={[named]}>{winnersTitle(winners, data.teams)}!</Fit>
        <p className="key-points">{pointsText(sum[winners[0]?.id] ?? 0)}{winners.length > 1 ? ' each' : ''}</p>
        <div className="key-mascots">{winners.length <= 6 && winners.map((w, i) => <Mascot key={w.id} team={w} game={data.game} style={{ '--i': i }} />)}</div>
        <div className="key-rest" style={{ '--n': data.teams.length }}>
          {trainOrder(sum, data.teams).filter(x => !winners.includes(x)).map(x => <span key={x.id} style={{ '--team': x.colour }}>{x.name} <b>{sum[x.id]}</b></span>)}
        </div>
      </>}
    </Place>
  )
}

// The key turns, the gates swing open, and the winners drive everyone through to the castle.
export function Gates({ data, sum, t, pip }) {
  const order = trainOrder(sum, data.teams), winners = leadersOf(sum, data.teams)
  if (t < GATES_MS) return (
    <Place painting="mailbox-1" className="opening" after={pip}>
      <div className="beyond"><img src={art('northpole-1')} alt="" /></div>
      <div className="gate left"><img src={art('mailbox-1')} alt="" /></div>
      <div className="gate right"><img src={art('mailbox-1')} alt="" /></div>
      <div className="gate-box"><img src={art('mailbox-1')} alt="" /></div>
      <Key />
      <div className="whiteout" />
    </Place>
  )
  return (
    <Place painting="northpole-1" className="roll-up arrived" after={<><Track><Train teams={order} sum={sum} game={data.game} className="stopping" /></Track>
      <Title kicker={`${winnersTitle(winners, data.teams)}${winners.length > 3 || winners.length === 1 ? '' : ','}`} className="lead">Conductors, lead the way!</Title></>} />
  )
}

// The party at the North Pole. The confetti goes off as Father Christmas says Christmas is saved.
const SAVED_MS = 5200
export function Party({ data, sum }) {
  const winners = leadersOf(sum, data.teams), all = winners.length === data.teams.length
  const rest = trainOrder(sum, data.teams).filter(x => !winners.includes(x))
  const half = Math.ceil(rest.length / 2)
  const photo = winners.length === 1 && winners[0].photo
  const names = winners.length <= 2 ? winners.flatMap(w => w.members).map(id => data.players.find(p => p.id === id)?.name).filter(Boolean).join(' · ') : ''
  const hop = x => <Mascot key={x.id} team={x} game={data.game} style={{ '--i': data.teams.indexOf(x) }} />
  return (
    <Place painting="northpole-2" className="party" after={<Confetti delay={SAVED_MS} />}>
      <div className="aurora" aria-hidden="true" />
      <Title className="welcome">Welcome to the North Pole!</Title>
      <div className="saved">
        <Fit as="h1" max={0.062} className="saved-title">{all ? 'Everybody' : winnersTitle(winners, data.teams)} saved Christmas!</Fit>
        {names && <p>{names}</p>}
      </div>
      <div className="guests" style={{ '--n': data.teams.length + winners.length }}>
        <div className="side">{rest.slice(0, half).map(hop)}</div>
        <div className="stars">{photo && <figure className="crew-photo"><img src={photo} alt={`${winners[0].name}, the winning crew`} /></figure>}{winners.map(hop)}</div>
        <div className="side">{rest.slice(half).map(hop)}</div>
      </div>
    </Place>
  )
}
