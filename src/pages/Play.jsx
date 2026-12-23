import { useRef, useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { watching } from '../lib/watch.js'
import { usePhoneLine, useShared, PhoneOf } from '../lib/phoneLine.js'
import { useGame } from '../lib/useGame.js'
import { answer, vote, placeBet, teamPick, now as clockNow } from '../lib/store.js'
import { current } from '../lib/night.js'
import { getNote, setNote, removeNote } from '../lib/demoStore.js'
import { timeLeft, clueIndex } from '../lib/steps.js'
import { totals, trainOrder, trainRole, scoreQuestion } from '../lib/score.js'
import { isRide } from '../lib/grandRide.js'
import { teamOf } from '../lib/teams.js'
import { isAway, playing } from '../lib/family.js'
import { STOPS } from '../lib/challenges.js'
import { useNow } from '../lib/useNow.js'
import { choiceAt, mapClock } from '../lib/chooseStop.js'
import { openingOf, isOpening } from '../lib/opening.js'
import { pieceOf } from '../lib/villageMap.js'
import { Nudged } from '../components/Nudge.jsx'
import JoinOpening from '../opening/JoinOpening.jsx'
import '../components/chooser.css'
import { FinalePhone } from '../components/MemoryScroll.jsx'
import { gooseOn } from '../lib/goose.js'
import Garland from '../components/Garland.jsx'

const KEY = code => 'ftt:me:' + code

export default function Play() {
  const [query] = useSearchParams()
  const as = watching ? query.get('as') : null // the host's computer using this player's phone
  return <Phone key={as} as={as} />
}

function Phone({ as }) {
  const { code } = useParams()
  const data = useGame(code)
  const now = useNow(500)
  const [meId, setMeId] = useState(() => getNote(KEY(code)))
  const [find, setFind] = useState('')
  const other = usePhoneLine(code, as ?? meId)
  useEffect(() => { if (as) window.parent.postMessage({ ftt: 'phone', id: as, ...other }, location.origin) }, [as, other])
  useEffect(() => {
    if (!as) return
    const use = () => window.parent.postMessage({ ftt: 'phone', id: as, used: true }, location.origin)
    window.addEventListener('pointerdown', use, true)
    return () => window.removeEventListener('pointerdown', use, true)
  }, [as])
  if (data === undefined) return <div className="scene" />
  if (!data) return <Shell><div className="paper">No game with code {code}.</div></Shell>
  const me = data.players.find(p => p.id === (as ?? meId))
  const pickMe = id => { if (watching) return; if (id) setNote(KEY(code), id); else removeNote(KEY(code)); setMeId(id) }
  const page = body => <PhoneOf value={`${me?.id ?? ''}|${openingOf(data)?.night ?? ''}`}>{!watching && other.tapping && <p className="helping" role="status">Your host is helping</p>}<Nudged data={data} team={me && teamOf(data.teams, me.id)} now={clockNow()} />{body}</PhoneOf>
  if (openingOf(data) && (isOpening(data) || !me)) return page(<JoinOpening data={data} me={me} pickMe={pickMe} />)
  if (!me) {
    const list = playing(data.players).filter(p => !p.noPhone && p.name.toLowerCase().includes(find.toLowerCase())).sort((a, b) => a.name.localeCompare(b.name))
    return (
      <Shell>
        <h1 style={{ fontSize: 34 }}>The {data.game.family} Christmas Village</h1>
        <div className="paper">
          <h2>Who are you?</h2>
          <input aria-label="Find your name" placeholder="Type your name" value={find} onChange={e => setFind(e.target.value)} />
          <div style={{ display: 'grid', gap: 8, marginTop: 10 }}>
            {data.players.some(isAway) && list.length === 0 && <p className="small">Can't find your name? Ask your game master to mark you as coming.</p>}
            {list.map(p => <button key={p.id} className="btn ghost" onClick={() => pickMe(p.id)}>{p.name}</button>)}
          </div>
        </div>
      </Shell>
    )
  }
  const team = teamOf(data.teams, me.id)
  const switchMe = () => pickMe(null)
  return page(
    <Shell colour={team?.colour}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <div><strong style={{ fontSize: 20 }}>{me.name}</strong>{team && <div className="small"><span className="dot" style={{ background: team.colour, display: 'inline-block', width: 12, height: 12, borderRadius: 99, marginRight: 6 }} />Team {team.name}</div>}</div>
        {!watching && <button className="btn small ghost" style={{ background: 'var(--paper)' }} onClick={switchMe}>Not you?</button>}
      </div>
      {!data.live ? <div className="paper" style={{ marginTop: 12 }}>You're in! Game night hasn't started yet.</div> : <Live data={data} me={me} team={team} now={now} />}
    </Shell>
  )
}

function Shell({ children, colour }) {
  return (
    <div className="scene" style={{ backgroundImage: `linear-gradient(180deg, rgba(34,20,60,.3), rgba(22,12,41,.9)), url(${import.meta.env.BASE_URL}art/village-phone.jpg)`, borderTop: colour ? `6px solid ${colour}` : undefined }}>
      <div style={{ height: 62, overflow: 'hidden' }}><Garland count={20} /></div>
      <div className="wrap" style={{ maxWidth: 520, paddingTop: 8 }}>{children}</div>
    </div>
  )
}

// The short ending says the scores from the Golden Key on. Until then they're a secret.
const ENDED = ['key', 'northpole', 'awards']

function Live({ data, me, team, now }) {
  const { step, q } = current(data)
  const stop = STOPS.find(s => s.id === step.stop)
  const { sum } = totals(data.deck, data.live, data.teams)
  if (!team) return <div className="paper" style={{ marginTop: 12 }}>{isAway(me) ? 'You’re marked as not coming tonight. If you’re here, ask your game master to put you on a team.' : 'You’re watching! You aren’t on a team, so enjoy the show.'}</div>
  if (gooseOn(data, clockNow())) return (
    <div className="paper" style={{ marginTop: 12, textAlign: 'center' }}>
      <img src={`${import.meta.env.BASE_URL}art/goose/face.png`} alt="" width="110" height="110" />
      <h2>Oh, silly goose!</h2>
      <p style={{ fontSize: 20 }}>Somebody let that answer out, so it doesn’t count for anyone.</p>
      <p className="muted">Eyes on the TV!</p>
    </div>
  )
  if (step.type === 'stop' && step.stop === 'snowball' && data.game.settings.bet) return <Bet data={data} team={team} sum={sum} />
  if ((step.type === 'q' || step.type === 'reveal') && q) return <Answer key={q.id} data={data} q={q} me={me} team={team} now={now} reveal={step.type === 'reveal'} />
  if (step.type === 'map' || (step.type === 'intro' && !isRide(data) && data.live.chooser === team.id)) return <Choosing data={data} team={team} early={step.type === 'intro'} />
  if (step.grand) return <FinalePhone data={data} step={step} team={team} me={me} sum={sum} now={now} />
  const order = trainOrder(sum, data.teams)
  const place = order.findIndex(t => t.id === team.id)
  const role = trainRole(sum, order, place)
  return (
    <div className="paper" style={{ marginTop: 12, textAlign: 'center' }}>
      {stop && <><div className="small muted">{stop.place}</div><h2>{stop.name}</h2></>}
      {step.type === 'lobby' && <h2>You're in! Watch the TV.</h2>}
      {ENDED.includes(step.type)
        ? <p style={{ fontSize: 20 }}>Your team has <strong>{sum[team.id]}</strong> points!</p>
        : step.type !== 'mailbox' && <p style={{ fontSize: 20 }}>{role === 'Conductor' ? <>Your team is the <strong>Conductor!</strong></> : role === 'Caboose' ? <>Your team is riding the <strong>Caboose.</strong></> : <>Your team is in <strong>car {place + 1}</strong> of {order.length}.</>}</p>}
      <p className="muted">Eyes on the TV!</p>
    </div>
  )
}

// The team that won picks the next stop here. Before the first round it's the first crew
// aboard, who can choose while everyone hears how to play.
function Choosing({ data, team, early }) {
  const { choices, picked, chooser, final } = choiceAt(data)
  const clock = mapClock(data, clockNow())
  const next = STOPS.find(s => s.id === picked)
  const ours = data.live.chooser === team.id && !final && choices.length > 1
  if (ours && (early || clock.open)) return (
    <div className="paper choose-mine" style={{ marginTop: 12 }}>
      {!early && <div className={`choose-clock${clock.left <= 3 ? ' hurry' : ''}`} role="timer" aria-label={`${clock.left} seconds left`}>{clock.left}</div>}
      <h2>{early ? 'You were first aboard!' : 'Your team chooses!'}</h2>
      <p style={{ fontSize: 19, margin: '0 0 10px' }}>{next ? `${next.name} is next. Tap another to change it.` : 'Where should the train go next?'}</p>
      <div className="chooser-grid">
        {STOPS.filter(s => choices.includes(s.id)).map(s => (
          <button key={s.id} type="button" aria-pressed={picked === s.id} onClick={() => teamPick(data.game.code, team.id, s.id)}><i style={pieceOf(s.id)} /><strong>{s.name}</strong></button>
        ))}
      </div>
    </div>
  )
  return (
    <div className="paper" style={{ marginTop: 12, textAlign: 'center' }}>
      <h2>{next ? `Next stop: ${next.name}` : choices.length ? `${chooser.team.name} are choosing` : 'The village is dark'}</h2>
      <p className="muted">Eyes on the TV!</p>
    </div>
  )
}

function Bet({ data, team, sum }) {
  const cur = data.live.bets[team.id] ?? 0
  return (
    <div className="paper" style={{ marginTop: 12, textAlign: 'center' }}>
      <h2>The Midnight Snowball</h2>
      <p>Bet up to 5 points on the last question. Get it right and win them. Get it wrong and lose them.</p>
      <div className="row" style={{ justifyContent: 'center' }}>
        {[0, 1, 2, 3, 4, 5].map(n => <button key={n} className={`btn ${cur === n ? 'gold' : 'ghost'}`} style={{ minWidth: 52, justifyContent: 'center' }} disabled={n > Math.max(0, sum[team.id])} onClick={() => placeBet(data.game.code, team.id, n)}>{n}</button>)}
      </div>
      <p className="small muted">Anyone on the team can set it. The last tap counts.</p>
    </div>
  )
}

function Answer({ data, q, me, team, now, reveal }) {
  const code = data.game.code
  const a = data.live.answers[q.id]?.[team.id]
  const left = timeLeft(data.live, now) ?? 0
  const closed = reveal || left <= 0 || a?.locked
  const aboutMe = q.about?.includes(me.id)
  const myVote = data.live.votes[q.id]?.[me.id]
  const clue = clueIndex(q, data.live, now)
  const [num, setNum] = useShared(`num ${q.id}`, a?.value ?? '')
  const [order, setOrder] = useShared(`order ${q.id}`, Array.isArray(a?.value) ? a.value : [])
  const send = (value, extra) => answer(code, q.id, team.id, value, { by: me.id, clue: q.kind === 'clues' ? clue : undefined, ...extra })
  const numWait = useRef(null)
  useEffect(() => () => clearTimeout(numWait.current), [])
  const typeNum = v => { setNum(v); clearTimeout(numWait.current); if (v !== '') numWait.current = setTimeout(() => send(v), 600) }
  const lock = () => answer(code, q.id, team.id, q.kind === 'number' ? (num !== '' ? num : a?.value) : a?.value ?? (q.kind === 'order' ? order : num), { locked: true, by: me.id, clue: q.kind === 'clues' ? clue : a?.clue })
  if (reveal) {
    const pts = scoreQuestion(q, data.live.answers[q.id], data.teams, data.live.votes[q.id], data.live.bets)[team.id]
    return <div className="paper" style={{ marginTop: 12, textAlign: 'center' }}><h2>{pts > 0 ? `You got it, ${team.name}!` : 'Not this time'}</h2><p className="muted">Look at the TV for the answer.</p></div>
  }
  if (q.kind === 'sing') {
    const singing = data.live.singAt != null
    if (q.team === team.id) return <div className="paper" style={{ marginTop: 12, textAlign: 'center' }}><h2>🎤 You're up!</h2><p style={{ fontSize: 20 }}>Your song is <strong>{q.song.title}</strong>. When the music stops, sing the next line together!</p></div>
    return (
      <div className="paper" style={{ marginTop: 12, textAlign: 'center' }}>
        <div className="small muted">{data.teams.find(t => t.id === q.team)?.name} is singing {q.song.title}</div>
        <h3 style={{ color: 'var(--ink)', fontFamily: 'Baloo 2', fontWeight: 800 }}>{singing ? 'How did they do?' : 'Listen in… you’ll rate them when the music stops.'}</h3>
        <div className="row" style={{ justifyContent: 'center', gap: 6, flexWrap: 'nowrap' }}>
          {[1, 2, 3, 4, 5].map(n => <button key={n} className={`btn star-btn ${Number(myVote) >= n ? 'gold' : 'ghost'}`} disabled={!singing || left <= 0} aria-label={`${n} stars`} onClick={() => vote(code, q.id, me.id, String(n))}>★</button>)}
        </div>
        {myVote && <p className="small muted">You gave {myVote} {myVote === '1' ? 'star' : 'stars'}. Tap again to change it.</p>}
      </div>
    )
  }
  if (q.kind === 'poll') {
    return (
      <div className="paper" style={{ marginTop: 12 }}>
        <p className="small muted">{left}s · everyone votes on their own</p>
        <h3 style={{ color: 'var(--ink)', fontFamily: 'Baloo 2', fontWeight: 800 }}>{q.prompt}</h3>
        <div style={{ display: 'grid', gap: 8 }}>{q.options.map(o => <button key={o.id} className={`btn ${myVote === o.id ? 'gold' : 'ghost'}`} disabled={left <= 0} onClick={() => vote(code, q.id, me.id, o.id)}>{o.label}</button>)}</div>
      </div>
    )
  }
  if (aboutMe) return <div className="paper" style={{ marginTop: 12, textAlign: 'center' }}><h2>This one's about you!</h2><p style={{ fontSize: 20 }}>Zip it. No hints for your team.</p></div>
  return (
    <div className="paper" style={{ marginTop: 12 }}>
      <div className="row" style={{ justifyContent: 'space-between' }}><span className="small muted">{left}s left</span>{a?.locked && <span className="badge">Locked in</span>}</div>
      <h3 style={{ color: 'var(--ink)', fontFamily: 'Baloo 2', fontWeight: 800 }}>{q.prompt}</h3>
      {q.globe && <p className="small">❄️ The snow is clearing… tap the name sooner for more points ({Math.max(1, q.points - clue)} now).</p>}
      {q.kind === 'clues' && !q.globe && <p className="small">Clue {clue + 1} of {q.clues.length}: {q.clues[clue]}. Lock in sooner for more points.</p>}
      {(q.kind === 'choice' || q.kind === 'clues') && (
        <div style={{ display: 'grid', gap: 8 }}>
          {q.options.map((o, i) => <button key={o.id} className={`btn ${a?.value === o.id ? 'gold' : 'ghost'}`} style={{ justifyContent: 'flex-start', minHeight: 52 }} disabled={closed} onClick={() => send(o.id)}><strong>{String.fromCharCode(65 + i)}</strong> {o.label}</button>)}
        </div>
      )}
      {q.kind === 'number' && (
        <div className="row"><input aria-label="Your number" inputMode="decimal" value={num} disabled={closed} onChange={e => typeNum(e.target.value.replace(/[^\d.]/g, ''))} style={{ flex: 1, fontSize: 24 }} />{a?.value !== undefined && String(a.value) === num && <span className="small">✓ Saved</span>}</div>
      )}
      {q.kind === 'order' && (
        <div>
          <p className="small">Tap them from the top of the tree to the bottom.{q.by === 'height' && ' No standing up to check!'}</p>
          <div style={{ display: 'grid', gap: 8 }}>
            {q.options.map(o => { const k = order.indexOf(o.id); return <button key={o.id} className={`btn ${k >= 0 ? 'gold' : 'ghost'}`} disabled={closed} onClick={() => { const next = k >= 0 ? order.filter(x => x !== o.id) : [...order, o.id]; setOrder(next); if (next.length === q.options.length) send(next) }}>{k >= 0 ? `${k + 1}. ` : ''}{o.label}</button> })}
          </div>
        </div>
      )}
      <button className="btn" style={{ width: '100%', justifyContent: 'center', marginTop: 12, minHeight: 52 }} disabled={closed || (a?.value === undefined && !(q.kind === 'number' && num !== ''))} onClick={lock}>{a?.locked ? 'Locked in' : 'Lock in for the team'}</button>
      {a && !a.locked && <p className="small muted">Your team's pick is saved. If time runs out, it counts.</p>}
    </div>
  )
}
