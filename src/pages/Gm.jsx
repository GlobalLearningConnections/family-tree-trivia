import { readingOf } from '../lib/reading.js'
import { ARRIVE_MS } from '../lib/sweetShop.js'
import { rollsUp, readyAt } from '../lib/arrival.js'
import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useGame } from '../lib/useGame.js'
import { isHost, isPreview, keyState, setLive, adjustScore, board, now as clockNow, gmRole, canDrive, updateGame } from '../lib/store.js'
import { current, goTo, skipIndex, backIndex, resting, firstStep } from '../lib/night.js'
import { appOf, songLink, youtubeId } from '../lib/music.js'
import { timeLeft } from '../lib/steps.js'
import { totals, trainOrder, trainRole, scoreQuestion } from '../lib/score.js'
import { STOPS } from '../lib/challenges.js'
import { useNow } from '../lib/useNow.js'
import { hostKey } from '../lib/keys.js'
import { useAccount } from '../lib/account.js'
import NoRemote from '../components/NoRemote.jsx'
import MusicControls from '../components/MusicControls.jsx'
import { NudgeRow } from '../components/Nudge.jsx'
import { TextRow } from '../components/Texting.jsx'
import FinishCard from '../components/FinishCard.jsx'
import { choiceAt } from '../lib/chooseStop.js'
import { isOpening } from '../lib/opening.js'
import HostOpening from '../opening/HostOpening.jsx'
import { isFinal, isIn, waitingFor, nextLabel } from '../lib/finale.js'
import StopChooser from '../components/StopChooser.jsx'
import SingNudge from '../components/SingNudge.jsx'
import { inDesk, ownScreen } from '../lib/watch.js'
import RoundQueue from '../components/RoundQueue.jsx'
import SpoilerButton from '../components/SpoilerButton.jsx'
import { gooseOn } from '../lib/goose.js'
import { isRide, rideAt, rideNext } from '../lib/grandRide.js'
import GoldPlay from '../opening/GoldPlay.jsx'
import SoundBoard from '../components/SoundBoard.jsx'

const STEP_LABEL = { lobby: 'Lobby: everyone joins', rollcall: 'Roll call: Conductor Orion reads out the captains', boarding: 'Captains board: team photos and names', intro: 'Christmas Eve Express: how to play', map: 'The village map', stop: 'Arrive at a new stop', q: 'Question open', reveal: 'Answer revealed', train: 'All aboard: the train leaderboard', mailbox: 'The teams count up and drop in their scrolls', verdict: 'Pip decides who saved Christmas', key: 'The Golden Key', rest: 'That was the last question!', home: 'The train goes back to town', gates: 'Through the gates to the North Pole', northpole: 'Welcome to the North Pole', awards: 'Santa’s Awards' }

const RIDE_LABEL = { depart: 'Conductor Orion takes the front seat', tour: 'The train tours the village', gates: 'At the gates of the North Pole', welcome: 'Father Christmas welcomes everyone by name', ready: 'Is everyone ready to hear the rules?', rules: 'Father Christmas explains the rules', leave: 'Orion brings the train back' }
const RIDE_NOTE = { ready: 'Press the golden button when everyone is listening.', rules: 'This takes about a minute. Then the TV goes to the village map by itself, and the first team aboard picks the first stop.', leave: 'The village map comes up by itself.' }

export default function Gm() {
  const code = useParams().code.toUpperCase()
  return isPreview(code) ? <Remote code={code} /> : <Gate code={code} />
}

// Opens the remote as soon as this phone has the key: from the link, or by logging in here.
function Gate({ code }) {
  const { status } = useAccount()
  if (isHost(code)) return <Remote key={hostKey(code)} code={code} />
  return status === 'loading' ? <div className="scene" /> : <NoRemote code={code} />
}

function Remote({ code }) {
  const data = useGame(code)
  const now = useNow(500)
  const [peek, setPeek] = useState(null) // the answer the host uncovered on the computer
  const [scores, setScores] = useState(false) // the scores, uncovered on the computer
  const [saving, setSaving] = useState(false) // the round's questions are on their way to the TV
  const [fix, setFix] = useState({ team: '', points: 1, reason: '' })
  if (data === undefined) return <div className="scene" />
  const key = keyState(code)
  if (key === 'offline') return <div className="scene"><div className="wrap"><div className="paper" role="status">Looking for your village… Check this phone's internet if it takes long.</div></div></div>
  if (key === 'wrong') return <NoRemote code={code} />
  if (!data || key === 'loading') return <div className="scene" />
  if (!data.live) return <div className="scene"><div className="wrap"><div className="paper">The game hasn't started. Start it from <Link to={`/host/${code}/teams`}>Teams</Link>. Father Christmas can already talk on the TV.</div>{canDrive(code, data.game.settings) && <SoundBoard data={data} open />}</div></div>
  if (isOpening(data)) return <HostOpening data={data} now={now} />
  const { steps, step, q } = current(data)
  const teams = data.teams
  const { sum } = totals(data.deck, data.live, teams)
  const left = timeLeft(data.live, now)
  const stop = STOPS.find(s => s.id === step.stop)
  const ans = q ? data.live.answers[q.id] ?? {} : {}
  const answerLabel = q ? (q.kind === 'number' ? q.answer : q.kind === 'order' ? q.answer.map(id => q.options.find(o => o.id === id)?.label).join(', ') : q.kind === 'poll' ? 'Family vote' : q.kind === 'sing' ? 'Audience stars' : q.options?.find(o => o.id === q.answer)?.label) : null
  const pts = q && step.type === 'reveal' ? scoreQuestion(q, ans, teams, data.live.votes[q.id], data.live.bets) : null
  const i = data.live.step
  const rolls = rollsUp(data)
  const arriving = step.type === 'stop' && now - data.live.at < (rolls ? readyAt(step.stop) : step.stop === 'jar' ? ARRIVE_MS : 0)
  const choosing = step.type === 'map' && choiceAt(data).choices.length > 0
  const drive = canDrive(code, data.game.settings)
  const rest = !data.game.preview && resting(data, now)
  const main = gmRole(code) === 'main'
  const goose = gooseOn(data, clockNow())
  const ride = !isPreview(code) && isRide(data) ? rideAt(data, clockNow()) : null
  // The computer's screen may be the one on the television, so nothing secret shows by itself.
  const covered = inDesk && !ownScreen() && !scores && !isFinal(step)
  return (
    <div className="scene">
      <div className="wrap" style={{ maxWidth: 760 }}>
        <div className="row gm-top" style={{ justifyContent: 'space-between' }}>
          <h2 style={{ margin: 0 }}>Game master</h2>
          {!inDesk && <span className="row small"><a className="btn gold small" href={`#/tv/${code}`} target="_blank" rel="noreferrer" onClick={e => { if (data.game.preview) e.preventDefault() /* a demo’s TV is right beside it */ }}>Open TV screen</a><Link className="btn ghost small" style={{ background: 'var(--paper)' }} to={`/host/${code}/people`}>Setup</Link></span>}
        </div>
        {!drive && <div className="paper" style={{ marginTop: 12, background: '#FFF4D6' }}><strong>👀 Watching only.</strong> The main game master has the remote right now. They can share it with you under "Let the second game master drive" on their phone.</div>}
        <fieldset disabled={!drive} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
        {goose && <div className="paper goose-note" role="status" style={{ marginTop: 12 }}>
          <img src={`${import.meta.env.BASE_URL}art/goose/face.png`} alt="" width="84" height="84" />
          <div><h3>Silly Goose is on the TV</h3><p style={{ margin: 0 }}>That question doesn’t count. {step.type === 'q' ? 'A new one starts by itself in a moment.' : 'There are no spare questions left for this stop, so the game moves on by itself.'}</p></div>
        </div>}
        <div className="paper" hidden={goose} style={{ marginTop: 12 }}>
          <div className="small muted">Step {i + 1} of {steps.length}{stop ? ` · ${stop.name}` : ''}</div>
          <h3>{ride ? RIDE_LABEL[ride.part] : STEP_LABEL[step.type]}</h3>
          {ride?.part === 'ready' && <GoldPlay label="Hear the rules" onClick={() => rideNext(data)} />}
          {q && <p style={{ fontSize: 20, margin: '4px 0' }}>{q.prompt}{q.quote && <em> "{q.quote}"</em>}</p>}
          {q && q.kind !== 'sing' && <p style={{ margin: '4px 0' }}><strong>Answer:</strong> {inDesk && step.type === 'q' && !ownScreen() && peek !== q.id ? <button type="button" className="btn ghost small" onClick={() => setPeek(q.id)}>Covered. Tap to see it</button> : answerLabel}</p>}
          {q?.kind === 'sing' && step.type === 'q' && (
            <div className="sing-gm">
              <p style={{ margin: '4px 0', fontSize: 20 }}>🎵 <strong>{q.song.title}</strong> for <strong>{teams.find(t => t.id === q.team)?.name ?? 'the team'}</strong></p>
              {q.song.pause && <p className="small" style={{ margin: '2px 0' }}>Pause at: {q.song.pause}</p>}
              {data.live.studioQ === q.id ? (<>
                <div className="row" style={{ marginTop: 6 }}>
                  <button className="btn gold" style={{ flex: 1, justifyContent: 'center', fontSize: 22, minHeight: 60 }} onClick={() => setLive(code, { playAt: clockNow() })}>▶ Play</button>
                </div>
                <div className="row" style={{ marginTop: 6 }}>
                  <button className="btn ghost" onClick={() => setLive(code, { studioCmd: { kind: 'pause', q: q.id, at: clockNow() } })}>⏸ Pause</button>
                  <button className="btn ghost" onClick={() => setLive(code, { studioCmd: { kind: 'resume', q: q.id, at: clockNow() } })}>▶ Keep going</button>
                  <button className="btn ghost" onClick={() => setLive(code, { studioCmd: { kind: 'restart', q: q.id, at: clockNow() } })}>↺ Start over</button>
                </div>
                <SingNudge game={data.game} />
                <p className="small muted">Press Play when {teams.find(t => t.id === q.team)?.name ?? 'the team'} is ready. The rest runs by itself: the singer drops out, "Your turn!", 15 seconds of star voting, the answer and stars, then the next team's song waits for your Play. Skip this question if a team would rather not sing.</p>
              </>) : (<>
              <div className="row" style={{ marginTop: 6 }}>
                {data.live.studioQ === q.id || (appOf(data.game.settings).id === 'youtube' && youtubeId(q.song.link))
                  ? <button className="btn ghost" onClick={() => setLive(code, { playAt: clockNow() })}>▶ Play on the TV</button>
                  : null}
                <a className="btn ghost" href={songLink(q.song, appOf(data.game.settings).id)} target="_blank" rel="noreferrer">↗ Open in {appOf(data.game.settings).label}</a>
                <button className="btn gold" disabled={data.live.singAt != null} onClick={() => setLive(code, { singAt: clockNow() })}>{data.live.singAt != null ? '🎤 They’re singing' : '⏸ Music paused: Sing!'}</button>
              </div>
              <p className="small muted">{data.live.studioQ === q.id ? '🎚 Studio song loaded on the TV: the singer drops out by itself and phones ask for stars. ' : q.song.studio ? '⚠ This song’s Studio files aren’t on the TV laptop, so use the backup. ' : ''}{data.live.studioQ === q.id ? '' : appOf(data.game.settings).id === 'youtube' && youtubeId(q.song.link) ? 'The TV stops the song at the pause time and calls for the next line by itself. ' : 'Opening the song keeps your place here. '}Press Sing when you pause the music. Phones then ask everyone else for 1 to 5 stars. Skip this question if a team would rather not sing.</p>
              </>)}
            </div>
          )}
          {step.type === 'q' && readingOf(q) && <button className="btn gold" style={{ width: '100%', justifyContent: 'center', margin: '6px 0' }} onClick={() => setLive(code, { readAt: clockNow() })}>🔊 Read it again</button>}
          {step.type === 'q' && <p><strong>{left}s left</strong>{data.live.pausedLeft != null && ' (paused)'} · {Object.values(ans).filter(a => a.locked).length} of {teams.length} teams locked in</p>}
          {choosing && <StopChooser data={data} now={now} />}
          <div className="row" style={{ marginTop: 10 }}>
            <button className="btn ghost" onClick={() => goTo(data, backIndex(data))} disabled={rest || i <= firstStep(data)}>Back</button>
            {step.type !== 'rest' && !choosing && <button className="btn" style={{ flex: 1, justifyContent: 'center', fontSize: 20, minHeight: 56 }} onClick={() => rideNext(data)} disabled={rest || saving || i >= steps.length - 1}>{ride ? ride.part === 'ready' ? 'Start the rules' : data.live.rulesAt ? 'Skip to the village' : 'Skip to the rules' : step.type === 'q' ? 'Reveal the answer' : arriving ? 'Skip to the question' : nextLabel(step)}</button>}
          </div>
          {ride && <p className="small muted">{RIDE_NOTE[ride.part] ?? 'The TV is taking everyone on a train ride. When Father Christmas has welcomed everybody, a golden button appears here for you to start the rules.'}</p>}
          {!ride && step.type === 'intro' && data.live.chooser && <p className="small muted">{teams.find(t => t.id === data.live.chooser)?.name} were first aboard, so they’re choosing the first stop on their phones. Press Next when everyone knows how to play.</p>}
          {step.type === 'rest' && <p style={{ margin: '10px 0 0' }}>The TV is waiting, and nobody can see the scores. When everyone is ready, press <strong>Finish the game</strong> at the bottom of this page.</p>}
          {arriving && <p className="small muted">{rolls ? 'The train is rolling up on the TV. When everyone is ready to begin, press Next for the first question.' : 'The TV is taking everyone into the sweet shop. It’s about 20 seconds, then press Next for the first question.'}</p>}
          {step.type === 'q' && (
            <div className="row" style={{ marginTop: 10 }}>
              <button className="btn ghost small" onClick={() => setLive(code, { endsAt: data.live.endsAt + 15000, pausedLeft: data.live.pausedLeft != null ? data.live.pausedLeft + 15 : null })}>+15 seconds</button>
              {data.live.pausedLeft == null
                ? <button className="btn ghost small" onClick={() => setLive(code, { pausedLeft: left })}>Pause</button>
                : <button className="btn ghost small" onClick={() => setLive(code, { endsAt: clockNow() + data.live.pausedLeft * 1000, pausedLeft: null })}>Resume</button>}
              <button className="btn ghost small" disabled={rest} onClick={() => goTo(data, skipIndex(data))}>Skip this question</button>
            </div>
          )}
          {step.type === 'q' && <SpoilerButton key={q.id} data={data} rest={rest} />}
          {step.type === 'train' && (
            <div className="row" style={{ marginTop: 10 }}>
              <button className="btn ghost small" aria-pressed={!!data.live.trainTip} onClick={() => setLive(code, { trainTip: !data.live.trainTip })}>🚂 {data.live.trainTip ? 'Hide the train order from the TV' : 'Explain the train order on the TV'}</button>
            </div>
          )}
          {step.grand && step.type === 'mailbox' && (
            <div className="scrolls-in">
              <p style={{ margin: '10px 0 4px' }}><strong>{teams.length - waitingFor(data).length} of {teams.length} scrolls are in.</strong> Each team adds up its points on its phones, then drops its scroll in. You don’t have to wait for everyone.</p>
              {teams.map(t => (
                <div key={t.id} className="row" style={{ justifyContent: 'space-between', borderLeft: `6px solid ${t.colour}`, paddingLeft: 8, marginTop: 4, minHeight: 40, flexWrap: 'nowrap' }}>
                  <span>{t.name}{isIn(data.live, t) ? ' · ✓ in the mailbox' : ' · adding it up'}</span>
                  {!isIn(data.live, t) && <button className="btn ghost small" style={{ flex: 'none' }} onClick={() => setLive(code, { dropped: { ...data.live.dropped, [t.id]: true } })}>Drop it for them</button>}
                </div>
              ))}
            </div>
          )}
          {step.type === 'verdict' && <p className="small muted">Pip thinks for about half a minute, then everyone gathers and the winner comes up by itself. Press the button to go straight there.</p>}
          {step.type === 'awards' && <p className="small muted">The awards open by themselves, one after another, and each character says who won their game.</p>}
          {step.type === 'boarding' && (
            <div style={{ marginTop: 10 }}>
              <p className="small muted">Captains pick a name, then send a photo. Teams join the train in the order their photos arrive. If a captain is stuck, board them yourself and they can still add a photo and name after.</p>
              {teams.map(t => {
                const b = data.live.boarded?.[t.id]
                return (
                  <div key={t.id} className="row" style={{ justifyContent: 'space-between', borderLeft: `6px solid ${t.colour}`, paddingLeft: 8, marginTop: 4 }}>
                    <span>{data.players.find(p => p.id === t.captain)?.name ?? t.name} · {t.name}{b?.at != null ? (b.photo ? ' · 📸 aboard' : ' · aboard') : b?.name ? ' · named, taking photo' : ' · waiting'}</span>
                    {b?.at == null && <button className="btn ghost small" onClick={() => board(code, t.id, { aboard: true })}>Board them now</button>}
                  </div>
                )
              })}
            </div>
          )}
          <NudgeRow data={data} now={now} />
          <TextRow data={data} />
          {pts && !covered && <p className="small">Points: {teams.map(t => `${t.name} ${pts[t.id] > 0 ? '+' : ''}${pts[t.id]}`).join(' · ')}</p>}
        </div>
        {drive && !data.game.preview && <RoundQueue data={data} onSaving={setSaving} />}
        {drive && <SoundBoard data={data} open={step.type === 'lobby'} />}
        <div className="paper">
          <h3>Scores</h3>
          {covered && <button type="button" className="btn ghost small" onClick={() => setScores(true)}>Covered. Tap to see them</button>}
          {!covered && trainOrder(sum, teams).map((t, k, order) => <div key={t.id} className="row" style={{ justifyContent: 'space-between' }}><span><span style={{ display: 'inline-block', width: 14, height: 14, borderRadius: 99, background: t.colour, marginRight: 8 }} />{t.name}{trainRole(sum, order, k) ? ` (${trainRole(sum, order, k)})` : ''}</span><strong>{sum[t.id]}</strong></div>)}
          {isFinal(step) ? <p className="small muted">The scores are final now. To change one, go Back to the mailbox.</p> : <><form className="row" style={{ marginTop: 12 }} onSubmit={e => { e.preventDefault(); if (fix.team && fix.reason.trim()) { adjustScore(code, fix.team, Number(fix.points), fix.reason.trim()); setFix({ team: '', points: 1, reason: '' }) } }}>
            <select aria-label="Team" value={fix.team} onChange={e => setFix({ ...fix, team: e.target.value })} style={{ width: 'auto' }}><option value="">Give points to…</option>{teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
            <input aria-label="Points" type="number" min="1" max="10" value={fix.points} onChange={e => setFix({ ...fix, points: e.target.value })} style={{ width: 70 }} />
            <input aria-label="Reason" placeholder="Reason (shown on TV)" value={fix.reason} onChange={e => setFix({ ...fix, reason: e.target.value })} style={{ flex: 1, minWidth: 160 }} />
            <button className="btn small">Add points</button>
          </form>
          <p className="small muted">Game masters can only add points, and every fix shows on the TV with its reason.</p></>}
        </div>
        </fieldset>
        {drive && <div className="paper">
          <label className="row" style={{ gap: 10, alignItems: 'center' }}>
            <input type="checkbox" checked={data.game.settings?.narrator !== false} onChange={e => updateGame(code, { settings: { narrator: e.target.checked } })} style={{ width: 22, height: 22 }} />
            <span><strong>📖 Father Christmas, the storyteller</strong><br /><span className="small muted">Speaks between the stops on the TV. Each stop’s own character does the talking inside. Turn off for quiet.</span></span>
          </label>
        </div>}
        {drive && <div className="paper"><MusicControls code={code} game={data.game} /></div>}
        {main && <div className="paper">
          <label className="row" style={{ gap: 10, alignItems: 'center' }}>
            <input type="checkbox" checked={!!data.game.settings?.helperControls} onChange={e => updateGame(code, { settings: { helperControls: e.target.checked } })} style={{ width: 22, height: 22 }} />
            <span><strong>Let the second game master drive</strong><br /><span className="small muted">Off: only your phone moves the game. On: their phone can too. You can change this any time.</span></span>
          </label>
        </div>}
        {drive && <FinishCard data={data} />}
      </div>
    </div>
  )
}
