// Joining from a phone (lib/opening.js): a welcome, your name, your team, one photo, one
// mascot, and Orion says which place you came in. Everyone on a team sees the same screen,
// so it doesn't matter whose phone takes the picture.
import { useEffect, useRef, useState } from 'react'
import { join, board, uploadPhoto } from '../lib/store.js'
import { shrinkPhoto } from '../lib/useGame.js'
import { teamOf } from '../lib/teams.js'
import { teamArt } from '../lib/challenges.js'
import { mascotsFor, mascotArt } from '../lib/mascots.js'
import { hostSay } from '../lib/hostVoice.js'
import { ORION } from '../lib/hosts.js'
import { openingOf, playersOf, crews, placeOf } from '../lib/opening.js'
import { watching } from '../lib/watch.js'
import { useShared } from '../lib/phoneLine.js'
import AskScreen from '../components/AskScreen.jsx'
import GoldPlay, { Sparkles } from './GoldPlay.jsx'

const ordinal = n => n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? 'th')
const listed = names => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`)

export default function JoinOpening({ data, me, pickMe, now }) {
  const { code } = data.game, { stage, night } = openingOf(data)
  const people = playersOf(data)
  const player = people.find(p => p.id === me?.id)
  const inNow = player && data.live.joined?.[player.id] != null
  const [welcomed, setWelcomed] = useState(false)
  if (stage !== 'join' && stage !== 'done') return (
    <AskScreen key="soon" scene="station" who="orion" name="Conductor Orion" look="tall mid" title="You’re early!"><p>Find a seat. This page opens by itself when it’s time.</p></AskScreen>
  )
  if (!inNow && !welcomed) return (
    <AskScreen key="hello" who="orion" name="Conductor Orion" look="tall mid magic" title={`Welcome to the ${data.game.family} Christmas Village`} actions={<GoldPlay label="Play" onClick={() => (watching && player ? join(code, player.id) : setWelcomed(true))} />}>
      <Sparkles />
    </AskScreen>
  )
  if (!inNow) return <Names key="names" data={data} people={people} mine={player} onPick={id => { pickMe(id); join(code, id) }} />
  const leave = () => { join(code, player.id, false); pickMe(null); setWelcomed(true) }
  return <Crew key={night} data={data} me={player} leave={leave} now={now} />
}

function Names({ data, people, mine, onPick }) {
  const [find, setFind] = useState('')
  const [asked, setAsked] = useState(null)
  const taken = id => data.live.joined?.[id] != null
  const list = people.filter(p => p.name.toLowerCase().includes(find.trim().toLowerCase())).sort((a, b) => (b.id === mine?.id) - (a.id === mine?.id) || a.name.localeCompare(b.name))
  return (
    <AskScreen scene="station" look="short who" title="Tap your name">
      {people.length > 12 && <div className="ask-search">
        <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><circle cx="10" cy="10" r="7" /><path d="M15.5 15.5L21 21" /></svg>
        <input aria-label="Find your name" placeholder="Find your name" autoComplete="off" value={find} onChange={e => setFind(e.target.value)} />
      </div>}
      <div className="ask-rows">
        {list.map(p => asked === p.id
          ? <div key={p.id} className="already"><p>{p.name} is already in.</p><button type="button" className="ask-btn" onClick={() => onPick(p.id)}>That’s me, carry on</button></div>
          : <button key={p.id} type="button" className={`ask-row ${taken(p.id) ? 'taken' : 'solid'}`} onClick={() => (taken(p.id) ? setAsked(p.id) : onPick(p.id))}><span>{p.name}</span></button>)}
        {!list.length && <p>Not on the list? Ask the host to add you.</p>}
      </div>
    </AskScreen>
  )
}

function Crew({ data, me, leave, now }) {
  const { code } = data.game
  const team = teamOf(data.teams, me.id)
  const [redo, setRedo] = useShared('redo', null)
  const crew = crews(data).find(c => c.team.id === team?.id)
  const notMe = !watching && <button type="button" className="ask-remove" onClick={leave}>I’m not {me.name}</button>
  if (!crew) return <AskScreen scene="station" who="orion" name="Conductor Orion" look="tall mid" title={`Hello, ${me.name}!`}><p>The host is finding you a team. Hold on.</p>{notMe}</AskScreen>
  const nudged = <Nudge data={data} team={team} now={now} />
  if (redo === 'photo' || !crew.photo && crew.at == null) return <Photo key="photo" code={code} team={team} crew={crew} me={me} nudged={nudged} notMe={notMe} done={() => setRedo(null)} />
  if (redo === 'mascot' || crew.at == null) return <Mascot key="mascot" data={data} team={team} photo={crew.photo} nudged={nudged} retake={() => setRedo('photo')} done={() => setRedo(null)} />
  const place = placeOf(data, team.id)
  return <Aboard key="aboard" data={data} team={team} crew={crew} place={place} redo={setRedo} />
}

// Kept outside Photo: made anew on each tick, the phone's camera would have nowhere to
// send its picture.
const Camera = ({ children, look = '', busy, take }) => <label className={`ask-btn camera ${look}`}>{children}<input type="file" accept="image/*" capture="environment" disabled={busy} onChange={take} /></label>

function Photo({ code, team, crew, me, nudged, notMe, done }) {
  const [shot, setShot] = useState(null)
  const [cam, setCam] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const mates = crew.people.filter(p => p.id !== me.id).map(p => p.name)
  const take = e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) use(f) }
  const use = async f => {
    setErr(''); setCam(false)
    try { setShot(await shrinkPhoto(f, 900)) } catch { setErr('That picture didn’t open. Try another one.') }
  }
  const send = async () => {
    setBusy(true); setErr('')
    try {
      if (await board(code, team.id, { photo: await uploadPhoto(code, shot) }) === false) throw new Error('not saved')
      done()
    } catch (e) { console.warn(e); setErr('That didn’t send. Check your internet and tap Use this one again.') }
    setBusy(false)
  }
  // At the host's computer, that's the computer's own camera.
  const again = (look, words) => (watching ? <button type="button" className={`ask-btn ${look}`} disabled={busy} onClick={() => { setErr(''); setCam(true) }}>{words}</button> : <Camera look={look} busy={busy} take={take}>{words}</Camera>)
  if (cam) return <Webcam use={use} close={why => { setCam(false); if (why) setErr(why) }} />
  return (
    <AskScreen key="crew" scene="station" look="short crewed" title={shot ? 'Got everyone?' : mates.length ? 'Go find your team!' : 'You’re a team of one!'}
      actions={shot ? <>{again('quiet', 'Retake')}<button type="button" className="ask-btn" disabled={busy} onClick={send}>{busy ? 'Sending…' : 'Use this one'}</button></> : again('', 'Take our picture')}>
      {nudged}
      {shot ? <img className="crew-shot" src={shot} alt="Your team picture" /> : <>
        <ul className="mates" style={{ '--team': team.colour }}>{(mates.length ? mates : [me.name]).map(n => <li key={n}>{n}</li>)}</ul>
        <p>Then take one picture together, on just one phone.</p>
      </>}
      {err && <p role="alert" className="ask-saved">{err}</p>}
      {!shot && <div className="ask-line"><label className="ask-remove pick-photo">Choose a photo instead<input type="file" accept="image/*" onChange={take} /></label>{notMe}</div>}
    </AskScreen>
  )
}

function Webcam({ use, close }) {
  const video = useRef(null)
  const [on, setOn] = useState(false)
  const stop = useRef(close)
  useEffect(() => { stop.current = close })
  useEffect(() => {
    let gone = false, stream
    const end = () => stream?.getTracks().forEach(t => t.stop())
    ;(async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 960 } } })
        if (gone) return end()
        video.current.srcObject = stream
        await video.current.play()
        setOn(true)
      } catch (e) {
        if (gone) return
        console.warn(e)
        stop.current(e.name === 'NotAllowedError' ? 'This computer’s camera is blocked. Allow it in the browser, or choose a photo instead.' : 'This computer’s camera didn’t open. Choose a photo instead.')
      }
    })()
    return () => { gone = true; end() }
  }, [])
  const snap = () => {
    const v = video.current, c = document.createElement('canvas')
    c.width = v.videoWidth; c.height = v.videoHeight
    c.getContext('2d').drawImage(v, 0, 0)
    c.toBlob(b => (b ? use(b) : close('That picture didn’t work. Try again.')), 'image/jpeg', 0.92)
  }
  return (
    <AskScreen key="cam" scene="station" look="short crewed" title="Squeeze in!" actions={<><button type="button" className="ask-btn quiet" onClick={() => close()}>Back</button><button type="button" className="ask-btn" disabled={!on} onClick={snap}>{on ? 'Take it' : 'Opening…'}</button></>}>
      <video ref={video} className="crew-shot webcam" muted playsInline />
    </AskScreen>
  )
}

function Mascot({ data, team, photo, nudged, retake, done }) {
  const { code, settings } = data.game
  const [pick, setPick] = useShared('mascot', null)
  const [name, setName] = useShared('name', '')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const others = Object.entries(data.live.boarded ?? {}).filter(([id]) => id !== team.id).map(([, b]) => b)
  const gone = m => others.some(b => b.mascot === m.id || b.name?.trim().toLowerCase() === m.name.toLowerCase())
  const free = mascotsFor(data.game).filter(m => !(settings?.mascotsOff ?? []).includes(m.id) && !gone(m))
  const chosen = free.find(m => m.id === pick)
  const save = async e => {
    e?.preventDefault()
    setBusy(true); setErr('')
    try {
      if (await board(code, team.id, { name: name.trim() || chosen.name, mascot: chosen.id }) === false) setErr('Another team just took that one. Pick a different name or mascot.')
      else { setPick(null); done() }
    } catch (x) { console.warn(x); setErr('That didn’t send. Check your internet and try again.') }
    setBusy(false)
  }
  if (chosen) return (
    <AskScreen key="name" scene="station" look="short crewed" title="Name your team" actions={<><button type="button" className="ask-btn quiet" disabled={busy} onClick={() => setPick(null)}>Back</button><button type="submit" form="crew-name" className="ask-btn" disabled={busy}>{busy ? 'Boarding…' : 'All aboard!'}</button></>}>
      <img className="big-mascot" src={mascotArt(chosen)} alt="" />
      <form id="crew-name" onSubmit={save}><label className="ask-field"><span>Keep this name or type your own</span><input maxLength={30} autoComplete="off" value={name} onChange={e => setName(e.target.value)} /></label></form>
      {err && <p role="alert" className="ask-saved">{err}</p>}
    </AskScreen>
  )
  return (
    <AskScreen key="grid" scene="station" look="short crewed" title="Pick your mascot">
      {nudged}
      {(err || pick) && <p role="alert" className="ask-saved">{err || 'Another team just took that one. Pick a different mascot.'}</p>}
      <div className="crew-mascots">{free.map(m => <button key={m.id} type="button" onClick={() => { setPick(m.id); setName(m.name); setErr('') }}><img src={mascotArt(m)} alt="" /><span>{m.name}</span></button>)}</div>
      {photo && <button type="button" className="ask-remove" onClick={retake}>Take our picture again</button>}
    </AskScreen>
  )
}

function Aboard({ data, team, crew, place, redo }) {
  // Said on the phone that pressed "All aboard!". A browser that won't allow it stays quiet.
  useEffect(() => { hostSay('express', ORION.aboard) }, [])
  const mates = crew.people.map(p => p.name)
  return (
    <AskScreen scene="station" who="orion" name="Conductor Orion" look="tall mid magic" title={`${ordinal(place)} aboard!`}>
      <Sparkles />
      <p className="aboard-name"><img src={teamArt(team, data.game)} alt="" />{team.name}</p>
      <p>Splendid work, {listed(mates)}.{place === 1 && ' You choose our first stop!'}</p>
      <p><strong>Eyes on the TV.</strong> Keep this page open.</p>
      <div className="ask-line fixes"><button type="button" className="ask-remove" onClick={() => redo('photo')}>New picture</button><button type="button" className="ask-remove" onClick={() => redo('mascot')}>New name</button></div>
    </AskScreen>
  )
}

// The host tapped "Nudge": the phone buzzes (Android) and says so for a few seconds.
export function Nudge({ data, team, now }) {
  const n = data.live?.nudge
  const on = !!n && n.team === team?.id && now - n.at < 8000
  useEffect(() => { if (on) try { navigator.vibrate?.([200, 100, 200]) } catch { /* not allowed */ } }, [on, n?.at])
  return on ? <p className="nudged" role="alert">🔔 Your team is up! Everyone’s waiting for you.</p> : null
}
