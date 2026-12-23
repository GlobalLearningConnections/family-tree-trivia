// Running the night from the computer: the TV, the remote and a player's phone side by side.
// The TV itself is a window of its own, because this view shows the answers.
import { isRide } from '../lib/grandRide.js'
import { useEffect, useRef, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useGame } from '../lib/useGame.js'
import { isHost, keyState } from '../lib/store.js'
import QRCode from 'qrcode'
import { openingOf, setStage, crews, alsoTicket, ticketLink, nudge } from '../lib/opening.js'
import { current } from '../lib/night.js'
import { teamArt } from '../lib/challenges.js'
import { hearTv, openTv, ownScreen } from '../lib/watch.js'
import { packOrion } from '../lib/orion3d.js'
import { useNow } from '../lib/useNow.js'
import { nudgedNow } from '../components/Nudge.jsx'
import NoRemote from '../components/NoRemote.jsx'
import './desk.css'

const SOLO = code => 'ftt:solo:' + code
const PHONE = code => 'ftt:also:' + code

export default function Desk() {
  const code = useParams().code.toUpperCase()
  return isHost(code) ? <View key={code} code={code} /> : <NoRemote code={code} />
}

function View({ code }) {
  const data = useGame(code)
  const [tv, setTv] = useState('off')
  const [solo, setSolo] = useState(() => sessionStorage.getItem(SOLO(code)) === '1')
  const [apart, setApart] = useState(ownScreen)
  const [team, setTeam] = useState(null)
  const [who, setWho] = useState(null)
  useEffect(() => hearTv(code, setTv), [code])
  useEffect(packOrion, [])
  // Why Conductor Orion is only painted, if he has been for a while, or that this computer is
  // drawing him the slow way (components/Orion3d.jsx).
  const [flat, setFlat] = useState(null)
  useEffect(() => {
    let since = 0
    const hear = e => {
      if (e.origin !== location.origin || e.data?.ftt !== 'orion') return
      since = e.data.why ? since || Date.now() : 0
      setFlat(since && Date.now() - since > 8000 ? `3D Orion: ${e.data.why}` : e.data.flat ? 'For a smoother show, turn on graphics acceleration in your browser’s settings' : null)
    }
    window.addEventListener('message', hear)
    return () => window.removeEventListener('message', hear)
  }, [])
  useEffect(() => { const i = setInterval(() => setApart(ownScreen()), 1000); return () => clearInterval(i) }, [])
  const stage = openingOf(data)?.stage
  // The TV is up and somebody clicked it: nothing left to confirm.
  const ready = tv === 'on' || solo
  useEffect(() => { if (ready && stage === 'mirror') setStage(data, 'gather') }, [ready, stage]) // eslint-disable-line react-hooks/exhaustive-deps
  if (data === undefined || keyState(code) === 'loading') return <div className="scene" />
  if (!data || keyState(code) === 'wrong') return <NoRemote code={code} />
  if (!data.live) return <div className="scene"><div className="wrap"><div className="paper"><h2>No game is going</h2><p>Start one from the train station.</p><Link className="btn gold" to={`/village/${code}`}>Go to the village map</Link></div></div></div>
  const alone = on => { try { sessionStorage.setItem(SOLO(code), on ? '1' : '') } catch { /* private mode */ } setSolo(on) }
  const { people, person, at } = phoneOf(data, team, who)
  const playHere = solo && tv === 'off'
  return (
    <div className="desk">
      <section className="desk-tv" aria-label="The TV">
        <h2>TV {tv === 'on' ? <small className="ok">playing on its own screen</small> : playHere && <small>playing here <button type="button" onClick={() => alone(false)}>Use a TV instead</button></small>}{flat && stage && stage !== 'done' && <small>{flat}</small>}</h2>
        <div className="desk-screen">
          {(tv !== 'off' || playHere) && <Framed key={playHere ? 'here' : 'watch'} w={1280} h={720} src={`#/tv/${code}?${playHere ? 'desk' : 'watch'}=1`} title="What the TV shows" still={!playHere} />}
          {tv === 'off' && !playHere && <TvSetup code={code} apart={apart} os={openingOf(data)?.os} alone={() => alone(true)} />}
          {tv === 'curtain' && <div className="desk-over"><h3>Now click once on the TV</h3><p>Move the mouse off the edge of this screen and onto the TV. If the TV window opened here, drag it over first.</p></div>}
        </div>
        {tv === 'on' && apart === false && <p className="desk-warn" role="alert"><strong>Is your TV copying this screen?</strong> Then everyone can see this page. The answers stay covered until the TV is its own screen.</p>}
        <Teams data={data} team={team} pick={setTeam} />
      </section>
      <section className="desk-remote" aria-label="Your remote"><AlsoPhone code={code} live={data.live} night={openingOf(data)?.night} apart={apart} tv={tv} /><Framed src={`#/gm/${code}?desk=1`} title="Your remote" w={390} /></section>
      <Phone code={code} people={people} person={person} pick={id => { setWho(id); setTeam(at) }} joining={stage === 'join'} opened={!!openingOf(data)} />
    </div>
  )
}

// "Stepping away?": a one-time code that makes the host's phone a second remote.
// Once one has joined, the button says so for the rest of that game.
function AlsoPhone({ code, live, night, apart, tv }) {
  const mark = String(night ?? 'on')
  const [joined, setJoined] = useState(() => sessionStorage.getItem(PHONE(code)))
  const has = joined === mark
  const [at, setAt] = useState('off') // off, sure, wait, on, late, failed
  const [img, setImg] = useState(null)
  const pass = live.also?.pass, seen = useRef(null)
  const show = async () => {
    setAt('wait')
    seen.current = null
    try {
      const t = await alsoTicket(code)
      if (!t) return setAt('failed')
      setImg(await QRCode.toDataURL(ticketLink(code, t), { margin: 2, width: 560, color: { dark: '#2A1A33', light: '#FFF6E0' } }))
      setAt('on')
    } catch (e) { console.warn(e); setAt('failed') }
  }
  // The code disappears from the game the moment a phone uses it.
  useEffect(() => {
    if (at !== 'on') return
    if (pass) seen.current = pass
    else if (seen.current) {
      try { sessionStorage.setItem(PHONE(code), mark) } catch { /* private mode */ }
      setJoined(mark)
      setAt('off')
    }
  }, [at, pass, code, mark])
  useEffect(() => {
    if (at !== 'on') return
    const t = setTimeout(() => setAt('late'), 175000)
    return () => clearTimeout(t)
  }, [at])
  const close = <button type="button" className="btn ghost" onClick={() => setAt('off')}>Close</button>
  return (<>
    <h2>Your remote</h2>
    <button type="button" className={has ? 'desk-step has' : 'desk-step'} onClick={() => (apart === false && tv !== 'off' ? setAt('sure') : show())}>
      <svg viewBox="0 0 34 44" aria-hidden="true"><rect x="3" y="2" width="28" height="40" rx="6" /><path d="M10 11h5v5h-5zM19 11h5v5h-5zM10 20h5v5h-5zM19 20h2M24 20v5M19 25h2M14 35h6" /></svg>
      <span role="status"><strong>{has ? 'Your phone is a remote too' : 'Stepping away?'}</strong><small>{has ? 'Use either one. Press for a new code.' : 'Make your phone the remote too'}</small></span>
    </button>
    {at !== 'off' && <div className="desk-also" role="dialog" aria-label="Make your phone the remote too">
      {at === 'sure' && <><h3>Can everyone see this screen?</h3><p>Whoever scans the code gets the remote and the answers.</p><button type="button" className="btn gold" onClick={show}>Only I can, show it</button></>}
      {at === 'wait' && <p>One moment…</p>}
      {at === 'on' && <><h3>Scan this with your phone</h3><img src={img} alt="QR code that makes your phone a remote" /><p>Then walk around with it. This computer keeps working too, so just carry on here when you’re back.</p></>}
      {at === 'late' && <><h3>That code ran out</h3><button type="button" className="btn gold" onClick={show}>New code</button></>}
      {at === 'failed' && <><h3>That didn’t go through</h3><p>Check the internet on this computer.</p><button type="button" className="btn gold" onClick={show}>Try again</button></>}
      {at !== 'wait' && close}
    </div>}
  </>)
}

const MAC = ['Click the two little switches at the top right of the screen', 'Click Screen Mirroring, then your TV', 'Choose Extended or Separate Display, not Mirror']
const WIN = ['Press the Windows key and K, then click your TV', 'Press the Windows key and P', 'Choose Extend, not Duplicate']
function TvSetup({ code, apart, os, alone }) {
  const [blocked, setBlocked] = useState(false)
  const open = async () => setBlocked(!await openTv(code))
  return (
    <div className="desk-setup">
      <h3>{apart ? 'Your TV is ready!' : 'Give the TV its own picture'}</h3>
      {!apart && <ol>{(os === 'win' ? WIN : MAC).map(s => <li key={s}>{s}</li>)}</ol>}
      {!apart && <p>{apart === false ? 'This page notices when it’s done.' : 'Then open the TV and drag its window over.'}</p>}
      <div className="row">
        <button type="button" className={`btn ${apart === false ? 'ghost' : 'gold'}`} onClick={open}>{apart === false ? 'Open it anyway' : 'Open the TV'}</button>
        <button type="button" className="btn ghost" onClick={alone}>No TV, play it here</button>
      </div>
      {blocked && <p role="alert">Your browser stopped the new window. Press Open the TV once more, or allow pop-ups for this page.</p>}
    </div>
  )
}

// What each team is doing right now. Tapping one shows a phone from that team.
function Teams({ data, team, pick }) {
  const { step, q } = current(data), stage = openingOf(data)?.stage, now = useNow(500)
  const doing = c => {
    if (stage && stage !== 'done') return stage !== 'join' ? '' : { waiting: 'not in yet', photo: 'taking a picture', mascot: 'choosing a mascot', aboard: 'aboard' }[c.state]
    const a = q && data.live.answers?.[q.id]?.[c.team.id]
    if (step.type === 'q') return a?.locked ? 'locked in' : a ? 'answering' : 'thinking'
    return data.live.chooser === c.team.id && !isRide(data) ? 'choosing the stop' : ''
  }
  const rows = crews(data)
  if (!rows.length) return null
  return (
    <div className="desk-teams">
      {rows.map((c, i) => <div key={c.team.id}><button type="button" aria-pressed={(team ?? rows[0].team.id) === c.team.id} style={{ '--team': c.team.colour }} onClick={() => pick(c.team.id)}>
        {c.at != null && <img src={teamArt(c.team, data.game)} alt="" />}<span><strong>{c.at != null ? c.team.name : `Team ${i + 1}`}</strong><small>{doing(c)}</small></span>
      </button><button type="button" className="bell" aria-label={`Nudge ${c.at != null ? c.team.name : `Team ${i + 1}`}`} title="Nudge" disabled={nudgedNow(data, c.team.id, now)} onClick={() => nudge(data.game.code, c.team.id)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a6 6 0 0 0-6 6v4l-2 4h16l-2-4V9a6 6 0 0 0-6-6zM10 20h4" /></svg></button></div>)}
    </div>
  )
}

// Whose phone is showing: the person picked, or else somebody on that team who's in.
function phoneOf(data, team, who) {
  const rows = crews(data), c = rows.find(r => r.team.id === team) ?? rows[0]
  const people = c?.people.filter(p => !p.noPhone) ?? []
  return { at: c?.team.id, people, person: people.find(x => x.id === who) ?? people.find(x => x.joined) ?? people[0] }
}

// The heading names whose phone it is. Pressing it lists the rest of the team (a real select,
// see-through, on top of the words).
// The page in the frame is that player's own, and the mouse works on it (lib/phoneLine.js).
function Phone({ code, people, person: p, pick, joining, opened }) {
  const [their, setTheir] = useState({})
  const keep = useRef(pick)
  useEffect(() => { keep.current = pick })
  useEffect(() => {
    const hear = e => {
      if (e.origin !== location.origin || e.data?.ftt !== 'phone') return
      // Whoever's being helped stays up, even when a teammate's phone comes in.
      if (e.data.used) keep.current(e.data.id)
      else setTheir(e.data)
    }
    window.addEventListener('message', hear)
    return () => window.removeEventListener('message', hear)
  }, [])
  const t = p && their.id === p.id ? their : {}
  const note = !p ? null : t.tapping ? <small className="busy" role="status">{p.name} is tapping now</small>
    : opened && !p.joined ? <small>{joining ? 'Not in yet. Press Play for them.' : 'Not in yet. Play for them here.'}</small>
    : <small>{t.here ? 'Phone’s on. You can use it too.' : 'Phone isn’t open. Play for them here.'}</small>
  const out = x => opened && !x.joined
  return (
    <section className="desk-phone" aria-label="A player’s phone">
      <h2 className={people.length > 1 ? 'can' : undefined}>
        <span className="whose"><span>{p ? `${p.name}’s phone` : 'Players’ phones'}</span>{people.length > 1 && <i aria-hidden="true" />}</span>
        {note}
        {people.length > 1 && <select aria-label="Whose phone to show" value={p.id} onChange={e => pick(e.target.value)}>{people.map(x => <option key={x.id} value={x.id}>{x.name}{out(x) ? ' (not in yet)' : ''}</option>)}</select>}
      </h2>
      {p ? <Framed src={`#/play/${code}?watch=1&as=${p.id}`} title={`${p.name}’s phone`} w={390} /> : <p>Players’ phones show here once there are teams.</p>}
    </section>
  )
}

// A real page, drawn at its own size and shrunk to fit. `still` ones are only for looking at.
function Framed({ src, title, w, h, still }) {
  const box = useRef(null)
  const [size, setSize] = useState(null)
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setSize([e.contentRect.width, e.contentRect.height]))
    o.observe(box.current)
    return () => o.disconnect()
  }, [])
  const k = size ? size[0] / w : 1
  return (
    <div ref={box} className="desk-frame" style={h ? { aspectRatio: `${w} / ${h}` } : { flex: 1 }}>
      {size && <iframe title={title} src={src} tabIndex={still ? -1 : undefined} allow="autoplay; fullscreen; camera" style={{ width: w, height: h ?? size[1] / k, transform: `scale(${k})`, pointerEvents: still ? 'none' : undefined }} />}
    </div>
  )
}
