import { useEffect } from 'react'
import { awardsOf, awardsAt } from '../lib/awards.js'
import { winnersTitle } from '../lib/finale.js'
import { hostSay, hushHost, playLine } from '../lib/hostVoice.js'
import { GOODNIGHT, narratorOn } from '../lib/narrator.js'
import { startedBy } from '../lib/pace.js'
import { STANDS } from '../components/HostStand.jsx'
import Character from '../components/Character.jsx'
import Confetti from '../components/Confetti.jsx'
import { Fit } from './Stage.jsx'
import { Place, Title, Mascot } from './Place.jsx'
import './awards.css'

// Santa's Awards (lib/awards.js has the order and the times). They look like wrapped gifts,
// but nothing calls them presents, or the children think it's time to open theirs.
const PAPER = ['#B3132B', '#1E7A4C', '#1F5FA8', '#D9721A', '#7A2E8E']
const Gift = ({ i, className = '' }) => (
  <div className={`gift ${className}`} style={{ '--paper': PAPER[i % PAPER.length] }} aria-hidden="true"><i className="gift-lid" /><i className="gift-bow" /><i className="gift-box" /></div>
)
const title = (a, teams) => (a.winners.length ? winnersTitle(a.winners, teams) : 'Nobody this time!')

export default function Awards({ data, t }) {
  const list = awardsOf(data), now = awardsAt(list, t)
  const award = list[now.at], done = now.at >= list.length
  const said = award ? startedBy(award.lines.map(l => l[2]), now.t) - 1 : -1
  const open = award && now.t >= award.opens
  useEffect(() => { if (said >= 0) hostSay(award.lines[said][0], award.lines[said][1], 'queue') }, [now.at, said]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (done && narratorOn(data.game)) playLine('father', GOODNIGHT.line, GOODNIGHT.src) }, [done]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => hushHost(), [])
  // The bubble keeps the first line up while the names, which are on the screen, are read.
  const words = award?.lines[0][1]
  return (
    <Place painting="northpole-2" className="awards" after={done && <Confetti />}>
      <Title className={award ? 'small' : ''} kicker={done ? 'Merry Christmas to all' : null}>{done ? 'And to all a good night!' : 'Santa’s Awards'}</Title>
      {award && (
        <div className="award" key={award.stop}>
          <Fit as="h2" max={0.034} className="award-stop">{award.name}</Fit>
          <Gift i={now.at} className={open ? 'open' : 'shaking'} />
          {open && <div className="award-won">
            <div className="award-mascots">{award.winners.slice(0, 6).map((w, i) => <Mascot key={w.id} team={w} game={data.game} style={{ '--i': i }} />)}</div>
            <Fit as="h1" max={0.052} className="award-names">{title(award, data.teams)}</Fit>
          </div>}
        </div>
      )}
      {award && (
        <div className={`crier-box presenter at-${award.stop}`} key={`by-${award.stop}`}>
          {said >= 0 && <div className="crier-bubble">{words}</div>}
          {STANDS[award.stop]()}
        </div>
      )}
      {/* He opens the awards and says good night. In between, the stops' own characters take over. */}
      {!award && <Character key={done ? 'night' : 'start'} who="father" art="father/father" className="host-char father" label="Father Christmas with his storybook" />}
      <div className={`award-row ${done ? 'finished' : ''}`} style={{ '--n': Math.max(list.length, 5) }}>
        {list.map((a, i) => (
          <div key={a.stop} className={`award-small ${i === now.at ? 'now' : ''} ${i < now.at ? 'told' : ''}`} style={{ '--i': i }}>
            {i < now.at
              ? <div className="award-faces">{a.winners.length ? a.winners.slice(0, 3).map(w => <Mascot key={w.id} team={w} game={data.game} />) : <span>☃</span>}</div>
              : <Gift i={i} />}
            <Fit max={0.0125} className="award-tag" deps={[i < now.at]}>{i < now.at ? title(a, data.teams) : a.name}</Fit>
            {done && <small>{a.name}</small>}
          </div>
        ))}
      </div>
    </Place>
  )
}

// If the scene ever fails: the same news on one card.
export function AwardsCard({ data }) {
  return (
    <div className="tv-center"><div className="tv-card wide">
      <h1>Santa’s Awards</h1>
      {awardsOf(data).map(a => <p key={a.stop} className="big"><strong>{a.name}:</strong> {title(a, data.teams)}</p>)}
    </div></div>
  )
}
