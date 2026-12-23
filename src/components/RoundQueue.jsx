// The host's questions for a round: how many, about how long, which ones and in what order.
// Everyone in a question has their name in green, or in red once they've had a turn.
import { useMemo, useState } from 'react'
import { STOPS } from '../lib/challenges.js'
import { FIXED, openRounds, roundNow, hadOne, whoIn, choicesFor, newId, minutesFor, saveRound } from '../lib/queue.js'
import { askedKey } from '../lib/goose.js'
import { inDesk, ownScreen } from '../lib/watch.js'
import './queue.css'

const SOME = 8
const about = n => `about ${n} ${n === 1 ? 'minute' : 'minutes'}`

export default function RoundQueue({ data, onSaving }) {
  const now = roundNow(data), rounds = openRounds(data)
  const [sel, setSel] = useState(null) // { stop, during }: a round being planned ahead
  const [list, setList] = useState(false)
  const [spot, setSpot] = useState(null) // the question being changed, or 'add'
  const [err, setErr] = useState(false)
  // Planning ahead ends when the night reaches a new stop, so this shows the round that's on.
  const stop = [sel?.during === now && sel?.stop, now].find(id => rounds.some(r => r.stop === id)) ?? rounds[0]?.stop
  const round = rounds.find(r => r.stop === stop)
  if (!round) return null
  const { next } = round, fixed = FIXED.includes(stop), song = stop === 'carols'
  const save = async to => {
    setErr(false); setSpot(null); onSaving(true)
    try {
      const saved = await Promise.race([saveRound(data, stop, to), new Promise(done => setTimeout(() => done('slow'), 5000))])
      if (saved !== true) setErr(true)
    } catch (e) { console.warn(e); setErr(true) } finally { onSaving(false) }
  }
  return (
    <div className="paper rq">
      <h3>Questions for each round</h3>
      <label className="rq-stop"><span>Round</span>
        <select value={stop} onChange={e => { setSel({ stop: e.target.value, during: now }); setSpot(null) }}>
          {rounds.map(r => <option key={r.stop} value={r.stop}>{STOPS.find(s => s.id === r.stop).name}{r.stop === now ? (r.asked.length ? ' (playing now)' : ' (next)') : ''}</option>)}
        </select>
      </label>
      <Count key={stop} data={data} round={round} fixed={fixed} song={song} save={save} />
      {err && <p role="alert" className="small">That hasn’t reached the TV yet. Check your internet, then look at the list again.</p>}
      {next.length > 0 && <button type="button" className="btn ghost rq-open" aria-expanded={list} onClick={() => { setList(!list); setSpot(null) }}>{list ? 'Hide the questions' : inDesk && !ownScreen() ? 'Covered. Tap to see and choose' : song ? 'Choose the order' : 'See and choose the questions'}</button>}
      {list && next.length > 0 && <Queue data={data} round={round} fixed={fixed} spot={spot} setSpot={setSpot} save={save} />}
    </div>
  )
}

function Count({ data, round, fixed, song, save }) {
  const { asked, next } = round, n = asked.length + next.length
  const spare = useMemo(() => (fixed ? [] : choicesFor(data, round)), [data.deck, data.live.step, round.stop]) // eslint-disable-line react-hooks/exhaustive-deps
  const time = next.length ? `${about(minutesFor(data, round, next))}${asked.length ? ' left' : ''}` : 'that was the last one'
  if (fixed) return <p className="rq-time"><strong>{song ? `${n} ${n === 1 ? 'song' : 'songs'}, one for each team` : 'One last question'}</strong> {time}</p>
  return (<>
    <div className="rq-count">
      <button type="button" aria-label="One fewer question" disabled={!next.length || n <= 1} onClick={() => save(next.slice(0, -1))}>−</button>
      <p className="rq-time" aria-live="polite"><strong>{n} {n === 1 ? 'question' : 'questions'}</strong> {time}</p>
      <button type="button" aria-label="One more question" disabled={!spare.length} onClick={() => save([...next, newId(spare[0])])}>+</button>
    </div>
    {asked.length > 0 && <p className="small muted rq-note">{asked.length} asked so far.</p>}
    {!spare.length && <p className="small muted rq-note">That’s every question your family has for this round.</p>}
  </>)
}

function Queue({ data, round, fixed, spot, setSpot, save }) {
  const { asked, next, stop } = round, had = hadOne(data)
  const swap = (i, j) => { const to = [...next]; [to[i], to[j]] = [to[j], to[i]]; save(to) }
  const pick = q => save(spot === 'add' ? [...next, newId(q)] : next.map(x => (x.id === spot ? newId(q) : x)))
  const canChange = stop !== 'carols'
  return (<>
    {canChange && <p className="small rq-key"><b className="rq-who">Green</b> hasn’t had a question yet. <b className="rq-who red">Red</b> already has. You can still pick red.</p>}
    <ol className="rq-list" start={asked.length + 1}>
      {next.map((q, i) => (
        <li key={q.id}>
          <div className="rq-row">
            <b className="rq-n">{asked.length + i + 1}</b>
            <What data={data} q={q} who={whoIn(data, q, next.slice(0, i), had)} />
          </div>
          <div className="rq-do">
            {next.length > 1 && <button type="button" aria-label={`Move question ${asked.length + i + 1} up`} disabled={!i} onClick={() => swap(i, i - 1)}>↑</button>}
            {next.length > 1 && <button type="button" aria-label={`Move question ${asked.length + i + 1} down`} disabled={i === next.length - 1} onClick={() => swap(i, i + 1)}>↓</button>}
            {canChange && <button type="button" aria-expanded={spot === q.id} onClick={() => setSpot(spot === q.id ? null : q.id)}>{spot === q.id ? 'Keep it' : 'Change'}</button>}
            {!fixed && asked.length + next.length > 1 && <button type="button" onClick={() => save(next.filter(x => x !== q))}>Remove</button>}
          </div>
          {spot === q.id && <Choices key={q.id} data={data} round={{ ...round, next: next.filter(x => x !== q) }} had={had} pick={pick} />}
        </li>
      ))}
    </ol>
    {!fixed && <button type="button" className="btn ghost rq-open" aria-expanded={spot === 'add'} onClick={() => setSpot(spot === 'add' ? null : 'add')}>{spot === 'add' ? 'Close' : 'Add a question you choose'}</button>}
    {spot === 'add' && <Choices key="add" data={data} round={round} had={had} pick={pick} />}
  </>)
}

function Choices({ data, round, had, pick }) {
  const [all, setAll] = useState(false)
  const list = useMemo(() => choicesFor(data, round), [data.deck, data.live.step, round.stop]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!list.length) return <p className="small">There are no other questions for this round.</p>
  return (
    <div className="rq-choices">
      {(all ? list : list.slice(0, SOME)).map((q, i) => <button key={`${askedKey(q)}${i}`} type="button" onClick={() => pick(q)}><What data={data} q={q} who={whoIn(data, q, round.next, had)} /></button>)}
      {!all && list.length > SOME && <button type="button" className="rq-more" onClick={() => setAll(true)}>Show {list.length - SOME} more</button>}
    </div>
  )
}

// A question in a line or two, with the names of everyone it's about.
function What({ data, q, who }) {
  const text = q.kind === 'sing' ? `${q.song.title}${q.team ? ` for ${data.teams.find(t => t.id === q.team)?.name ?? 'a team'}` : ''}`
    : q.stop === 'letters' ? `“${q.quote}”`
    : q.stop === 'tales' ? q.options.map(o => o.label).join(' / ')
    : q.stop === 'trim' ? (q.by === 'height' ? 'Tallest to shortest' : 'Oldest to youngest')
    : q.stop === 'portraits' ? 'Baby photo' : q.stop === 'globe' ? 'Snow globe photo'
    : q.prompt.replace(/^True or false: /, '')
  return (
    <span className="rq-what">
      {q.img && <img src={q.img} alt="" />}
      <span>
        {who.length > 0 && <span className="rq-names">{who.map(w => <b key={w.id} className={`rq-who${w.why ? ' red' : ''}`}>{w.name}{w.why && <small> {w.why}</small>}</b>)}</span>}
        <span className="rq-text">{text}</span>
      </span>
    </span>
  )
}
