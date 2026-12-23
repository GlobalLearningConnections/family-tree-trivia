// The village map: the first page after logging in. Every building is a stop. Game
// masters walk into its setup page and start game night at the train station. Family
// members read what happens there and go to their own profile or the game.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { useAccount, openedGroup, canLogIn, myPage } from '../lib/account.js'
import { useGame } from '../lib/useGame.js'
import { isHost, canDrive, onPhone } from '../lib/store.js'
import { STOPS } from '../lib/challenges.js'
import { stopPictures } from '../lib/stopArt.js'
import { readiness } from '../lib/start.js'
import { beginOpening, isOpening, openingOf, playersOf } from '../lib/opening.js'
import { isRunning, now } from '../lib/store.js'
import { startShow } from '../lib/tvSession.js'
import { packOrion } from '../lib/orion3d.js'
import { BUILDINGS, KEEPERS, STATION_BUTTON, MAP_W, MAP_H, MAP_ART, placeOf, pieceOf, signOf, iceOnMap } from '../lib/villageMap.js'
import { isFrozen } from '../lib/night.js'
import Keeper from '../components/Keeper.jsx'
import IceCastle, { ICE_SIGN } from '../components/IceCastle.jsx'
import Snowfall from '../components/Snowfall.jsx'
import '../village.css'

const pct = (n, of) => `${(n / of) * 100}%`
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export default function Village() {
  const code = useParams().code.toUpperCase()
  const { status, families } = useAccount()
  if (isHost(code)) return <HostVillage key={code} code={code} />
  if (status === 'loading') return <div className="scene" />
  const me = families.find(f => f.code === code && f.player)
  if (me) return <FamilyVillage key={code} me={me} />
  return <NotHere loggedIn={status === 'in'} />
}

const NotHere = ({ loggedIn }) => (
  <div className="scene"><div className="wrap"><div className="paper">This village wasn't found on this device. {canLogIn && !loggedIn && <><Link to="/login">Log in</Link> or </>}<Link to="/">go home</Link>.</div></div></div>
)

function HostVillage({ code }) {
  const data = useGame(code)
  const { status } = useAccount()
  const [asking, setAsking] = useState(false)
  useEffect(() => { openedGroup(code) }, [code, status])
  useEffect(() => {
    if (onPhone()) return
    const t = setTimeout(packOrion, 2000) // the map's own pictures first
    return () => clearTimeout(t)
  }, [])
  if (data === undefined || (data && !data.subs)) return <div className="scene" />
  if (!data) return <NotHere loggedIn={status === 'in'} />
  return (
    <>
      <Map family={data.game.family} frozen={isFrozen(data)} to={s => `/host/${code}/stops/${s.id}`}
        station={canDrive(code, data.game.settings) && <button type="button" onClick={() => setAsking(true)}><Play />Start a new game</button>} />
      {asking && <StartBox data={data} onClose={() => setAsking(false)} />}
    </>
  )
}

function FamilyVillage({ me }) {
  const [stop, setStop] = useState(null)
  const frozen = isFrozen(useGame(me.code))
  const iced = frozen && stop?.id === 'northpole'
  return (
    <>
      <Map family={me.family} frozen={frozen} onPick={setStop}
        top={<Link to={myPage(me.code)}>My profile and fun facts</Link>}
        station={<Link to={`/play/${me.code}`}><Play />Join the game</Link>} />
      {stop && (
        <Box label={stop.name} onClose={() => setStop(null)}>
          <img src={stopPictures(stop.id, frozen)[0]} alt="" />
          <h2>{iced ? 'The North Pole is frozen!' : stop.name}</h2>
          <p>{iced ? 'It’s locked in ice until the end of game night. Only the Golden Key can open it.' : stop.what}</p>
          <div className="row">
            <button type="button" className="btn ghost" onClick={() => setStop(null)}>Back to the village</button>
            {stop.asks && <Link className="btn gold" to={myPage(me.code)}>Send in yours</Link>}
          </div>
        </Box>
      )}
    </>
  )
}

const Play = () => <svg viewBox="0 0 9 10" aria-hidden="true"><path d="M0 0 9 5 0 10Z" /></svg>

// The painting fills the screen. Whatever doesn't fit, like the two sides on a phone,
// is a swipe away. It opens on the tree, or where you were when you last left.
const left = {}
function Map({ family, frozen, to, onPick, top, station }) {
  const nav = useNavigate()
  const view = useRef(null)
  const [w, setW] = useState(0)
  const [into, setInto] = useState(null)
  useLayoutEffect(() => {
    const fit = () => setW(Math.max(view.current.clientWidth, view.current.clientHeight * MAP_W / MAP_H))
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(view.current)
    return () => ro.disconnect()
  }, [])
  const placed = useRef(false)
  useLayoutEffect(() => {
    if (!w || placed.current) return
    placed.current = true
    const v = view.current
    v.scrollLeft = left[family] ?? (v.scrollWidth - v.clientWidth) / 2
    v.scrollTop = (v.scrollHeight - v.clientHeight) / 2
  }, [w, family])
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])

  function enter(e, s) {
    if (onPick) return onPick(s)
    // Opening in a new tab works like any other link.
    if (e.metaKey || e.ctrlKey || e.shiftKey || still()) return
    e.preventDefault()
    if (into) return
    setInto(BUILDINGS[s.id].box)
    timer.current = setTimeout(() => nav(to(s)), 520)
  }
  const zoom = into && { transform: 'scale(2.4)', transformOrigin: `${pct(into[0] + into[2] / 2, MAP_W)} ${pct(into[1] + into[3] / 2, MAP_H)}` }
  return (
    <main className={`vmap${into ? ' going' : ''}`}>
      <div className="vmap-view" ref={view} onScroll={e => { left[family] = e.currentTarget.scrollLeft }}>
        <div className="vmap-town" style={{ '--w': `${w}px`, ...zoom }}>
          <img className="vmap-art" src={MAP_ART} alt="" draggable={false} />
          <div className="vmap-title">
            <h1><span style={{ fontSize: `${Math.min(1, 15 / family.length)}em` }}>The {family}</span> <b>Christmas Village</b></h1>
            {top && <div className="vmap-gold small">{top}</div>}
          </div>
          {STOPS.filter(s => BUILDINGS[s.id]).map(s => {
            const Tag = onPick ? 'button' : Link
            const iced = frozen && s.id === 'northpole'
            return (
              <Tag key={s.id} {...(onPick ? { type: 'button' } : { to: to(s) })} className="vmap-spot" style={placeOf(s.id)} onClick={e => enter(e, s)} aria-label={iced ? `${s.name}. ${ICE_SIGN}` : undefined}>
                <span className="vmap-building">{iced ? <IceCastle style={iceOnMap()} /> : <i style={pieceOf(s.id)} />}</span>
                <span className="vmap-sign" style={signOf(s.id)}>{iced ? ICE_SIGN : s.name}</span>
              </Tag>
            )
          })}
          {STOPS.filter(s => KEEPERS[s.id]).map((s, i) => <Keeper key={s.id} stop={s} i={i} />)}
          {station && <div className="vmap-gold vmap-station" style={{ left: pct(STATION_BUTTON[0], MAP_W), top: pct(STATION_BUTTON[1], MAP_H) }}>{station}</div>}
        </div>
      </div>
      <Snowfall />
    </main>
  )
}

function Box({ label, onClose, children }) {
  const box = useRef(null)
  useEffect(() => { const d = box.current; d.showModal(); return () => d.close() }, [])
  return (
    <dialog ref={box} className="vmap-box" aria-label={label} onCancel={e => { e.preventDefault(); onClose() }} onClick={e => { if (e.target === box.current) onClose() }}>
      <div>{children}</div>
    </dialog>
  )
}

// Pressing "Start a new game" goes straight to the host's QR code, unless a game is already
// going: then it asks first, so nobody wipes the real one by accident.
function StartBox({ data, onClose }) {
  const nav = useNavigate()
  const { code } = data.game
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [over, setOver] = useState(false)
  // Left at the very first screen, there's nothing to lose. From another day, starting again
  // is what they most likely want.
  const going = !!data.live && !over && (isOpening(data) || data.live.step > 0)
  const today = going && now() - data.live.at < 6 * 3600e3
  const phone = onPhone()
  const few = playersOf(data).length < 2, noQuestions = !readiness(data).questions
  const back = useCallback(() => { const desk = !!openingOf(data)?.desk; if (!phone && !desk) startShow(); nav(`/${phone ? 'gm' : desk ? 'desk' : 'tv'}/${code}`) }, [phone, nav, code, data])
  async function start(sure, desk = false) {
    // The click that starts it also switches on the sound and fills the screen.
    if (!desk) startShow()
    setBusy(true); setErr('')
    try {
      // Another device may have started one since this page last heard.
      if (!sure && !data.live && await isRunning(code)) return setBusy(false)
      await beginOpening(data, { desk })
      nav(`/${desk ? 'desk' : 'tv'}/${code}`)
    } catch (e) { console.warn(e); setErr("That didn't go through. Check your internet and try again."); setBusy(false) }
  }
  if (few || noQuestions) return (
    <Box label="Not ready yet" onClose={onClose}>
      <h2>{few ? 'Add your family first' : 'No questions yet'}</h2>
      <p>{few ? 'The game needs at least two players.' : 'The questions come from what your family sends in.'}</p>
      <div className="row">
        <button type="button" className="btn ghost" onClick={onClose}>Back to the village</button>
        <button type="button" className="btn gold" onClick={() => nav(`/host/${code}/${few ? 'people' : 'invites'}`)}>{few ? 'Add people' : 'Invite the family'}</button>
      </div>
    </Box>
  )
  if (going && !busy) return (
    <Box label="A game is already going" onClose={onClose}>
      <h2>{today ? 'A game is already going' : 'There’s an older game here'}</h2>
      <p>{isOpening(data) ? 'It was still being set up.' : today ? 'Carry on right where you left off, or start again from the beginning.' : 'It was never finished. A new game starts from the beginning.'}</p>
      <div className="row">
        <button type="button" className={`btn ${today ? 'ghost' : 'gold'}`} onClick={() => setOver(true)}>Start a new game</button>
        <button type="button" className={`btn ${today ? 'gold' : 'ghost'}`} onClick={back}>{today ? 'Back to the game' : 'Open the old one'}</button>
      </div>
    </Box>
  )
  if (phone) return (
    <Box label="Start on the computer" onClose={onClose}>
      <h2>Start on the computer</h2>
      <p>Open this village on the computer that goes on the TV, and press Start a new game there. This phone can be the remote.</p>
      <div className="row"><button type="button" className="btn gold" onClick={onClose}>Got it</button></div>
    </Box>
  )
  return (
    <Box label="Start a new game" onClose={onClose}>
      <h2>{over ? 'Start again from the beginning?' : 'Start a new game'}</h2>
      <p>{over ? 'The scores and answers so far will be gone. Your family, their facts and the teams stay.' : 'Who has the remote tonight?'}</p>
      {err && <p role="alert" className="form-err">{err}</p>}
      <div className="start-ways">
        <button type="button" className="btn gold" disabled={busy} onClick={() => start(over)}><strong>{busy ? 'All aboard…' : 'My phone'}</strong><span>Scan a code. This computer becomes the TV.</span></button>
        <button type="button" className="btn ghost" disabled={busy} onClick={() => start(over, true)}><strong>This computer</strong><span>See the TV, the remote and players’ phones side by side. Add your phone any time you step away.</span></button>
      </div>
      <button type="button" className="start-not" disabled={busy} onClick={onClose}>Not yet</button>
    </Box>
  )
}
