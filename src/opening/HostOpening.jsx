// The start of the night on the host's phone (lib/opening.js): put the computer on the TV,
// choose the teams while Conductor Orion keeps everyone busy, then watch the crews come in.
import { useState } from 'react'
import { canDrive, savePlayer, board, updateGame, setLive } from '../lib/store.js'
import { isAway } from '../lib/family.js'
import { isGM } from '../lib/teams.js'
import { teamArt } from '../lib/challenges.js'
import { hostSay } from '../lib/hostVoice.js'
import { ORION } from '../lib/hosts.js'
import { openingOf, setStage, playersOf, suggestedCount, settleTeams, saveTeams, moveTo, crews, allAboard, notJoined, beginGame, nudge } from '../lib/opening.js'
import { groupText, joinText, numberOf, systemOf } from '../lib/textThem.js'
import { nudgedNow } from '../components/Nudge.jsx'
import { inDesk } from '../lib/watch.js'
import AskScreen, { Back } from '../components/AskScreen.jsx'
import GoldPlay from './GoldPlay.jsx'
import Mirror from './Mirror.jsx'

const byName = (a, b) => a.name.localeCompare(b.name)

export default function HostOpening({ data, now }) {
  const { stage, night } = openingOf(data)
  const [err, setErr] = useState('')
  const act = f => async () => { setErr(''); try { await f() } catch (e) { console.warn(e); setErr('That didn’t go through. Check your internet and try again.') } }
  const oops = err && <p role="alert" className="ask-saved">{err}</p>
  if (!canDrive(data.game.code, data.game.settings)) return (
    <AskScreen scene="station" who="orion" name="Conductor Orion" look="tall mid" title="The host is setting up"><p>The remote is on another phone right now.</p></AskScreen>
  )
  // This phone already was the remote, so it can start without scanning.
  if (stage === 'scan') return (
    <AskScreen key="scan" scene="station" who="orion" name="Conductor Orion" look="tall mid" title="Ready to begin?" actions={<GoldPlay label="Play" onClick={act(() => { hostSay('express', ORION.mirror, 'now'); return setStage(data, 'mirror') })} />}>
      <p>This phone is your remote for the night.</p>{oops}
    </AskScreen>
  )
  if (stage === 'mirror' && inDesk) return (
    <AskScreen key="desk" scene="station" who="orion" name="Conductor Orion" look="tall mid" title="First, the TV"><p>Follow the steps on the left. Your remote starts here by itself.</p></AskScreen>
  )
  if (stage === 'mirror') return (
    <AskScreen key="mirror" scene="station" who="orion" name="Conductor Orion" look="short host" title="Put the computer on the TV" actions={<GoldPlay label="It’s on the TV" onClick={act(() => setStage(data, 'gather'))} />}>
      <Mirror os={openingOf(data).os} />{oops}
    </AskScreen>
  )
  if (stage === 'gather') return <Setup key={night} data={data} act={act} oops={oops} />
  return <Arrivals data={data} act={act} oops={oops} now={now} />
}

// ---- While Orion tells jokes: how many teams, who can't play, the teams, send the code ----
const STEPS = ['count', 'away', 'teams', 'send']
function Setup({ data, act, oops }) {
  const { code } = data.game
  // Saved with the game, so a phone and a computer that both have the remote stay on the same
  // screen, and a refresh comes back to it. The number is only shared once they press Next.
  const step = STEPS.includes(data.live.setup?.step) ? data.live.setup.step : 'count'
  const [picked, setPicked] = useState(null)
  const go = (to, count = n) => act(async () => { if (await setLive(code, { setup: { step: to, n: count } }) === false) throw new Error('not saved') })()
  const back = <Back onClick={() => go(STEPS[STEPS.indexOf(step) - 1])} />
  const people = playersOf(data), most = Math.max(1, Math.min(12, people.length)), n = Math.min(picked ?? data.live.setup?.n ?? suggestedCount(data), most)
  if (step === 'count') {
    const per = people.length / n, few = Math.floor(per), many = Math.ceil(per)
    return (
      <AskScreen key="count" scene="station" look="short host" title="How many teams?" actions={<button type="button" className="ask-btn" onClick={() => { setPicked(null); go('away') }}>Next</button>}>
        <div className="count">
          <button type="button" aria-label="One fewer team" disabled={n <= Math.min(2, most)} onClick={() => setPicked(n - 1)}>−</button>
          <strong aria-live="polite">{n}</strong>
          <button type="button" aria-label="One more team" disabled={n >= most} onClick={() => setPicked(n + 1)}>+</button>
        </div>
        <p className="centre">{people.length} players, so about {few === many ? few : `${few} or ${many}`} on each team.</p>{oops}
      </AskScreen>
    )
  }
  if (step === 'away') return <Away key="away" data={data} back={back} next={() => { const teams = settleTeams(data, n); saveTeams(code, teams); updateGame(code, { settings: { teamCount: teams.length } }); go('teams') }} />
  if (step === 'teams') return <TeamsStep key="teams" data={data} top={back} done="These look good" onDone={() => go('send')} />
  return (
    <AskScreen key="send" scene="station" who="orion" name="Conductor Orion" look="lit mid" top={back} title="Everyone sitting down?" actions={<GoldPlay label="Send the QR code to the TV" onClick={act(() => setStage(data, 'join'))} />}>
      <p>Orion will stop the jokes and show everyone how to join.</p>{oops}
    </AskScreen>
  )
}

function Away({ data, back, next }) {
  const { code } = data.game
  const [guest, setGuest] = useState('')
  const all = data.players.filter(p => !p.memorial && !isGM(p)).sort(byName)
  const out = all.filter(isAway).length
  const add = e => { e.preventDefault(); 
    const name = guest.trim(), known = all.find(p => p.name.toLowerCase() === name.toLowerCase())
    // Already on the list: bring them back instead of adding them twice.
    if (known) { if (isAway(known)) savePlayer(code, { id: known.id, away: false }) } else if (name) savePlayer(code, { name })
    setGuest('')
  }
  return (
    <AskScreen scene="station" look="short host" top={back} title="Can anyone not play tonight?" actions={<button type="button" className="ask-btn" onClick={next}>{out ? 'Next' : 'Everyone’s playing'}</button>}>
      <p>Tap anyone who can’t. Tap again to bring them back.</p>
      <div className="who-grid">
        {all.map(p => <button key={p.id} type="button" className={isAway(p) ? 'out' : ''} aria-pressed={isAway(p)} onClick={() => savePlayer(code, { id: p.id, away: !isAway(p) })}>{p.name}{isAway(p) && <small>not tonight</small>}</button>)}
      </div>
      <form className="guest" onSubmit={add}>
        <label className="ask-field"><span>Someone new came along?</span><input value={guest} maxLength={40} placeholder="Their name" onChange={e => setGuest(e.target.value)} /></label>
        <button type="submit" className="ask-more" disabled={!guest.trim()}>Add</button>
      </form>
    </AskScreen>
  )
}

function TeamsStep({ data, top, done, onDone }) {
  const { code } = data.game, teams = data.teams ?? []
  const [move, setMove] = useState(null)
  const [seed, setSeed] = useState(2)
  const nameOf = id => data.players.find(p => p.id === id)?.name ?? ''
  const put = to => { saveTeams(code, moveTo(teams, move, to)); setMove(null) }
  // Someone who came along after the teams were made.
  const loose = playersOf(data).filter(p => !teams.some(t => t.members.includes(p.id)))
  return (
    <AskScreen scene="station" look="short host" top={top} title="Tonight’s teams" actions={move ? <button type="button" className="ask-btn quiet wide" onClick={() => setMove(null)}>Cancel</button> : <button type="button" className="ask-btn" onClick={onDone}>{done}</button>}>
      <p aria-live="polite">{move ? <strong>Now tap the team for {nameOf(move)}.</strong> : 'Tap a name to move them.'}</p>
      {loose.length > 0 && <div className="team-box"><strong>No team yet</strong><div className="who-grid">{loose.map(p => <button key={p.id} type="button" className={move === p.id ? 'on' : ''} onClick={() => setMove(p.id)}>{p.name}</button>)}</div></div>}
      {teams.map((t, i) => (
        <div key={t.id} className={`team-box${move && !t.members.includes(move) ? ' can' : ''}`} style={{ '--team': t.colour }}>
          {move && !t.members.includes(move)
            ? <button type="button" className="team-to" onClick={() => put(t.id)}><strong>Team {i + 1}</strong><span>{t.members.map(nameOf).join(', ') || 'Nobody yet'}</span></button>
            : <><strong>Team {i + 1}</strong><div className="who-grid">{t.members.map(id => <button key={id} type="button" className={move === id ? 'on' : ''} onClick={() => setMove(move === id ? null : id)}>{nameOf(id)}</button>)}</div></>}
        </div>
      ))}
      {!move && !data.live.joined && <button type="button" className="ask-more" onClick={() => { saveTeams(code, settleTeams(data, teams.length, { shuffle: true, seed })); setSeed(seed + 1) }}>Mix them up again</button>}
    </AskScreen>
  )
}

// A group text to whoever isn't in, in the host's own messages app. They press send there.
function TextThem({ data, people, close }) {
  const [copied, setCopied] = useState('')
  const { game } = data, words = joinText(game), full = people.map(p => data.players.find(x => x.id === p.id)).filter(Boolean)
  const can = full.filter(numberOf), cannot = full.filter(p => !numberOf(p)), names = l => l.map(p => p.name).join(', ')
  const copy = (what, s) => async () => { try { await navigator.clipboard.writeText(s); setCopied(what) } catch { setCopied('no') } }
  return (
    <div className="text-them">
      {can.length > 0 && <p><strong>To:</strong> {names(can)}</p>}
      {cannot.length > 0 && <p><strong>No number saved:</strong> {names(cannot)}. Add it in People, or copy the message.</p>}
      {can.length > 0 && systemOf() !== 'other' && <a className="ask-btn" target="_top" href={groupText(can.map(numberOf), words)}>Open the group text</a>}
      <p className="words">{words}</p>
      <div className="row">
        <button type="button" className="ask-remove" onClick={copy('words', words)}>{copied === 'words' ? 'Copied!' : 'Copy the message'}</button>
        {can.length > 0 && <button type="button" className="ask-remove" onClick={copy('numbers', can.map(numberOf).join(', '))}>{copied === 'numbers' ? 'Copied!' : 'Copy the numbers'}</button>}
        <button type="button" className="ask-remove" onClick={close}>Close</button>
      </div>
      {copied === 'no' && <p role="alert">This browser won’t copy. Select the message above instead.</p>}
    </div>
  )
}

// ---- Who's in, and who isn't yet ----
const STATE = { waiting: 'Nobody’s scanned yet', photo: 'Finding each other for a photo', mascot: 'Choosing a mascot', aboard: 'Aboard!' }
function Arrivals({ data, act, oops, now }) {
  const { code } = data.game
  const [fix, setFix] = useState(false)
  const [sure, setSure] = useState(false)
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState(null)
  if (fix) return <TeamsStep data={data} top={<Back onClick={() => setFix(false)} />} done="Back to who’s here" onDone={() => setFix(false)} />
  const rows = crews(data), all = allAboard(data), missing = notJoined(data)
  const phones = rows.flatMap(c => c.people).filter(p => !p.noPhone)
  const start = act(async () => { setBusy(true); try { await beginGame(data) } finally { setBusy(false) } })
  const [texting, setTexting] = useState(null) // 'all', or a team
  const text = people => <TextThem data={data} people={people} close={() => setTexting(null)} />
  return (
    <AskScreen key={all ? 'all' : 'wait'} scene="station" who={all ? 'orion' : undefined} name="Conductor Orion" look={all ? 'lit host' : 'short host'} title={all ? 'Everyone’s aboard!' : 'Here they come!'}
      actions={all || sure ? <GoldPlay label={busy ? 'All aboard…' : all ? 'Start the game' : 'Start without them'} disabled={busy} onClick={start} /> : <button type="button" className="ask-btn quiet wide" onClick={() => setSure(true)}>Start without waiting</button>}>
      {oops}
      {sure && !all && <p role="status">Teams that aren’t ready get on the train as they are. <button type="button" className="ask-remove" onClick={() => setSure(false)}>Keep waiting</button></p>}
      <p className="crew-tally"><strong>{rows.filter(c => c.at != null).length} of {rows.length}</strong> teams aboard · <strong>{phones.filter(p => p.joined).length} of {phones.length}</strong> phones in</p>
      {missing.length > 0 && <p><span className="ask-label">Not in yet: </span>{missing.map(p => p.name).join(', ')}</p>}
      {missing.length > 0 && (texting === 'all' ? text(missing) : <button type="button" className="ask-btn" onClick={() => setTexting('all')}>Text them the link</button>)}
      {/* The ones who still need something come first. */}
      {rows.map((c, i) => ({ ...c, i })).sort((a, b) => (a.at != null) - (b.at != null)).map(({ team: t, people, state, photo, i }) => (
        <div key={t.id} className={`team-box crew-row is-${state}`} style={{ '--team': t.colour }}>
          <button type="button" className="crew-head" aria-expanded={open === t.id} onClick={() => setOpen(open === t.id ? null : t.id)}>
            {photo ? <img src={photo} alt="" /> : state === 'aboard' ? <img src={teamArt(t, data.game)} alt="" /> : <i>{i + 1}</i>}
            <span><strong>{state === 'aboard' ? t.name : `Team ${i + 1}`}</strong><small>{STATE[state]}</small></span>
          </button>
          <ul className="crew-people">{people.map(p => <li key={p.id} className={p.joined ? 'in' : p.noPhone ? 'none' : ''}>{p.joined ? '✓ ' : ''}{p.name}{p.noPhone && !p.joined ? ' (no phone)' : ''}</li>)}</ul>
          {texting === t.id && text(people.filter(p => !p.joined && !p.noPhone))}
          <div className="crew-do">
            <button type="button" className="ask-chip" disabled={nudgedNow(data, t.id, now)} onClick={act(() => nudge(code, t.id))}>{nudgedNow(data, t.id, now) ? 'Nudged!' : 'Nudge'}</button>
            {texting !== t.id && people.some(p => !p.joined && !p.noPhone) && <button type="button" className="ask-chip" onClick={() => setTexting(t.id)}>Text the link</button>}
            {state !== 'aboard' && open === t.id && <button type="button" className="ask-chip" onClick={act(() => board(code, t.id, { aboard: true }))}>Put them on the train</button>}
          </div>
        </div>
      ))}
      <button type="button" className="ask-more" onClick={() => setFix(true)}>Change the teams</button>
    </AskScreen>
  )
}
