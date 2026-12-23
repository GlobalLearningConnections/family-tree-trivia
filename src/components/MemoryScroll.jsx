import { useMemo, useRef, useState } from 'react'
import { trainOrder } from '../lib/score.js'
import { vote } from '../lib/store.js'
import { isSealed, isIn, scrollOf, winnersNow, winnersTitle, pointsText, NAMED_MS, SCORES_MS, SCROLLS } from '../lib/finale.js'
import { DROP } from '../lib/runThrough.js'
import Safely from './Safely.jsx'
import '../scroll.css'

const PER_PAGE = 3
const FLY_MS = 900 // the scroll rolling up and flying off to the TV

// A team's phones during the grand finale. At the mailbox everyone swipes through their own
// team's Memory Scroll, adds up its points and drops it in. Nobody sees another team's
// points, or who won, until the TV has said so.
export function FinalePhone({ data, step, team, me, sum, now }) {
  const [flying, setFlying] = useState(false)
  const [again, setAgain] = useState(false)
  const winners = winnersNow(data), won = winners.includes(team)
  const past = ms => !isSealed(step) && (step.type !== 'key' || now - data.live.at > ms)
  const named = past(NAMED_MS + 1500), told = past(SCORES_MS + 500)
  const place = trainOrder(sum, data.teams).filter(t => sum[t.id] > sum[team.id]).length + 1
  const score = told ? `${team.name}: ${pointsText(sum[team.id])}${won ? '' : `, place ${place} of ${data.teams.length}`}` : 'Eyes on the TV!'
  const box = step.type === 'mailbox', dropped = box && !flying && isIn(data.live, team)
  const [title, words] = step.type === 'rest' ? ['The scores are sealed…', 'One last ride is waiting. Eyes on the TV!']
    : step.type === 'home' ? ['All aboard for home!', 'The train is going back to town.']
    : box ? dropped ? ['Your scroll is in the mailbox!', 'Shh, keep your points a secret. Eyes on the TV!'] : ['Count your points!', 'Swipe through your scroll and add up every red seal.']
    : step.type === 'verdict' ? ['Pip is deciding…', 'Who saved Christmas? Eyes on the TV!']
    : !named ? ['Who saved Christmas?', 'Eyes on the TV!']
    : step.type === 'key' ? won ? ['🗝️ You saved Christmas!', score] : [`${winnersTitle(winners, data.teams)} saved Christmas!`, score]
    : step.type === 'gates' ? [won ? 'Conductors, lead the way!' : 'All aboard for the North Pole!', score]
    : [won ? '🎉 You saved Christmas!' : '🎄 Merry Christmas!', score]
  const drop = () => {
    setFlying(true)
    setTimeout(() => { vote(data.game.code, SCROLLS, me.id, 'in'); setTimeout(() => setFlying(false), 1200) }, FLY_MS)
  }
  const reading = box ? !dropped || again : told
  return (
    <>
      <div className={`paper finale-phone ${named && won ? 'won' : ''}`}><h2>{title}</h2><p>{words}</p></div>
      {reading && <div className={`${box ? 'mem-counting' : ''} ${flying ? 'mem-flying' : ''}`}><Safely instead={null}><MemoryScroll data={data} team={team} total={sum[team.id]} /></Safely></div>}
      {box && !dropped && !flying && <button type="button" className="btn gold mem-drop" onClick={drop}>{DROP}</button>}
      {dropped && !again && <button type="button" className="btn ghost mem-again" onClick={() => setAgain(true)}>Read our scroll again</button>}
    </>
  )
}

const chunks = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n))

export default function MemoryScroll({ data, team, total }) {
  const { deck, live, teams, players } = data
  const { stops, count } = useMemo(() => scrollOf({ deck, live, teams, players }, team), [deck, live, teams, players, team])
  const pages = [null, ...stops.flatMap(s => chunks(s.lines, PER_PAGE).map((lines, part) => ({ ...s, lines, part }))), 'total']
  const strip = useRef(null)
  const [at, setAt] = useState(0)
  const [check, setCheck] = useState(false)
  const turn = n => strip.current?.scrollTo({ left: n * strip.current.clientWidth, behavior: 'smooth' })
  return (
    <section className="mem-scroll" aria-label="Your team’s Memory Scroll">
      <div className="mem-rod" />
      <div className="mem-pages" ref={strip} tabIndex={0} onScroll={e => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        {pages.map((p, i) => (
          <div className="mem-page" key={i} aria-hidden={i !== at}>
            {!p ? <div className="mem-cover">
              <span>The Memory Scroll of</span>
              <h3>{team.name}</h3>
              <i aria-hidden="true">❦</i>
              <strong>{count ? 'Every memory that scored' : 'Every memory starts somewhere'}</strong>
              <span>{count ? 'Swipe to add up your points' : 'Ask someone tonight for a story, and write your first line together.'}</span>
            </div> : p === 'total' ? <div className="mem-cover">
              <span>All added up?</span>
              <h3>{check ? pointsText(total) : 'How many points?'}</h3>
              <i aria-hidden="true">❦</i>
              {check ? <span>Don’t tell the other teams!</span> : <button type="button" className="btn small" tabIndex={i === at ? 0 : -1} onClick={() => setCheck(true)}>Check our count</button>}
            </div> : <>
              <h4>{p.name}{p.part > 0 && <small> (more)</small>}</h4>
              <ul>{p.lines.map(l => (
                <li key={l.id}>
                  <span>{l.text}</span>
                  {l.answer && <strong>{l.answer}</strong>}
                  {l.note && <em>{l.note}</em>}
                  <b className={`mem-seal ${l.points < 0 ? 'lost' : ''}`} aria-label={pointsText(l.points)}>{l.points > 0 ? `+${l.points}` : `−${-l.points}`}</b>
                </li>
              ))}</ul>
            </>}
          </div>
        ))}
      </div>
      <div className="mem-rod" />
      {pages.length > 1 && <div className="mem-turn">
        <button type="button" onClick={() => turn(at - 1)} disabled={at === 0} aria-label="Page before">‹</button>
        <span>{at + 1} of {pages.length}</span>
        <button type="button" onClick={() => turn(at + 1)} disabled={at >= pages.length - 1} aria-label="Next page">›</button>
      </div>}
    </section>
  )
}
