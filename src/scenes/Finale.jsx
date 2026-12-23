import { trainOrder, leadersOf } from '../lib/score.js'
import { homeOrder, isIn, waitingFor, pointsText, winnersTitle, NAMED_MS, POINTS_MS, SCORES_MS, TOWN_MS, GATES_MS, THAW_MS } from '../lib/finale.js'
import { stopArt as art } from '../lib/stopArt.js'
import { Ride, Track, Train } from './RollUp.jsx'
import { Fit } from './Stage.jsx'
import { Place, Title, Mascot } from './Place.jsx'
import { ScrollBoard, Crowd } from './Verdict.jsx'
import Confetti from '../components/Confetti.jsx'
import IceCastle, { Thaw } from '../components/IceCastle.jsx'

// The grand finale on the TV, scene by scene (lib/finale.js has the order and the times).
const Key = () => (
  <svg className="gold-key" viewBox="0 0 200 90" aria-hidden="true">
    <defs><linearGradient id="gk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFF3B8" /><stop offset=".45" stopColor="#FFC94A" /><stop offset="1" stopColor="#A86A12" /></linearGradient></defs>
    <g fill="none" stroke="url(#gk)" strokeWidth="9"><circle cx="34" cy="28" r="15" /><circle cx="20" cy="52" r="13" /><circle cx="48" cy="56" r="13" /></g>
    <g fill="url(#gk)" stroke="#8A560E" strokeWidth="1"><rect x="56" y="38" width="128" height="10" rx="4" /><rect x="62" y="33" width="8" height="20" rx="3" /><path d="M150 46h9v22h-9zM166 46h12v28h-12v-8h5v-6h-5z" /></g>
    <circle cx="34" cy="28" r="5" fill="#FF4F8B" />
  </svg>
)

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

// The teams count their own points, and each scroll flies in as its team drops it.
export function MailboxScene({ data, pip }) {
  const { teams, live } = data
  const all = !waitingFor(data).length
  return (
    <Place painting="mailbox-1" className={`mailing ${teams.length > 8 ? 'many' : ''}`}>
      <Title kicker={all ? null : 'Count your points, then drop in your scroll'}>{all ? 'Every scroll is in!' : 'The Enchanted Mailbox'}</Title>
      <div className="slot-glow" />
      <ScrollBoard teams={teams} live={live} note />
      {teams.map(team => isIn(live, team) && <i key={team.id} className="flying-scroll" style={{ '--team': team.colour }} />)}
      {pip}
    </Place>
  )
}

// "The Golden Key goes to..." and then the name, with the orchestra, in front of the whole
// village. The points come after it: the winners' first, then everybody's.
export function GoldenKey({ data, sum, t }) {
  const winners = leadersOf(sum, data.teams)
  const named = t >= NAMED_MS
  return (
    <Place painting="mailbox-1" className={`keyed ${named ? 'named' : ''}`}>
      <div className="dusk" />
      <div className="rays" />
      <Key />
      <Crowd />
      <p className="goes-to">The Golden Key goes to…</p>
      {named && <>
        <Fit as="h1" max={0.085} className="key-names" deps={[named]}>{winnersTitle(winners, data.teams)}</Fit>
        <p className="key-points"><b>saved Christmas!</b>{t >= POINTS_MS && <span>{pointsText(sum[winners[0]?.id] ?? 0)}{winners.length > 1 ? ' each' : ''}</span>}</p>
        <div className="key-mascots">{winners.length <= 6 && winners.map((w, i) => <Mascot key={w.id} team={w} game={data.game} style={{ '--i': i }} />)}</div>
        {t >= SCORES_MS && <div className="key-rest" style={{ '--n': data.teams.length }}>
          {trainOrder(sum, data.teams).filter(x => !winners.includes(x)).map(x => <span key={x.id} style={{ '--team': x.colour }}>{x.name} <b>{sum[x.id]}</b></span>)}
        </div>}
        <Confetti />
      </>}
    </Place>
  )
}

// The key turns, the gates swing open, and the winners drive everyone through to the castle.
// It's still locked in ice, so the same key opens the big lock and the castle comes free.
export function Gates({ data, sum, t, pip }) {
  const order = trainOrder(sum, data.teams), winners = leadersOf(sum, data.teams)
  if (t < GATES_MS) return (
    <Place painting="mailbox-1" className="opening" after={pip}>
      <div className="beyond"><div><img src={art('northpole-1')} alt="" /><IceCastle className="on-painting" /></div></div>
      <div className="gate left"><img src={art('mailbox-1')} alt="" /></div>
      <div className="gate right"><img src={art('mailbox-1')} alt="" /></div>
      <div className="gate-box"><img src={art('mailbox-1')} alt="" /></div>
      <Key />
      <div className="whiteout" />
    </Place>
  )
  const free = t >= GATES_MS + THAW_MS
  return (
    <Place painting="northpole-1" className="roll-up arrived" after={<><Track><Train teams={order} sum={sum} scores={sum} game={data.game} className="stopping" /></Track>
      {free ? <Title key="free" className="lead">The North Pole is free!</Title>
        : <Title kicker={`${winnersTitle(winners, data.teams)}${winners.length > 3 || winners.length === 1 ? '' : ','}`} className="lead">Conductors, lead the way!</Title>}</>}>
      <Thaw t={t - GATES_MS}><Key /></Thaw>
    </Place>
  )
}

// The party at the North Pole. Father Christmas says Christmas is saved, and turns into Santa.
// The confetti goes off as the snow takes him and everyone can see the winners.
const SAVED_MS = 7300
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
