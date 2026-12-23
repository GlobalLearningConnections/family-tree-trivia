import { useEffect, useMemo, useRef, useState } from 'react'
import { trainOrder } from '../lib/score.js'
import { vote } from '../lib/store.js'
import { isSealed, isIn, scrollOf, winnersNow, winnersTitle, pointsText, NAMED_MS, SCORES_MS, SCROLLS, linesOf, stillToAdd, addedUp, reminder } from '../lib/finale.js'
import { useShared } from '../lib/phoneLine.js'
import { getNote, setNote } from '../lib/demoStore.js'
import { DROP } from '../lib/runThrough.js'
import Safely from './Safely.jsx'
import '../scroll.css'

const PER_PAGE = 3
const FLY_MS = 900 // the scroll rolling up and flying off to the TV

// A team's phones during the grand finale. At the mailbox everyone swipes through their own
// team's Memory Scroll, taps every ornament to add up its points and drops it in. Nobody sees another team's
// points, or who won, until the TV has said so.
// The ornaments this phone has tapped. A refresh keeps them, and the host's computer sees them
// too when it's helping. A new night starts from nothing.
function useAdded(data, team) {
  const key = `ftt:added:${data.game.code}`, night = `${team.id}:${data.live.boarded?.[team.id]?.at ?? ''}`
  const [added, setAdded] = useShared('added', () => {
    try { const n = JSON.parse(getNote(key)); return n?.night === night ? n.ids : [] } catch { return [] }
  })
  const add = id => { const ids = [...new Set([...added, id])]; setAdded(ids); setNote(key, JSON.stringify({ night, ids })) }
  return [added, add]
}

export function FinalePhone({ data, step, team, me, sum, now }) {
  const [flying, setFlying] = useState(false)
  const [again, setAgain] = useState(false)
  const [added, add] = useAdded(data, team)
  const [asked, setAsked] = useState(null) // the ornament they forgot, and when we said so
  const lines = useMemo(() => linesOf(data, team), [data, team])
  const left = stillToAdd(lines, added), forgot = asked && left.find(l => l.id === asked.id)
  const winners = winnersNow(data), won = winners.includes(team)
  const past = ms => !isSealed(step) && (step.type !== 'key' || now - data.live.at > ms)
  const named = past(NAMED_MS + 1500), told = past(SCORES_MS + 500)
  const place = trainOrder(sum, data.teams).filter(t => sum[t.id] > sum[team.id]).length + 1
  const score = told ? `${team.name}: ${pointsText(sum[team.id])}${won ? '' : `, place ${place} of ${data.teams.length}`}` : 'Eyes on the TV!'
  const box = step.type === 'mailbox', dropped = box && !flying && isIn(data.live, team)
  const [title, words] = step.type === 'rest' ? ['The scores are sealed…', 'One last ride is waiting. Eyes on the TV!']
    : step.type === 'home' ? ['All aboard for home!', 'The train is going back to town.']
    : box ? dropped ? ['Your scroll is in the mailbox!', 'Shh, keep your points a secret. Eyes on the TV!'] : [`Our points: ${addedUp(lines, added)}`, forgot ? reminder(forgot) : left.length ? 'Tap each ornament to add it up.' : 'All added up! Now drop your scroll in the mailbox.']
    : step.type === 'verdict' ? ['Pip is deciding…', 'Who saved Christmas? Eyes on the TV!']
    : !named ? ['Who saved Christmas?', 'Eyes on the TV!']
    : step.type === 'key' ? won ? ['🗝️ You saved Christmas!', score] : [`${winnersTitle(winners, data.teams)} saved Christmas!`, score]
    : step.type === 'gates' ? [won ? 'Conductors, lead the way!' : 'All aboard for the North Pole!', score]
    : [won ? '🎉 You saved Christmas!' : '🎄 Merry Christmas!', score]
  const drop = () => {
    if (left.length) return setAsked({ id: left[0].id, at: Date.now() })
    setFlying(true)
    setTimeout(() => { vote(data.game.code, SCROLLS, me.id, 'in'); setTimeout(() => setFlying(false), 1200) }, FLY_MS)
  }
  const reading = box ? !dropped || again : told
  return (
    <>
      <div className={`paper finale-phone ${named && won ? 'won' : ''}`}><h2 key={title}>{title}</h2><p key={asked?.at} className={box && !dropped && forgot ? 'mem-remember' : ''} role={box ? 'status' : undefined}>{words}</p></div>
      {reading && <div className={`${box ? 'mem-counting' : ''} ${flying ? 'mem-flying' : ''}`}><Safely instead={null}><MemoryScroll data={data} team={team} total={sum[team.id]} count={box && !dropped ? { added, add, left: left.length, asked: forgot ? asked : null } : null} /></Safely></div>}
      {box && !dropped && !flying && <button type="button" className="btn gold mem-drop" onClick={drop}>{DROP}</button>}
      {dropped && !again && <button type="button" className="btn ghost mem-again" onClick={() => setAgain(true)}>Read our scroll again</button>}
    </>
  )
}

const chunks = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n))

export default function MemoryScroll({ data, team, total, count }) {
  const { deck, live, teams, players } = data
  const { stops, count: scored } = useMemo(() => scrollOf({ deck, live, teams, players }, team), [deck, live, teams, players, team])
  const pages = [null, ...stops.flatMap(s => chunks(s.lines, PER_PAGE).map((lines, part) => ({ ...s, lines, part }))), 'total']
  const strip = useRef(null)
  const [at, setAt] = useState(0)
  const turn = n => strip.current?.scrollTo({ left: n * strip.current.clientWidth, behavior: 'smooth' })
  // To the ornament they forgot.
  useEffect(() => {
    if (!count?.asked) return
    turn(pages.findIndex(p => p?.lines?.some(l => l.id === count.asked.id)))
    // On a small phone it can be further down the page.
    const orn = strip.current?.querySelector('.mem-seal.forgot'), page = orn?.closest('.mem-page')
    if (page) page.scrollTop += orn.getBoundingClientRect().bottom - page.getBoundingClientRect().bottom + 24
  }, [count?.asked?.id, count?.asked?.at]) // eslint-disable-line react-hooks/exhaustive-deps
  // Once a page is all added up, on to the next one that isn't.
  const next = useRef(null)
  useEffect(() => () => clearTimeout(next.current), [])
  const tap = (id, page) => {
    const has = l => l.id === id || count.added.includes(l.id)
    count.add(id)
    clearTimeout(next.current)
    if (!page.lines.every(has)) return
    const from = pages.indexOf(page), to = pages.findIndex((p, i) => i > from && p?.lines && !p.lines.every(has))
    next.current = setTimeout(() => turn(to > 0 ? to : pages.every(p => !p?.lines || p.lines.every(has)) ? pages.length - 1 : pages.findIndex(p => p?.lines && !p.lines.every(has))), 650)
  }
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
              <strong>{scored ? 'Every memory that scored' : 'Every memory starts somewhere'}</strong>
              <span>{scored ? 'Swipe, and tap every ornament' : 'Ask someone tonight for a story, and write your first line together.'}</span>
            </div> : p === 'total' ? <div className="mem-cover">
              <span>{count?.left ? 'Not all added up yet' : 'All added up!'}</span>
              <h3>{count?.left ? `${count.left} more to tap` : pointsText(total)}</h3>
              <i aria-hidden="true">❦</i>
              <span>{count?.left ? 'Swipe back and look for them.' : count ? 'Don’t tell the other teams!' : ''}</span>
            </div> : <>
              <h4>{p.name}{p.part > 0 && <small> (more)</small>}</h4>
              <ul>{p.lines.map(l => (
                <li key={l.id}>
                  <span>{l.text}</span>
                  {l.answer && <strong>{l.answer}</strong>}
                  {l.note && <em>{l.note}</em>}
                  <Ornament points={l.points} on={!count || count.added.includes(l.id)} forgot={count?.asked?.id === l.id} onTap={count && (() => tap(l.id, p))} hidden={i !== at} />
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

// A line's points, as a Christmas ornament. It lights up once it's been added.
function Ornament({ points, on, forgot, onTap, hidden }) {
  const text = points > 0 ? `+${points}` : `−${-points}`
  const look = `mem-seal ${points < 0 ? 'lost' : ''} ${on ? 'on' : ''} ${forgot ? 'forgot' : ''}`
  if (!onTap) return <b className={look} aria-label={pointsText(points)}>{text}</b>
  return <button type="button" className={look} aria-pressed={on} disabled={on} tabIndex={hidden ? -1 : 0} aria-label={on ? `${pointsText(points)}, added` : `Add ${pointsText(points)}`} onClick={onTap}>{text}</button>
}
