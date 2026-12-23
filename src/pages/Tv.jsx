import MagicTrain from '../components/MagicTrain.jsx'
import { trainWidth } from '../lib/trainSize.js'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import QRCode from 'qrcode'
import { useGame } from '../lib/useGame.js'
import { current, goTo, skipIndex, backIndex, resting, canGoOn, firstStep } from '../lib/night.js'
import { timeLeft, clueIndex } from '../lib/steps.js'
import { clockHeld } from '../lib/clock.js'
import { totals, trainOrder, leadersOf, scoreQuestion, winnersOf, pollTop } from '../lib/score.js'
import { STOPS, teamArt } from '../lib/challenges.js'
import { useNow } from '../lib/useNow.js'
import Garland from '../components/Garland.jsx'
import Captions, { Lit } from '../components/Captions.jsx'
import { captionsOn } from '../lib/captions.js'
import Character from '../components/Character.jsx'
import { STANDS } from '../components/HostStand.jsx'
import { packPuppets } from '../lib/puppets.js'
import { PAINTED, stopArt } from '../lib/stopArt.js'
import { HOSTS, RULES, ANSWER, SNEAK, BABY_ASK, GLOBE_ASK, PUFF_OPEN, PUFF_GASP, puffDuring, puffReveal, flashOpen, flashDuring, flashReveal, tillyOpen, tillyDuring, tillyReveal, helloOf, PIP_MAIL, PIP_KEY, figgyOpen, figgyYourTurn, figgyDuring, figgyReveal } from '../lib/hosts.js'
import { singScore } from '../lib/songs.js'
import { appOf, youtubeId, pauseSeconds } from '../lib/music.js'
import { isHost, canDrive, setLive, now as clockNow } from '../lib/store.js'
import YouTubePlayer from '../components/YouTubePlayer.jsx'
import Karaoke from '../components/Karaoke.jsx'
import { nudgeOf } from '../lib/singTime.js'
import { loadStudio, studioStatus, startOf, dropOf, endOf } from '../lib/studio.js'
import { decode, Mix, unlockAudio, audioOn } from '../lib/mixer.js'
import { showStarted, startShow } from '../lib/tvSession.js'
import { crierOpen, crierFib, storyTimes, taleLine, ASK } from '../lib/crier.js'
import FatherChristmas from '../components/FatherChristmas.jsx'
import { narrate, lineFor, narratorOn, stopNarrator } from '../lib/narrator.js'
import { hostSay, hushHost, speaker } from '../lib/hostVoice.js'
import { sayable } from '../lib/castClips.js'
import { rollLines, useCastLive } from '../lib/castLive.js'
import { readingOf, answerOf, ASKS_IN_BOX } from '../lib/reading.js'
import { timeline, startedBy, sayMs } from '../lib/pace.js'
import { listOf, pointsText, GATHER_MS, VERDICT_MS } from '../lib/finale.js'
import Soundtrack from '../components/Soundtrack.jsx'
import { fetchMusic, musicOn, musicVolume, OVERTURE } from '../lib/soundtrack.js'
import JoeCue from '../components/JoeCue.jsx'
import { SCENES } from '../scenes/index.js'
import { Arrive } from '../scenes/Stage.jsx'
import Goose from '../scenes/Goose.jsx'
import { gooseOn } from '../lib/goose.js'
import RollUp from '../scenes/RollUp.jsx'
import StoryTime from '../scenes/StoryTime.jsx'
import GrandRide, { packRide } from '../scenes/GrandRide.jsx'
import { isRide, rideAt, rideNext, rideOn } from '../lib/grandRide.js'
import { useRideVoices } from '../lib/rideVoices.js'
import { Rest, TrainHome, MailboxScene, GoldenKey, Gates, Party } from '../scenes/Finale.jsx'
import { Verdict } from '../scenes/Verdict.jsx'
import Awards, { AwardsCard } from '../scenes/Awards.jsx'
import VillageNight, { OUT_MS } from '../scenes/VillageNight.jsx'
import { choiceAt, mapClock, pickStop, chooseStop } from '../lib/chooseStop.js'
import { isOpening, openingOf } from '../lib/opening.js'
import TvOpening from '../opening/TvOpening.jsx'
import { MAP_ART, darkArt } from '../lib/villageMap.js'
import { ICE_ART } from '../components/IceCastle.jsx'
import Safely from '../components/Safely.jsx'
import { rollsUp, arrivalPart, insideAt } from '../lib/arrival.js'
import SweetShop, { ShopArrival } from '../components/SweetShop.jsx'
import { TURN_AT, HELLO_AT, WALK_AT } from '../lib/sweetShop.js'
import { watching, tellDesk } from '../lib/watch.js'
import '../tv.css'
import '../shop.css'

const BASE = import.meta.env.BASE_URL
const art = name => (name.startsWith('stops/') ? stopArt(name.slice(6)) : `${BASE}art/${name}.jpg`)

export default function Tv() {
  const { code } = useParams()
  const data = useGame(code)
  const now = useNow(250)
  const [go, setGo] = useState(() => watching || showStarted())
  useCastLive(data, go && !watching)
  useMapClock(data, now, go && !watching)
  useVerdict(data, now, go && !watching)
  useRide(data, now, go && !watching)
  useRideVoices(data, go && !watching)
  const packing = go && isOpening(data) && rideOn(data?.game)
  useEffect(() => { if (packing) packRide() }, [packing])
  useArrowKeys(data, go && !watching)
  useEffect(() => tellDesk(code.toUpperCase(), go), [code, go])
  useEffect(() => { packPuppets() }, []) // the front-facing characters, ready before their stops
  useEffect(() => { fetchMusic() }, []) // ready before the click, so the show opens on the drums
  useEffect(() => { for (const src of [MAP_ART, ...ICE_ART, ...Object.keys(SCENES).concat('jar').map(darkArt)]) new Image().src = src }, []) // and the village map and its ice, so they never pop in
  // One click on the laptop starts the show: sound, voices, full screen, stays awake.
  if (!go) return (
    <button className="tv show-curtain" style={{ backgroundImage: `url(${art('village')})` }} onClick={() => { startShow(); setGo(true) }}>
      <Garland />
      <span className="tv-card curtain-card">
        <span className="curtain-title">{data?.game ? `The ${data.game.family} Christmas Village` : 'The Christmas Village'}</span>
        <span className="curtain-go">✨ Click anywhere to start the show ✨</span>
        <span className="curtain-note">Turns on the sound and full screen, and keeps this laptop awake. After this, run everything from your phone, or press the right arrow key here for Next.</span>
      </span>
    </button>
  )
  if (!data) return <div className="tv"><Garland /></div>
  if (!data.live) return <div className="tv" style={{ backgroundImage: `url(${art('village')})` }}><JoeCue say={data.say} /><Garland /><div className="tv-center"><div className="tv-card"><h1>The {data.game.family} Christmas Village</h1><p>Game night hasn't started yet.</p></div></div></div>
  if (isOpening(data)) {
    const { stage } = openingOf(data)
    // The big drums while everyone gathers, then the train waiting at the platform.
    const music = { gather: { type: 'lobby' }, join: { type: 'boarding' } }[stage] ?? null
    return (
      <div className={`tv opening-tv at-${stage}${captionsOn(data.game) ? ' captioned' : ''}`} style={{ backgroundImage: `url(${art('stops/express-2')})` }}>
        <div className="snow" aria-hidden="true" />
        <Garland />
        <JoeCue say={data.say} />
        <Soundtrack game={data.game} step={music} id={`opening:${stage}`} />
        <TvOpening key={stage} data={data} now={now} />
        <FatherChristmas scene={art('stops/express-2')} family={data.game.family} />
        {captionsOn(data.game) && <Captions key={stage} />}
      </div>
    )
  }
  const { step, q } = current(data)
  const stop = STOPS.find(s => s.id === step.stop)
  const teams = data.teams
  const { sum } = totals(data.deck, data.live, teams)
  const painted = PAINTED[step.stop] ?? 0
  // Somebody shouted out the answer. The next screen starts when Silly Goose has gone.
  const goose = gooseOn(data, now)
  // The train rolling up to a stop (lib/arrival.js). `wait` is a run-through of a stop that
  // begins on some other screen: everyone stays on the platform until it's started.
  const t = now - data.live.at
  const wait = !!data.live.arriving
  const rolling = !goose && rollsUp(data) && (wait || step.type === 'stop')
  const part = rolling ? arrivalPart(step.stop ?? 'express', t) : 'inside'
  const talk = goose || step.type === 'intro' || data.live.pullIn || (rolling && (wait || part !== 'inside')) ? null : lineFor(step, q, step.type === 'map' ? callsOut(data) : leadersOf(sum, teams))
  const riding = isRide(data) ? rideAt(data, now) : null // the ride has its own music
  const rideMusic = riding && (['depart', 'tour', 'leave'].includes(riding.part) ? 'train' : riding.cold ? 'cold' : 'intro')
  const gathering = step.type === 'verdict' && t >= GATHER_MS // everybody comes running, to the drums
  const travelling = part === 'ride' ? ':ride' : ''
  const bg = FINALE_BG[step.grand && step.type] ?? (step.type === 'lobby' ? 'village' : ['rollcall', 'boarding'].includes(step.type) ? 'stops/express-2' : step.stop === 'snowball' && ['q', 'reveal'].includes(step.type) ? 'stops/snowball-in' : painted ? `stops/${step.stop}-${step.type === 'stop' || painted < 2 ? 1 : 2}` : stop?.art ?? 'village')
  return (
    <div className={`tv mode-${step.type} at-${step.stop ?? 'village'}${captionsOn(data.game) ? ' captioned' : ''}${rolling ? ` part-${part}` : ''}`} style={{ backgroundImage: `url(${art(bg)})` }}>
      <div className="snow" aria-hidden="true" />
      <Garland />
      <JoeCue say={data.say} />
      <NarratorCue on={narratorOn(data.game)} line={talk} id={`${data.game.code}:${data.live.step}:${data.live.at}`} wait={step.type === 'lobby' && musicOn(data.game) && musicVolume(data.game) > 0 ? OVERTURE : step.type === 'map' ? OUT_MS / 1000 : 0} />
      {step.type === 'stop' && !goose && !wait && part === 'inside' && RULES[step.stop] && <Rules key={`${data.live.step}:${data.live.at}`} id={step.stop} />}
      <Soundtrack game={data.game} step={goose ? { type: 'q' } : travelling || rideMusic === 'train' ? { type: 'train' } : rideMusic === 'cold' ? null : wait ? { type: 'stop' } : gathering ? { type: 'gather' } : step} q={goose ? null : q} id={`${data.live.step}:${data.live.at}${travelling}${rideMusic ?? ''}${goose ? ':goose' : gathering ? ':gather' : ''}`} />
      {goose ? <Goose key={data.live.geese} line={data.live.goose.line} /> : rolling
        ? <RollUp key={data.live.at} stop={stop ?? STOPS[0]} set={SCENES[step.stop]?.set} t={t} teams={step.type === 'lobby' ? [] : trainOrder(sum, teams)} game={data.game} wait={wait}>
          {step.stop === 'jar' && <SweetShopArrival data={data} stop={stop} t={t - insideAt('jar')} />}
        </RollUp>
        : <Screen data={data} step={step} q={q} stop={stop} sum={sum} now={now} />}
      <FatherChristmas scene={art(bg)} santa={['northpole', 'awards'].includes(step.type)} busy={['stop', 'q', 'reveal'].includes(step.type) || !!goose || !!riding} family={data.game.family} />
      {captionsOn(data.game) && <Captions key={`${data.live.step}:${data.live.at}:${part}`} side={['q', 'reveal'].includes(step.type) && !goose} hides={['map', 'key'].includes(step.type) ? teamName : undefined} />}
      <FixLog live={data.live} teams={teams} now={now} />
    </div>
  )
}

// Between rounds the TV keeps the time: it picks a stop if the team didn't, shows the choice,
// and sends the train off.
function useMapClock(data, now, on) {
  const at = data?.live?.at
  const c = on && data?.live && !isOpening(data) && canDrive(data.game.code, data.game.settings) && current(data).step.type === 'map' ? mapClock(data, now) : null
  const stuck = !!c && c.over && !c.picked && c.choices.length > 0
  const leave = !!c && c.go && !!c.picked
  useEffect(() => { if (stuck) pickStop(data, c.choices[Math.floor(Math.random() * c.choices.length)]) }, [stuck, at]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (leave) chooseStop(data, c.picked) }, [leave, at]) // eslint-disable-line react-hooks/exhaustive-deps
}

// Once everybody has gathered, the TV goes on to the Golden Key by itself, so the name lands
// with the orchestra. The host can press for it too.
function useVerdict(data, now, on) {
  const ready = on && !!data?.live && !isOpening(data) && current(data).step.type === 'verdict' && now - data.live.at >= VERDICT_MS && canDrive(data.game.code, data.game.settings)
  useEffect(() => { if (ready) goTo(data, data.live.step + 1) }, [ready, data?.live?.at]) // eslint-disable-line react-hooks/exhaustive-deps
}

// After the rules, the TV follows the train to the village map by itself.
function useRide(data, now, on) {
  const ready = on && !!data?.live && !isOpening(data) && isRide(data) && !!data.live.rulesAt && !!rideAt(data, now).done && current(data).steps[data.live.step + 1]?.type === 'map' && canDrive(data.game.code, data.game.settings)
  useEffect(() => { if (ready) goTo(data, data.live.step + 1) }, [ready, data?.live?.at]) // eslint-disable-line react-hooks/exhaustive-deps
}

// The computer's arrow keys (or a slide clicker) work like the remote's Next and Back, for a
// host who is standing beside it. Nothing about it shows on the TV.
function useArrowKeys(data, on) {
  const latest = useRef(data)
  useEffect(() => { latest.current = data })
  useEffect(() => {
    if (!on) return
    const press = e => {
      const d = latest.current, dir = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key]
      if (!dir || e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.target.closest?.('input, textarea, select, .seal-menu')) return
      if (!d?.live || d.game.preview || isOpening(d) || !canDrive(d.game.code, d.game.settings) || resting(d)) return
      e.preventDefault()
      if (dir > 0 && isRide(d)) return rideNext(d)
      if (dir > 0 ? canGoOn(d) : d.live.step > firstStep(d)) goTo(d, dir > 0 ? d.live.step + 1 : backIndex(d))
    }
    window.addEventListener('keydown', press)
    return () => window.removeEventListener('keydown', press)
  }, [on])
}

// These screens show the team's name in big letters as he says it.
const teamName = c => /^narrator\/(team-|key$)/.test(c.key)

// Father Christmas says who is choosing, once the lights have gone out.
function callsOut(data) {
  const { chooser, choices, final } = choiceAt(data)
  return chooser && choices.length > 1 && !final ? [chooser.team] : []
}

// The painting behind each part of the finale (scenes/Finale.jsx).
const FINALE_BG = { rest: 'village', home: 'stops/lightup-3', mailbox: 'stops/mailbox-1', verdict: 'stops/mailbox-1', key: 'stops/mailbox-1', gates: 'stops/northpole-1', northpole: 'stops/northpole-2', awards: 'stops/northpole-2' }

function Screen({ data, step, q, stop, sum, now }) {
  return (
    <>
      {step.type === 'lobby' && <Lobby data={data} />}
      {step.type === 'rollcall' && <RollCall data={data} now={now} />}
      {step.type === 'boarding' && <Boarding data={data} now={now} />}
      {step.type === 'intro' && (isRide(data)
        ? <Safely key={`ride${data.live.at}`} instead={<StoryTime t={now - data.live.at} voice={narratorOn(data.game)} />}><GrandRide data={data} now={now} voice={narratorOn(data.game)} /></Safely>
        : <StoryTime key={data.live.at} t={now - data.live.at} voice={narratorOn(data.game)} />)}
      {step.type === 'stop' && (step.stop === 'jar'
        ? <SweetShopArrival data={data} stop={stop} t={now - data.live.at} />
        : SCENES[step.stop] ? <Arrive key={data.live.at} stop={stop} set={SCENES[step.stop].set} />
        : <StopCard stop={stop} data={data} />)}
      {(step.type === 'q' || step.type === 'reveal') && q && <Question q={q} data={data} now={now} reveal={step.type === 'reveal'} />}
      {step.type === 'map' && <VillageNight key={data.live.at} data={data} t={now - data.live.at} />}
      {step.type === 'train' && <Train data={data} sum={sum} stop={stop} />}
      {!step.grand && ENDING[step.type]?.({ data, sum })}
      {step.grand && step.type !== 'awards' && <Safely key={step.type + data.live.at} instead={(ENDING[step.type] ?? ENDING.waiting)({ data, sum })}><Finale data={data} step={step} sum={sum} now={now} /></Safely>}
      {step.type === 'awards' && <Safely key={data.live.at} instead={<AwardsCard data={data} />}><Awards data={data} t={now - data.live.at} /></Safely>}
    </>
  )
}
// The short ending, one card at a time. It also stands in if a finale scene ever fails.
const ENDING = {
  mailbox: p => <Mailbox {...p} />,
  key: p => <KeyScene {...p} />,
  gates: p => <KeyScene {...p} />,
  northpole: p => <NorthPole {...p} />,
  waiting: () => <div className="tv-center"><div className="tv-card"><h1>The scores are sealed…</h1><p className="big">One last ride is waiting.</p></div></div>,
}
function Finale({ data, step, sum, now }) {
  const t = now - data.live.at
  // In a run-through he has just said his line on the platform.
  const pip = line => <PipBox line={data.game.preview?.arrive ? '' : line} />
  switch (step.type) {
    case 'rest': return <Rest />
    case 'home': return <TrainHome data={data} t={t} />
    case 'mailbox': return <MailboxScene data={data} pip={pip(PIP_MAIL)} />
    case 'verdict': return <Verdict data={data} t={t} />
    case 'key': return <GoldenKey data={data} sum={sum} t={t} />
    case 'gates': return <Gates data={data} sum={sum} t={t} pip={pip(PIP_KEY)} />
    default: return <Party data={data} sum={sum} />
  }
}
const SweetShopArrival = ({ data, stop, t }) => <ShopArrival key={data.live.at} stop={stop} q={data.deck.find(x => x.stop === 'jar')} t={t}><PuffHello t={t} met={rollsUp(data)} /></ShopArrival>

function Lobby({ data }) {
  const url = `${location.origin}${location.pathname}#/play/${data.game.code}`
  const [qr, setQr] = useState('')
  useEffect(() => { QRCode.toDataURL(url, { margin: 1, width: 360, color: { dark: '#2A1A33', light: '#FFF6E0' } }).then(setQr) }, [url])
  return (
    <div className="tv-center">
      <div className="tv-card lobby">
        <div>
          <h1>The {data.game.family} Christmas Village</h1>
          <p className="big">Scan with your phone to join, then tap your name.</p>
          <p className="mono">{url.replace(/^https?:\/\//, '')}</p>
        </div>
        {qr && <img src={qr} alt="QR code to join the game" className="qr" />}
      </div>
    </div>
  )
}

// A character says each new line once, and stops when they leave the screen.
function useHostVoice(who, line, turn) {
  const [voice, setVoice] = useState(showStarted)
  const key = [line].flat().join(' ')
  useEffect(() => { if (voice && key) hostSay(who, line, turn) }, [key, voice]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => hushHost(), [])
  return [voice, setVoice]
}

// The stop's own character explains the round as everyone walks in.
function Rules({ id }) {
  useEffect(() => {
    for (const [who, line] of RULES[id]) hostSay(who, line, 'queue')
    return () => hushHost()
  }, [id])
  return null
}

// Reads the question once, and again whenever the game master asks. Barnaby reads his along
// with the stories (CrierBox), so his is only for reading again: whatever has been told so far.
function Reader({ q, readAt, told, on }) {
  const { who, parts, plain } = readingOf(q)
  const heard = useRef(readAt)
  useEffect(() => {
    for (const [w, line] of helloOf(q)) hostSay(w, line, 'queue')
    if (on) hostSay(who, parts, 'queue', plain)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => hushHost(), [])
  useEffect(() => {
    if (!readAt || readAt === heard.current) return
    heard.current = readAt
    hostSay(who, [...parts, ...q.options?.slice(0, told).flatMap(taleLine) ?? []], 'now', plain)
  }, [readAt]) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}

const crewOf = (data, t) => t.members.filter(id => id !== t.captain).map(id => data.players.find(p => p.id === id)?.name).filter(Boolean)
const nameOfP = (data, id) => data.players.find(p => p.id === id)?.name ?? ''

// Conductor Orion welcomes everyone aboard and reads each captain and their crew.
function RollCall({ data, now }) {
  const teams = data.teams
  const lines = rollLines(data)
  const { starts } = timeline(lines.map(l => l.join(' ')), 2500, 5200)
  const t = now - data.live.at
  const shown = startedBy(starts, t)
  const [voice, setVoice] = useHostVoice('express', lines[shown - 1], 'queue')
  return (
    <div className="rollcall">
      <div className="rollcall-elf"><Character who="express" art="orion/orion" className="host-char orion" label={HOSTS.express.name} /></div>
      <div className="scroll-big">
        <div className="scroll-rod top" />
        <div className="scroll-paper" style={{ '--rows': teams.length }}>
          <h1>Roll Call</h1>
          <p className="small">for the Christmas Eve Express</p>
          <ol>
            {teams.map((t, i) => (
              <li key={t.id} className={i < shown ? 'on' : ''} style={{ borderColor: t.colour }}>
                <strong>Captain {nameOfP(data, t.captain) || '?'}</strong>
                <span>{crewOf(data, t).join(', ')}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="scroll-rod bottom" />
      </div>
      {!voice && 'speechSynthesis' in window && <button className="voice-btn" onClick={() => setVoice(true)}>🔊 Tap for {HOSTS.express.short}'s voice</button>}
    </div>
  )
}

// At the station: the roll call is posted on a sign, captains board with a crew photo,
// and each team's car joins the train in the order they finish.
function Boarding({ data, now }) {
  const url = `${location.origin}${location.pathname}#/board/${data.game.code}`
  const [qr, setQr] = useState('')
  useEffect(() => { QRCode.toDataURL(url, { margin: 1, width: 240, color: { dark: '#2A1A33', light: '#FFF6E0' } }).then(setQr) }, [url])
  const b = data.live.boarded ?? {}
  const aboard = data.teams.filter(t => b[t.id]?.at != null).sort((x, y) => b[x.id].at - b[y.id].at)
  const latest = [...aboard].reverse().find(t => b[t.id].photo)
  const fresh = latest && now - (b[latest.id].photoAt ?? b[latest.id].at ?? 0) < 9000
  return (
    <div className="boarding">
      <div className="station-sign">
        <h2>Roll Call</h2>
        {data.teams.map(t => (
          <div key={t.id} className={`sign-row${b[t.id]?.at != null ? ' aboard' : ''}`} style={{ '--team': t.colour }}>
            {b[t.id]?.photo ? <img src={b[t.id].photo} alt="" /> : b[t.id]?.name ? <img src={teamArt(t, data.game)} alt="" onError={e => { e.currentTarget.style.visibility = 'hidden' }} /> : <span className="sign-dot" style={{ background: t.colour }} />}
            <span><strong>{nameOfP(data, t.captain) || t.name}</strong>{b[t.id]?.at != null ? <em> · {t.name}</em> : b[t.id]?.name ? <em> · {t.name}, taking photo…</em> : <em> · waiting…</em>}</span>
            {b[t.id]?.at != null && <span className="tick">✓</span>}
          </div>
        ))}
      </div>
      <div className="board-qr">
        <p><strong>Captains!</strong> Tap the link in your text, or scan here.</p>
        {qr && <img src={qr} alt="QR code for captains to board" />}
        <p className="big">{aboard.length} of {data.teams.length} aboard</p>
      </div>
      {fresh && <div className="polaroid" key={latest.id}><img src={b[latest.id].photo} alt={`${latest.name} crew photo`} /><span>{latest.name}</span></div>}
      <div className="boarding-train" style={{ width: `${trainWidth(aboard.length) / trainWidth(Math.max(data.teams.length, 4)) * 95}vw` }}><MagicTrain key={aboard.length} teams={aboard} rails={false} game={data.game} /></div>
    </div>
  )
}

function StopCard({ stop, data }) {
  return (
    <div className="tv-center">
      <div className="tv-card stopcard">
        <p className="kicker">Next stop</p>
        <h1>{stop.name}</h1>
        <p className="big">{stop.place}</p>
        <p className="what">{stop.what}</p>
        {stop.id === 'snowball' && data.game.settings.bet && <p className="big">Place your bet on your phones: up to 5 points. Win it or lose it!</p>}
      </div>
    </div>
  )
}

// The storybook narrator reads each new screen aloud once, after `wait` seconds of music.
function NarratorCue({ on, line, id, wait }) {
  useEffect(() => {
    if (!on) return
    if (!line) return stopNarrator() // a character has the floor now
    if (!wait) return narrate(line, id)
    const t = setTimeout(() => narrate(line, id), wait * 1000)
    return () => clearTimeout(t)
  }, [on, line, id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => stopNarrator(), [])
  useEffect(() => { if (!on) stopNarrator() }, [on])
  return null
}
function Timer({ left, total }) {
  const pct = total ? left / total : 0
  return (
    <div className={`bauble ${left <= 5 ? 'hurry' : ''}`} aria-label={`${left} seconds left`}>
      <svg viewBox="0 0 100 110"><rect x="42" y="0" width="16" height="12" rx="2" fill="#C9A43A" /><circle cx="50" cy="62" r="44" fill="#B0123F" /><circle cx="50" cy="62" r="44" fill="none" stroke="#FFC94A" strokeWidth="6" strokeDasharray={`${pct * 276} 276`} transform="rotate(-90 50 62)" /></svg>
      <span>{left}</span>
    </div>
  )
}

function Question({ q, data, now, reveal }) {
  const live = data.live
  const teams = data.teams
  const ans = live.answers[q.id] ?? {}
  // Whatever is still being said belongs to this screen, and stops with it.
  useEffect(() => () => hushHost(), [q.id, reveal])
  const left = timeLeft(live, now) ?? 0
  const clue = reveal ? q.clues?.length - 1 : clueIndex(q, live, now)
  const pts = reveal ? scoreQuestion(q, ans, teams, live.votes[q.id], live.bets) : null
  const votes = live.votes[q.id] ?? {}
  const top = q.kind === 'poll' && reveal ? pollTop(q, votes) : []
  const zoom = q.zoom && !reveal ? Math.max(1, 5 - 4 * ((now - live.at) / (q.seconds * 1000))) : 1
  const reader = !reveal && readingOf(q) && <Reader key={q.id} q={q} readAt={live.readAt} told={q.stop === 'tales' ? startedBy(storyTimes(q).starts, now - live.at) : 0} on={!ASKS_IN_BOX.includes(q.stop)} />
  // Played as a scene: the question is on a sign in the shop, not on a card over it.
  if (q.stop === 'jar') return (
    <SweetShop q={q} teams={teams} answers={ans} points={pts} left={left} turned={reveal || now - live.at >= TURN_AT} reveal={reveal} game={data.game}>
      <PuffBox q={q} reveal={reveal} now={now} at={live.at} winners={reveal ? winnersOf(q, ans, teams, votes, live.bets) : []} lastLock={Math.max(0, ...Object.values(ans).filter(a => a.locked).map(a => a.at ?? 0))} />
      {reader}
    </SweetShop>
  )
  const host = {
    tales: () => <CrierBox q={q} reveal={reveal} now={now} at={live.at} />,
    portraits: () => <FlashBox q={q} reveal={reveal} now={now} at={live.at} />,
    globe: () => <TillyBox q={q} reveal={reveal} now={now} at={live.at} clue={clue} />,
    carols: () => <FiggyBox q={q} team={teams.find(t => t.id === q.team)} votes={votes} reveal={reveal} now={now} singAt={live.q === q.id ? live.singAt : null} at={live.at} />,
  }[q.stop]?.() ?? (READERS.includes(q.stop) && <HostBox q={q} reveal={reveal} />)
  const flash = q.stop === 'portraits' && reveal && !q.remembering && <div className="soft-flash" key={q.id} />
  const studio = q.kind === 'sing' && <Studio key={q.id} q={q} team={teams.find(t => t.id === q.team)} votes={votes} reveal={reveal} singing={live.singAt != null && live.q === q.id} game={data.game} playAt={live.playAt} data={data} />
  if (SCENES[q.stop]) {
    const { Scene } = SCENES[q.stop]
    const round = data.deck.filter(x => x.stop === q.stop)
    return (
      <Scene q={q} reveal={reveal} clock={!reveal && <Timer left={left} total={q.seconds} />}
        crew={{ teams, answers: ans, points: pts, reveal, game: data.game }}
        clue={clue}
        before={round.filter(x => live.revealed[x.id] && x.id !== q.id).slice(-2).reverse()}
        told={q.stop === 'tales' ? startedBy(storyTimes(q).starts, now - live.at) : 0}
        lights={q.stop === 'lightup' ? townLights(data) : []} finished={reveal && round.at(-1) === q}
        song={studio} team={teams.find(t => t.id === q.team)}
        after={<>{host}{reader}{flash}</>} />
    )
  }
  return (
    <div className={`tv-q${host ? ' with-crier' : ''}`}>
      <div className="tv-card qcard">
        {q.remembering && <div className="remembering">✦ In loving memory of {q.remembering.join(' and ')} ✦</div>}
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <h2 className="prompt"><Lit text={q.prompt} /></h2>
          {!reveal && q.kind !== 'sing' && <Timer left={left} total={q.seconds} />}
        </div>
        {q.quote && <blockquote className="letter">"{q.quote}"</blockquote>}
        {q.img && !['portraits', 'globe'].includes(q.stop) && <div className="qimg"><img src={q.img} alt="" style={{ transform: `scale(${zoom})` }} /></div>}
        {q.stop === 'portraits' && (
          <div className={`portrait-frame${reveal ? ' revealed' : ''}`}>
            <img src={q.img} alt="" />
            {reveal && <div className="portrait-name">{q.options.find(o => o.id === q.answer)?.label}</div>}
          </div>
        )}
        {studio}
        {q.globe && <SnowGlobe q={q} reveal={reveal} clue={clue} />}
        {q.kind === 'clues' && !q.globe && <ol className="clues">{q.clues.slice(0, clue + 1).map((c, i) => <li key={i}>{c}</li>)}</ol>}
        {q.kind === 'number' && reveal && <p className="answer-big">{q.answer}</p>}
        {q.kind === 'order' && <Ornaments q={q} reveal={reveal} />}
        {q.stop === 'tales' && <Stories q={q} reveal={reveal} now={now} at={live.at} />}
        {['choice', 'clues', 'poll'].includes(q.kind) && q.stop !== 'tales' && (
          <div className={`options n${q.options.length}`}>
            {q.options.map((o, i) => {
              const right = reveal && (q.kind === 'poll' ? top.includes(o.id) : o.id === q.answer)
              const n = Object.values(votes).filter(v => v === o.id).length
              return <div key={o.id} className={`opt ${right ? 'right' : ''} ${reveal && !right ? 'dim' : ''}`}><span className="orn">{String.fromCharCode(65 + i)}</span>{o.label}{q.kind === 'poll' && reveal && <span className="votes">{n} votes</span>}</div>
            })}
          </div>
        )}
      </div>
      <div className="lockrow">
        {teams.map(t => {
          const a = ans[t.id]
          return (
            <div key={t.id} className={`lock ${a?.locked ? 'on' : ''}`} style={{ borderColor: t.colour }}>
              <span className="dot" style={{ background: t.colour }} />{t.name}
              {!reveal && <span className="small">{a?.locked ? ' locked' : a ? ' thinking' : ''}</span>}
              {reveal && <strong className={pts[t.id] > 0 ? 'plus' : ''}> {pts[t.id] > 0 ? '★' : pts[t.id] < 0 ? '✗' : ''}</strong>}
              {reveal && q.kind === 'number' && a && <span className="small"> ({a.value})</span>}
            </div>
          )
        })}
      </div>
      {q.stop === 'lightup' && <TownTree data={data} />}
      {host}
      {reader}
      {flash}
    </div>
  )
}

// Yule Never Believe It: Barnaby reads the three stories one by one, then stamps the fib.
function Stories({ q, reveal, now, at }) {
  const shown = reveal ? q.options.length : startedBy(storyTimes(q).starts, now - at)
  return (
    <div className="stories">
      {q.options.map((o, i) => {
        const fib = reveal && o.id === q.answer
        return (
          <div key={o.id} className={`story ${i < shown ? 'on' : ''} ${fib ? 'fib' : ''} ${reveal && !fib ? 'true' : ''}`}>
            <span className="orn">{String.fromCharCode(65 + i)}</span>
            <span className="story-text">{o.label}</span>
            {fib && <span className="fib-stamp">FIB!</span>}
            {reveal && !fib && <span className="true-tag">✓ true</span>}
          </div>
        )
      })}
    </div>
  )
}

function CrierBox({ q, reveal, now, at }) {
  const t = now - at
  const { starts, end } = storyTimes(q)
  const told = startedBy(starts, t)
  const line = reveal ? crierFib(q) : told < 1 ? crierOpen(q) : t < end ? `Tale number ${told}!` : ASK
  const story = reveal ? answerOf(q).parts : t >= end ? line : told < 1 ? [line, ...readingOf(q).parts] : taleLine(q.options[told - 1], told - 1)
  const [voice, setVoice] = useHostVoice('tales', story, reveal ? 'now' : 'queue')
  return (
    <div className="crier-box">
      <div className="crier-bubble" key={line}>{line}</div>
      <Character who="tales" art="crier/crier" className={`crier${(reveal ? t < 2400 : told < 1) ? ' ringing' : ''}`} label="Barnaby the town crier" />
      {!voice && 'speechSynthesis' in window && <button className="voice-btn" onClick={() => setVoice(true)}>🔊 {HOSTS.tales.short}'s voice</button>}
    </div>
  )
}

// Miss Puff welcomes everyone into her shop, then walks over to her sign (shop.css).
// If she met the train, she's said welcome already and has a sweet instead.
function PuffHello({ t, met }) {
  const H = HOSTS.jar
  const words = met ? SNEAK[1] : PUFF_OPEN
  const line = t >= HELLO_AT ? words : ''
  const [voice, setVoice] = useHostVoice('jar', line, 'queue')
  return (
    <div className={`crier-box${t >= HELLO_AT && t < WALK_AT ? '' : ' hush'}`}>
      <div className="crier-bubble">{words}</div>
      <div className="puff-steps"><Character who="jar" art="puff/puff" className="host-char" label={H.name} /></div>
      {!voice && 'speechSynthesis' in window && <button className="voice-btn" onClick={() => setVoice(true)}>🔊 {H.short}'s voice</button>}
    </div>
  )
}

// Peppermint Predictions: Miss Puff sneaks sweets while teams guess, gasps when a
// team locks in, then tips out the jar over the closest team.
function PuffBox({ q, reveal, now, at, winners, lastLock }) {
  const t = now - at
  const H = HOSTS.jar
  const gasping = !reveal && lastLock > 0 && now - lastLock < 4500
  const line = reveal ? puffReveal(q, winners, lastLock > 0) : gasping ? PUFF_GASP : t < 7000 ? '' : puffDuring(q, Math.floor(t / 7000))
  const [voice, setVoice] = useHostVoice('jar', reveal && !q.remembering ? [ANSWER, line] : line, reveal ? 'now' : 'chat')
  // Her speech bubble steps aside while she reads the sign out, and between her bits of chat.
  const reading = !reveal && t < sayMs(readingOf(q).parts.join(' '))
  const hush = reading || !line || (!reveal && !gasping && t % 7000 > 4800)
  return (
    <div className={`crier-box${reading ? ' reading' : ''}${hush ? ' hush' : ''}`}>
      {line && <div className="crier-bubble" key={line}>{line}</div>}
      <Character who="jar" art="puff/puff" className={`host-char puff${reveal ? ' tipping' : ''}`} label={H.name} />
      {!voice && 'speechSynthesis' in window && <button className="voice-btn" onClick={() => setVoice(true)}>🔊 {H.short}'s voice</button>}
    </div>
  )
}

// Baby, It's Cold Outside: Monsieur Flashbulb fusses under his camera cloth while
// teams guess, then one soft flash and the grown-up's name appears.
function FlashBox({ q, reveal, now, at }) {
  const t = now - at
  const H = HOSTS.portraits
  const name = q.options.find(o => o.id === q.answer)?.label ?? ''
  const line = reveal ? flashReveal(q, name) : t < 6500 ? (q.first ? flashOpen() : BABY_ASK) : flashDuring(q, Math.floor(t / 6500))
  const [voice, setVoice] = useHostVoice('portraits', reveal ? answerOf(q).parts : line, reveal ? 'now' : t < 6500 ? 'queue' : 'chat')
  return (
    <div className="crier-box">
      <div className="crier-bubble" key={line}>{line}</div>
      <Character who="portraits" art="flashbulb/flashbulb" className={`host-char flashbulb${reveal && !q.remembering ? ' flashing' : ''}`} label={H.name} />
      {!voice && 'speechSynthesis' in window && <button className="voice-btn" onClick={() => setVoice(true)}>🔊 {H.short}'s voice</button>}
    </div>
  )
}

// The characters who say hello and read the questions, and stand by while teams answer.
const READERS = ['letters', 'lightup', 'trim', 'snowball']
function HostBox({ q, reveal }) {
  // The bubble shows their hello while it's being said. The question is already on the set.
  useHostVoice(answerOf(q).who, reveal ? answerOf(q).parts : '', 'now')
  const saying = speaker()?.line
  const hello = !reveal && helloOf(q).find(([, line]) => sayable(line) === saying)
  return (
    <div className={`crier-box at-${q.stop}`}>
      {hello && <div className={`crier-bubble by-${hello[0]}`} key={hello[1]}>{hello[1]}</div>}
      {STANDS[q.stop]()}
    </div>
  )
}

// Pip at the Enchanted Mailbox, and at the gates of the North Pole.
function PipBox({ line = '' }) {
  const [voice, setVoice] = useHostVoice('pip', line, 'queue')
  return (
    <div className="crier-box at-mailbox">
      {line && <div className="crier-bubble">{line}</div>}
      <Character who="pip" art="elf/pip" className="elf" label={HOSTS.mailbox.name} />
      {line && !voice && 'speechSynthesis' in window && <button className="voice-btn" onClick={() => setVoice(true)}>🔊 {HOSTS.mailbox.short}'s voice</button>}
    </div>
  )
}

// Snow Globe Memories: the photo sits inside a glass globe behind swirling snow that
// thins out stage by stage, and clears completely on the reveal.
function SnowGlobe({ q, reveal, clue }) {
  const stage = reveal ? 4 : clue
  return (
    <div className={`snow-globe stage-${stage}`}>
      <div className="globe-glass" key={stage}>
        <img src={q.img} alt="" />
        <div className="globe-snow" aria-hidden="true">
          {Array.from({ length: 70 }, (_, i) => <span key={i} style={{ left: `${(i * 41) % 100}%`, top: `${(i * 23) % 100}%`, animationDelay: `${(i % 14) * -0.4}s`, width: `${10 + (i % 5) * 6}px`, height: `${10 + (i % 5) * 6}px` }} />)}
        </div>
        <div className="globe-shine" />
      </div>
      <div className="globe-base">{reveal ? q.options.find(o => o.id === q.answer)?.label : '❄ ❄ ❄'}</div>
    </div>
  )
}

function TillyBox({ q, reveal, now, at, clue }) {
  const t = now - at
  const H = HOSTS.globe
  const name = q.options.find(o => o.id === q.answer)?.label ?? ''
  const line = reveal ? tillyReveal(q, name) : t < 6500 ? (q.first ? tillyOpen() : GLOBE_ASK) : tillyDuring(q, clue)
  const [voice, setVoice] = useHostVoice('globe', reveal ? answerOf(q).parts : line, reveal ? 'now' : t < 6500 ? 'queue' : 'chat')
  return (
    <div className="crier-box">
      <div className="crier-bubble" key={line}>{line}</div>
      <Character who="globe" art="tilly/tilly" className="host-char tilly" label={H.name} />
      {!voice && 'speechSynthesis' in window && <button className="voice-btn" onClick={() => setVoice(true)}>🔊 {H.short}'s voice</button>}
    </div>
  )
}

// Cardinal Carol-oke with the Studio: both recordings of the song play in perfect
// time on this laptop, the lyrics light up to the music, and at the team's line the
// singer fades out while the band plays on. Songs without Studio files fall back to
// YouTube or the music app (Lyrics below).
function Studio(props) {
  const { q, game, playAt, reveal, singing } = props
  const [rec, setRec] = useState(undefined)
  const [mix, setMix] = useState(null)
  const [tick, setTick] = useState(0)
  const sent = useRef(false)
  const moved = useRef(false)
  const [paused, setPaused] = useState(null)
  const [doneAt, setDoneAt] = useState(null)
  useEffect(() => {
    let on = true
    loadStudio(game.studioCode ?? game.code, q.song.title).then(async r => {
      if (!on) return
      if (!studioStatus(r).ready) return setRec(null)
      const [v, i] = await Promise.all([decode(r.vocal), decode(r.inst)])
      if (!on) return
      setRec(r); setMix(new Mix(v, i))
      if (isHost(game.code)) setLive(game.code, { studioQ: q.id })
    }).catch(() => on && setRec(null))
    return () => { on = false }
  }, [game.code, game.studioCode, q.id, q.song.title])
  useEffect(() => () => mix?.stop(), [mix])
  const begin = () => { if (mix && rec) { mix.play(startOf(rec), dropOf(rec), endOf(rec)); sent.current = false; setPaused(null); setDoneAt(null) } }
  // Safety net: pause and carry on from the same spot.
  const pause = () => { const p = mix?.pos(); if (p == null) return; mix.stop(); setPaused(p) }
  const resume = async () => { await unlockAudio(); mix.play(paused, dropOf(rec), endOf(rec)); setPaused(null) }
  const host = isHost(game.code)
  const data = props.data
  // Commands from the game master's phone: pause, keep going, start over.
  const cmd = data?.live?.studioCmd
  const seen = useRef(cmd?.at ?? 0)
  useEffect(() => {
    if (!cmd || cmd.at <= seen.current || cmd.q !== q.id || !mix || !rec) return
    seen.current = cmd.at
    unlockAudio().then(() => {
      if (cmd.kind === 'pause' && mix.playing()) pause()
      else if (cmd.kind === 'resume' && paused != null) resume()
      else if (cmd.kind === 'restart') begin()
    })
  }, [cmd?.at, mix, rec]) // eslint-disable-line react-hooks/exhaustive-deps
  const stepNow = data?.live?.step
  const start = async () => { await unlockAudio(); begin(); setTick(Date.now()) }
  // The game master's "Play on the TV" button.
  useEffect(() => { if (playAt && mix && rec && !reveal) unlockAudio().then(begin) }, [playAt, mix, rec]) // eslint-disable-line react-hooks/exhaustive-deps
  // Where the singing is right now, for the words and the bell. They ask at every screen refresh.
  const nudge = nudgeOf(game)
  const getPos = useCallback(() => { const p = mix?.pos() ?? paused; return p == null ? null : p + nudge }, [mix, paused, nudge])
  // Keep an eye on the song: call for the team at the drop, and end it.
  useEffect(() => {
    if (!mix) return
    const id = setInterval(() => {
      setTick(Date.now())
      const p = mix.pos()
      if (p != null && rec && p >= dropOf(rec) && !sent.current && !singing && isHost(game.code)) { sent.current = true; setLive(game.code, { singAt: clockNow() }) }
      // The song has finished: start the voting countdown.
      if (p != null && rec && p >= endOf(rec) + 2.2) { mix.stop(); setDoneAt(d => d ?? Date.now()) }
    }, 80)
    return () => clearInterval(id)
  }, [mix, rec, singing, game.code])
  // Runs itself like a movie: after the song, voting time, then the answer and stars,
  // then on to the next team's song (which waits for Play). Only the TV laptop moves the night.
  const VOTE_S = 15, SHOW_S = 12
  const left = doneAt ? Math.max(0, VOTE_S - Math.floor((tick - doneAt) / 1000)) : null
  useEffect(() => {
    if (!host || !data || reveal || !doneAt || moved.current) return
    const id = setTimeout(() => { if (!clockHeld() && current(data).step.q === q.id && data.live.step === stepNow) { moved.current = true; goTo(data, stepNow + 1) } }, VOTE_S * 1000 - (Date.now() - doneAt))
    return () => clearTimeout(id)
  }, [host, data, reveal, doneAt, q.id, stepNow])
  useEffect(() => {
    if (!host || !data || !reveal) return
    const { steps } = current(data), nx = steps[stepNow + 1]
    const nq = nx?.type === 'q' ? data.deck.find(x => x.id === nx.q) : null
    if (nq?.kind !== 'sing') return
    // Timed from when the answer went up, so a TV refresh doesn't restart the wait.
    const id = setTimeout(() => { if (!clockHeld() && data.live.step === stepNow) goTo(data, stepNow + 1) }, Math.max(500, SHOW_S * 1000 - (clockNow() - (data.live.at ?? clockNow()))))
    return () => clearTimeout(id)
  }, [host, data, reveal, stepNow])
  // Figgy conducts to the beat while the music plays.
  const pos = mix?.pos()
  const on = pos != null && rec && pos < endOf(rec) + 2
  useEffect(() => {
    const el = document.documentElement
    el.style.setProperty('--beat', `${(60 / (rec?.bpm || 100)) * 2}s`)
    el.classList.toggle('conducting', !!on)
    return () => el.classList.remove('conducting')
  }, [on, rec?.bpm])
  const playing = mix?.playing() || paused != null
  if (rec === undefined) return <div className="lyrics"><div className="lyrics-title">🎵 {q.song.title}</div></div>
  if (!rec) return <Lyrics {...props} />
  return (
    <div className="lyrics studio-tv">
      <div className="lyrics-title">🎵 {q.song.title}</div>
      {!reveal && !doneAt && !playing && props.team && <div className="singing-team">{props.team.name}</div>}
      {!reveal && !doneAt && playing && <Karaoke rec={rec} getPos={getPos} big hide={!!game.settings?.carolHideLine} />}
      {!reveal && !mix.playing() && paused == null && !doneAt && <button className="btn gold tv-play" onClick={start}>▶ Play</button>}
      {!reveal && paused != null && <button className="btn gold tv-play" onClick={resume}>▶ Keep going</button>}
      {!reveal && doneAt && <div className="vote-count">⭐ Rate them! {left}</div>}
      {!reveal && host && (mix.playing() || paused != null || doneAt) && <div className="tv-safety">
        {mix.playing() && <button className="btn ghost small" onClick={pause}>⏸ Pause</button>}
        <button className="btn ghost small" onClick={begin}>↺ Start over</button>
        {data && <button className="btn ghost small" onClick={() => { mix.stop(); goTo(data, skipIndex(data)) }}>⏭ Skip this team</button>}
      </div>}
      {!reveal && mix.playing() && !audioOn() && <button className="btn gold tv-play" onClick={start}>🔊 Click once to let the music play</button>}
      {singing && !reveal && <div className="star-count">Everyone else: rate them on your phone · {Object.keys(props.votes).length} in</div>}
      {/* The team's line, if it was a secret until now. */}
      {reveal && <div>{game.settings?.carolHideLine && <Karaoke rec={rec} answer big />}<StarResult {...props} /></div>}
    </div>
  )
}

function StarResult({ q, team, votes }) {
  const sc = singScore(q, team, votes)
  return (
    <div className="star-result">
      <span className="stars" aria-label={`${sc.avg.toFixed(1)} stars`}>{[1, 2, 3, 4, 5].map(k => <span key={k} className={k <= Math.round(sc.avg) ? 'on' : ''}>★</span>)}</span>
    </div>
  )
}

// Cardinal Carol-oke: the music plays from the game master's music app. When they
// pause it and press Sing, the TV calls for the next line, then shows the stars.
function Lyrics({ q, team, votes, reveal, singing, game, playAt }) {
  const n = Object.keys(votes).length
  const app = appOf(game.settings)
  const yt = app.id === 'youtube' ? youtubeId(q.song.link) : null
  const player = useRef(null)
  // The game master's "Play on the TV" button starts YouTube here.
  useEffect(() => { if (playAt && !reveal) player.current?.play() }, [playAt, reveal])
  // When the video stops at the pause time, the TV calls for the next line by itself.
  const ended = () => { if (!singing && isHost(game.code)) setLive(game.code, { singAt: clockNow() }) }
  return (
    <div className="lyrics">
      <div className="lyrics-title">🎵 {q.song.title}</div>
      {yt && !reveal && !watching && <YouTubePlayer key={yt} ref={player} id={yt} end={pauseSeconds(q.song.pause)} onEnded={ended} className="tv-yt" />}
      {!yt && !singing && !reveal && <div className="small" style={{ opacity: .8 }}>Music from {app.label}</div>}
      {q.song.studio && !reveal && <div className="studio-warn tv">⚠ This song’s Studio files aren’t on this laptop, so it plays from {yt ? 'YouTube' : app.label} instead.</div>}
      {!singing && !reveal && <div className="lyric now">♪ Sing along ♪</div>}
      {singing && !reveal && <div className="lyric mystery">🎤 Your turn!</div>}
      {singing && !reveal && <div className="star-count">Everyone else: rate them on your phone · {n} {n === 1 ? 'rating' : 'ratings'} in</div>}
      {reveal && <StarResult q={q} team={team} votes={votes} />}
    </div>
  )
}

function FiggyBox({ q, team, votes, reveal, now, at, singAt }) {
  const H = HOSTS.carols
  const tn = team?.name ?? 'team'
  const ts = singAt != null ? now - singAt : null
  const t = ts ?? now - at
  // He lets the music play, then asks for the stars once it stops.
  const playing = document.documentElement.classList.contains('conducting')
  const [stopped, setStopped] = useState(null)
  useEffect(() => { setStopped(singAt == null || playing ? null : clockNow()) }, [singAt, playing])
  const after = stopped == null ? -1 : now - Math.max(stopped, singAt + 6000)
  const line = reveal ? figgyReveal(singScore(q, team, votes).points)
    : ts == null ? figgyOpen(q, tn)
    : after < 0 ? figgyYourTurn(tn)
    : figgyDuring(q, Math.floor(after / 7000))
  const [voice, setVoice] = useHostVoice('carols', line, reveal || (ts != null && after < 0) ? 'now' : ts == null ? 'queue' : 'chat')
  const talking = reveal ? t < 3800 : after < 0 ? t % 7000 < 2600 : after % 7000 < 2600
  return (
    <div className="crier-box">
      <div className="crier-bubble sung" key={line}>{line}</div>
      <Character who="carols" art="figgy/figgy" className={`host-char figgy${reveal ? ' bravo' : ''}`} label={H.name} />
      {talking && <div className="notes" aria-hidden="true"><span>♪</span><span>♫</span><span>♪</span></div>}
      {!voice && 'speechSynthesis' in window && <button className="voice-btn" onClick={() => setVoice(true)}>🔊 {H.short}'s voice</button>}
    </div>
  )
}

// The Perfect Tree: ornaments glide into the right order and spin on the reveal.
function Ornaments({ q, reveal }) {
  const order = reveal ? q.answer : q.options.map(o => o.id)
  const cols = ['#FF1FA8', '#FFB23A', '#22D3F5', '#2EE08A']
  return (
    <div className="forest">
      {order.map((id, i) => {
        const o = q.options.find(x => x.id === id)
        return (
          <div key={id} className={`ftree ${reveal ? 'spin' : ''}`} style={{ '--h': `${150 + ((i * 53) % 70)}px`, animationDelay: `${i * 0.35}s` }}>
            <svg viewBox="0 0 100 130" aria-hidden="true"><path d="M50 4 L88 104 H12 Z" fill="#1E6B45" /><path d="M50 4 L72 62 H28 Z" fill="#2A8A58" /><rect x="44" y="104" width="12" height="18" fill="#6B3E1E" /><circle cx="50" cy="66" r="16" fill={cols[i % 4]} stroke="#fff6e0" strokeWidth="3" /></svg>
            {reveal && <span className="rank">{i + 1}</span>}
            <span className="flabel">{o?.label}</span>
          </div>
        )
      })}
    </div>
  )
}

// Light Up the Town Tree: each right answer lights a strand in that team's colour.
// A light for every right answer so far, in the team's colour.
function townLights(data) {
  const qs = data.deck.filter(q => q.stop === 'lightup' && data.live.revealed[q.id])
  const strands = []
  for (const q of qs) {
    const p = scoreQuestion(q, data.live.answers[q.id], data.teams)
    for (const t of data.teams) if (p[t.id] > 0) strands.push(t.colour)
  }
  return strands
}

function TownTree({ data }) {
  const strands = townLights(data)
  const rows = 6
  return (
    <svg className="towntree" viewBox="0 0 200 240" aria-hidden="true">
      <path d="M100 10 L180 200 H20 Z" fill="#174F33" />
      {Array.from({ length: rows }, (_, r) => {
        const y = 40 + r * 28, half = 12 + r * 13
        return Array.from({ length: 5 + r }, (_, k) => {
          const idx = (r * (r + 9)) / 2 + k
          const c = strands[idx % Math.max(1, strands.length)]
          const lit = idx < strands.length
          return <circle key={`${r}-${k}`} cx={100 - half + (k * 2 * half) / (4 + r)} cy={y + ((k % 2) * 6)} r="5" fill={lit ? c : '#3a4a3f'} className={lit ? 'glow' : ''} />
        })
      })}
      <polygon points="100,0 106,14 121,14 109,22 114,36 100,27 86,36 91,22 79,14 94,14" fill={strands.length ? '#FFC94A' : '#7a6a3a'} />
      <rect x="90" y="200" width="20" height="26" fill="#6B3E1E" />
    </svg>
  )
}

function Train({ data, sum, stop }) {
  const order = trainOrder(sum, data.teams)
  const top = leadersOf(sum, data.teams).map(t => t.name)
  const { steps } = current(data), then = data.live.maps && steps[data.live.step + 1]
  const next = then?.type === 'stop' && STOPS.find(s => s.id === then.stop)
  return (
    <div className="tv-center">
      <div className="tv-card wide train-card">
        <p className="kicker">Leaving {stop?.place ?? 'the station'}. {next ? `Next stop: ${next.place}!` : 'All aboard!'}</p>
        <h1>{top.length > 2 ? `It's a ${top.length}-way tie for Conductor!` : top.length > 1 ? `${top.join(' and ')} are tied as Conductors!` : `${top[0]} are our Conductors!`}</h1>
        {data.live.trainTip
          ? <p className="train-tip">🚂 The cars are in order of total points so far. Most points rides up front, fewest at the back. The scores stay secret until the end!</p>
          : <p className="train-go">Great job! Now, lead us to our next stop!</p>}
        <MagicTrain teams={order} sum={sum} game={data.game} />
      </div>
    </div>
  )
}

function Mailbox({ data }) {
  return (
    <div className="tv-center with-pip">
      <div className="tv-card wide">
        <h1>The Enchanted Mailbox</h1>
        <p className="big">Every crew posts its Memory Scroll. The mailbox reads them one by one…</p>
        <div className="scrolls">
          {data.teams.map((t, i) => <div key={t.id} className="scroll" style={{ animationDelay: `${i * 1.2}s`, borderColor: t.colour }}><strong>{t.name}</strong></div>)}
        </div>
      </div>
      <PipBox line={data.game.preview?.arrive ? '' : PIP_MAIL} />
    </div>
  )
}

function KeyScene({ data, sum }) {
  const top = trainOrder(sum, data.teams)
  const best = sum[top[0]?.id]
  const winners = top.filter(t => sum[t.id] === best)
  return (
    <div className="tv-center with-pip">
      <div className="tv-card keycard">
        <svg className="key" viewBox="0 0 120 60" aria-hidden="true"><circle cx="24" cy="30" r="18" fill="none" stroke="#FFC94A" strokeWidth="8" /><rect x="40" y="26" width="70" height="8" rx="3" fill="#FFC94A" /><rect x="88" y="34" width="8" height="14" fill="#FFC94A" /><rect x="100" y="34" width="8" height="10" fill="#FFC94A" /></svg>
        <p className="kicker">The Golden Key goes to</p>
        <h1>{winners.map(t => t.name).join(' and ')}!</h1>
        <p className="big">{pointsText(best ?? 0)}{winners.length > 1 ? ' each' : ''}</p>
        <p>{top.filter(t => !winners.includes(t)).map(t => `${t.name} ${sum[t.id]}`).join(' · ')}</p>
      </div>
      <PipBox line={PIP_KEY} />
    </div>
  )
}

function NorthPole({ data, sum }) {
  const top = trainOrder(sum, data.teams)
  const best = sum[top[0]?.id]
  const winners = top.filter(t => sum[t.id] === best)
  return (
    <div className="northpole">
      <div className="aurora" aria-hidden="true" />
      <div className="tv-center with-pip">
        <div className="tv-card">
          <p className="kicker">The village melts away into…</p>
          <h1>The North Pole!</h1>
          <p className="big">{winners.map(t => t.name).join(' and ')} saved Christmas in the {data.game.family} Christmas Village.</p>
          <p>{winners.flatMap(t => t.members).map(id => data.players.find(p => p.id === id)?.name).filter(Boolean).join(' · ')}</p>
        </div>
      </div>
      <PipBox />
    </div>
  )
}

function FixLog({ live, teams, now }) {
  const recent = (live.adjust ?? []).filter(a => now - a.at < 12000)
  if (!recent.length) return null
  return <div className="fixlog">{recent.map(a => <div key={a.at}>The game master gave {teams.find(t => t.id === a.team)?.name} extra points for {a.reason}</div>)}</div>
}
