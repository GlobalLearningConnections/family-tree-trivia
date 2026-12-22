// The village map: the first page after logging in. Every building is a stop. Game
// masters walk into its setup page and start game night at the train station. Family
// members read what happens there and go to their own profile or the game.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { useAccount, openedGroup, canLogIn, myPage } from '../lib/account.js'
import { useGame } from '../lib/useGame.js'
import { isHost, canDrive } from '../lib/store.js'
import { STOPS } from '../lib/challenges.js'
import { stopPictures } from '../lib/stopArt.js'
import { readiness, startFresh } from '../lib/start.js'
import { BUILDINGS, KEEPERS, STATION_BUTTON, MAP_W, MAP_H } from '../lib/villageMap.js'
import Keeper from '../components/Keeper.jsx'
import Snowfall from '../components/Snowfall.jsx'
import '../village.css'

const MAP = `${import.meta.env.BASE_URL}art/village-map.jpg`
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
  if (data === undefined || (data && !data.subs)) return <div className="scene" />
  if (!data) return <NotHere loggedIn={status === 'in'} />
  return (
    <>
      <Map family={data.game.family} to={s => `/host/${code}/stops/${s.id}`}
        station={canDrive(code, data.game.settings) && <button type="button" onClick={() => setAsking(true)}><Play />{data.live ? 'Back to the game' : 'Start the game'}</button>} />
      {asking && <StartBox data={data} onClose={() => setAsking(false)} />}
    </>
  )
}

function FamilyVillage({ me }) {
  const [stop, setStop] = useState(null)
  return (
    <>
      <Map family={me.family} onPick={setStop}
        top={<Link to={myPage(me.code)}>My profile and fun facts</Link>}
        station={<Link to={`/play/${me.code}`}><Play />Join the game</Link>} />
      {stop && (
        <Box label={stop.name} onClose={() => setStop(null)}>
          <img src={stopPictures(stop.id)[0]} alt="" />
          <h2>{stop.name}</h2>
          <p>{stop.what}</p>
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
function Map({ family, to, onPick, top, station }) {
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
          <img className="vmap-art" src={MAP} alt="" draggable={false} />
          <div className="vmap-title">
            <h1><span style={{ fontSize: `${Math.min(1, 15 / family.length)}em` }}>The {family}</span> <b>Christmas Village</b></h1>
            {top && <div className="vmap-gold small">{top}</div>}
          </div>
          {STOPS.filter(s => BUILDINGS[s.id]).map(s => {
            const { box: [x, y, bw, bh], sign } = BUILDINGS[s.id]
            const place = { left: pct(x, MAP_W), top: pct(y, MAP_H), width: pct(bw, MAP_W), height: pct(bh, MAP_H) }
            // The building's own piece of the painting, which lifts when you point at it.
            const piece = { backgroundImage: `url(${MAP})`, backgroundSize: `${pct(MAP_W, bw)} ${pct(MAP_H, bh)}`, backgroundPosition: `${pct(x, MAP_W - bw)} ${pct(y, MAP_H - bh)}` }
            const Tag = onPick ? 'button' : Link
            return (
              <Tag key={s.id} {...(onPick ? { type: 'button' } : { to: to(s) })} className="vmap-spot" style={place} onClick={e => enter(e, s)}>
                <span className="vmap-building"><i style={piece} /></span>
                <span className="vmap-sign" style={{ left: pct(sign[0] - x, bw), top: pct(sign[1] - y, bh) }}>{s.name}</span>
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

// Always one more step, so nobody starts the real game by accident.
function StartBox({ data, onClose }) {
  const nav = useNavigate()
  const { code } = data.game
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const { ready, noCaptain } = readiness(data)
  // The last step of Teams and start is where a game is started over.
  const teamsPage = useCallback(step => { try { localStorage.setItem('ftt:draft:teamsStep:' + code, step) } catch { /* private mode */ } nav(`/host/${code}/teams`) }, [code, nav])
  async function start() {
    setBusy(true); setErr('')
    try {
      // Found one already running: this box changes to say so.
      if (await startFresh(data) === 'started') nav(`/gm/${code}`)
    } catch (e) { console.warn(e); setErr("That didn't go through. Check your internet and try again.") }
    setBusy(false)
  }
  if (data.live && !busy) return (
    <Box label="Back to the game" onClose={onClose}>
      <h2>Game night is already going</h2>
      <p>Carry on right where you left off. Nothing is lost.</p>
      <div className="row">
        <button type="button" className="btn ghost" onClick={() => teamsPage(5)}>Start over instead</button>
        <button type="button" className="btn gold" onClick={() => nav(`/gm/${code}`)}>Back to the game</button>
      </div>
    </Box>
  )
  if (!ready) return (
    <Box label="Not ready yet" onClose={onClose}>
      <h2>The teams aren't ready yet</h2>
      <p>Put everyone on a team first, then the train can leave.</p>
      <div className="row">
        <button type="button" className="btn ghost" onClick={onClose}>Back to the village</button>
        <button type="button" className="btn gold" onClick={() => teamsPage(4)}>Go to Teams</button>
      </div>
    </Box>
  )
  return (
    <Box label="Start game night?" onClose={onClose}>
      <h2>Start game night?</h2>
      <p>This starts the real game on the TV for everyone.</p>
      {noCaptain > 0 && <p className="warn-line">{noCaptain} {noCaptain === 1 ? 'team has' : 'teams have'} no captain yet.</p>}
      {err && <p role="alert" className="form-err">{err}</p>}
      <div className="row">
        <button type="button" className="btn ghost" disabled={busy} onClick={onClose}>Not yet</button>
        <button type="button" className="btn gold" disabled={busy} onClick={start}>{busy ? 'All aboard…' : 'Start the game'}</button>
      </div>
    </Box>
  )
}
