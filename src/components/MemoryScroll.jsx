import { useMemo, useRef, useState } from 'react'
import { trainOrder } from '../lib/score.js'
import { isSealed, scrollOf, winnersNow, winnersTitle, linesText, pointsText, NAMED_MS } from '../lib/finale.js'
import Safely from './Safely.jsx'
import '../scroll.css'

const PER_PAGE = 3

// A team's phones during the grand finale. The scores stay secret until the TV has named the
// winners. From the mailbox on, everyone can swipe through their team's Memory Scroll.
export function FinalePhone({ data, step, team, sum, now }) {
  const winners = winnersNow(data), won = winners.includes(team)
  const named = !isSealed(step) && (step.type !== 'key' || now - data.live.at > NAMED_MS + 1500)
  const place = trainOrder(sum, data.teams).filter(t => sum[t.id] > sum[team.id]).length + 1
  const score = `${team.name}: ${pointsText(sum[team.id])}${won ? '' : `, place ${place} of ${data.teams.length}`}`
  const [title, words] = step.type === 'rest' ? ['The scores are sealed…', 'One last ride is waiting. Eyes on the TV!']
    : step.type === 'home' ? ['All aboard for home!', 'The train is going back to town.']
    : step.type === 'mailbox' ? ['Your scroll is in the mailbox', 'Here’s everything your team remembered.']
    : !named ? ['Who gets the Golden Key?', 'Eyes on the TV!']
    : step.type === 'key' ? won ? ['🗝️ The Golden Key is yours!', score] : [`The Golden Key goes to ${winnersTitle(winners, data.teams)}!`, score]
    : step.type === 'gates' ? [won ? 'Conductors, lead the way!' : 'All aboard for the North Pole!', score]
    : [won ? '🎉 You saved Christmas!' : '🎄 Merry Christmas!', score]
  return (
    <>
      <div className={`paper finale-phone ${named && won ? 'won' : ''}`}><h2>{title}</h2><p>{words}</p></div>
      {!['rest', 'home'].includes(step.type) && <Safely instead={null}><MemoryScroll data={data} team={team} /></Safely>}
    </>
  )
}

const chunks = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n))

export default function MemoryScroll({ data, team }) {
  const { deck, live, teams, players } = data
  const { stops, count } = useMemo(() => scrollOf({ deck, live, teams, players }, team), [deck, live, teams, players, team])
  const pages = [null, ...stops.flatMap(s => chunks(s.lines, PER_PAGE).map((lines, part) => ({ ...s, lines, part })))]
  const strip = useRef(null)
  const [at, setAt] = useState(0)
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
              <strong>{count ? linesText(count) : 'Every memory starts somewhere'}</strong>
              <span>{count ? 'Swipe to read what you remembered' : 'Ask someone tonight for a story, and write your first line together.'}</span>
            </div> : <>
              <h4>{p.name}{p.part > 0 && <small> (more)</small>}</h4>
              <ul>{p.lines.map(l => (
                <li key={l.id}>
                  <span>{l.text}</span>
                  {l.answer && <strong>{l.answer}</strong>}
                  {l.note && <em>{l.note}</em>}
                  <b className="mem-seal" aria-label={pointsText(l.points)}>+{l.points}</b>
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
