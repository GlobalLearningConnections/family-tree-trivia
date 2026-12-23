// The start of the night on the computer, and then the TV (lib/opening.js).
import { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import { canDrive } from '../lib/store.js'
import { fingerprint } from '../lib/ops.js'
import { HOSTS, ORION } from '../lib/hosts.js'
import { hostSay, hushHost } from '../lib/hostVoice.js'
import { trainWidth } from '../lib/trainSize.js'
import { openingOf, ticketOf, ticketLink, newTicket, patterAt, GUESS, crews, aboard, allAboard, REMIND_MS } from '../lib/opening.js'
import { teamArt } from '../lib/challenges.js'
import { useBoardFit } from '../lib/useBoardFit.js'
import Character from '../components/Character.jsx'
import { Said } from '../components/Captions.jsx'
import Orion3d from '../components/Orion3d.jsx'
import MagicTrain from '../components/MagicTrain.jsx'
import Mirror from './Mirror.jsx'
import './opening.css'

const Orion = () => <Character who="express" art="orion/orion" className="host-char orion" label={HOSTS.express.name} />
const Qr = ({ link, alt }) => {
  const [img, setImg] = useState('')
  useEffect(() => { let on = true; QRCode.toDataURL(link, { margin: 2, width: 640, color: { dark: '#2A1A33', light: '#FFF6E0' } }).then(u => on && setImg(u), console.warn); return () => { on = false } }, [link])
  return img ? <img className="open-qr" src={img} alt={alt} /> : <span className="open-qr" />
}

export default function TvOpening({ data, now }) {
  const { stage } = openingOf(data)
  useEffect(() => () => hushHost(), [])
  if (stage === 'scan') return <Scan data={data} />
  if (stage === 'mirror' && openingOf(data).desk) return <div className="open-gather"><h1>All aboard soon…</h1><div className="open-orion big"><Orion3d><Orion /></Orion3d></div></div>
  if (stage === 'mirror') return (
    <div className="open-two">
      <div className="open-orion"><Orion3d><Orion /></Orion3d></div>
      <div className="tv-card open-card"><h1>Now put this on the TV</h1><Mirror os={openingOf(data).os} /><p className="open-next">Then press the golden button on the host’s phone.</p><NewCode data={data}>Wrong phone? New code</NewCode></div>
    </div>
  )
  if (stage === 'gather') return <Gather data={data} now={now} />
  return <Join data={data} now={now} />
}

function NewCode({ data, children }) {
  const [busy, setBusy] = useState(false)
  if (!canDrive(data.game.code, data.game.settings)) return null
  return <button type="button" className="open-again" disabled={busy} onClick={async () => { setBusy(true); try { await newTicket(data) } catch (e) { console.warn(e) } setBusy(false) }}>{children}</button>
}

// The host's code. It's only ever drawn here, from the copy this computer kept.
function Scan({ data }) {
  const { code } = data.game, { pass } = openingOf(data)
  const [ticket, setTicket] = useState(undefined)
  useEffect(() => {
    let on = true
    const t = ticketOf(code)
    Promise.resolve(t ? fingerprint(t) : null).then(f => on && setTicket(f === pass ? t : null))
    return () => { on = false }
  }, [code, pass])
  return (
    <div className="open-two">
      <div className="open-orion"><Orion3d><Orion /></Orion3d></div>
      <div className="tv-card open-card scan">
        {ticket === null ? <><h1>Ready to begin?</h1><p className="open-next">The host’s code is on the computer that started the game.</p><NewCode data={data}>Show a code here</NewCode></> : <>
          <h1>Have the host scan the QR code to begin</h1>
          {ticket && <Qr link={ticketLink(code, ticket)} alt="QR code for the host’s phone" />}
          <p className="open-next">Use your phone’s camera.</p>
        </>}
      </div>
    </div>
  )
}

// His pocket watch goes once round while everyone guesses.
const Watch = () => (
  <svg className="guess-watch" viewBox="0 0 100 122" aria-hidden="true" style={{ '--guess': `${GUESS}ms` }}>
    <circle cx="50" cy="12" r="9" fill="none" stroke="#c98a1c" strokeWidth="5" /><rect x="44" y="19" width="12" height="9" fill="#c98a1c" />
    <circle cx="50" cy="72" r="46" fill="#e5a832" stroke="#8a5a10" strokeWidth="2" /><circle cx="50" cy="72" r="37" fill="#fffaf0" stroke="#8a5a10" strokeWidth="1.5" />
    <circle className="gone" cx="50" cy="72" r="17" pathLength="100" fill="none" stroke="#ffc94a" strokeWidth="34" />
    {Array.from({ length: 12 }, (_, i) => <rect key={i} x="49" y="38" width="2" height={i % 3 ? 4 : 8} fill="#3a2410" transform={`rotate(${i * 30} 50 72)`} />)}
    <path className="hand" d="M48 74 50 41l2 33z" fill="#a31c2c" stroke="#a31c2c" /><circle cx="50" cy="72" r="4" fill="#3a2410" />
  </svg>
)

// "Gather round": Orion herds everyone in and tells jokes until the host is ready.
function Gather({ data, now }) {
  const line = patterAt(now - openingOf(data).at)
  const n = line?.n
  useEffect(() => {
    if (!line) return
    hostSay('express', line.text, 'queue')
  }, [n]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="open-gather">
      <h1>Gather round, everyone!</h1>
      <div className="open-orion big"><Orion3d walksIn><Orion /></Orion3d></div>
      {line && <p key={n} className="open-bubble"><Said text={line.text} />{line.guess && <Watch />}</p>}
    </div>
  )
}

const DOING = { waiting: '', photo: 'finding each other', mascot: 'choosing a mascot' }
function Join({ data, now }) {
  const url = `${location.origin}${location.pathname}#/play/${data.game.code}`
  useEffect(() => { hostSay('express', ORION.join, 'queue') }, [])
  const round = Math.floor((now - openingOf(data).at) / REMIND_MS), all = allAboard(data)
  useEffect(() => { if (round > 0 && !all) hostSay('express', ORION.room) }, [round]) // eslint-disable-line react-hooks/exhaustive-deps
  const rows = crews(data), on = aboard(data), b = data.live.boarded ?? {}
  const called = id => data.live.nudge?.team === id && now - data.live.nudge.at < 6000
  const latest = on.at(-1), fresh = latest && b[latest.id].photo && now - b[latest.id].at < 6000
  const board = useRef(null)
  useBoardFit(board, rows.map(c => [c.team.name, c.state, called(c.team.id), c.people.map(p => p.name)].join()).join('|'))
  // The whole train is there from the start. Each carriage is dark until its team gets on.
  const waiting = rows.map((c, i) => ({ id: c.team.id, name: `Team ${i + 1}`, colour: c.team.colour, waiting: c.at == null })).filter(t => t.waiting)
  const cars = [...on, ...waiting]
  return (
    <div className="open-join">
      <div className="join-top">
        <div className="open-orion side"><Orion3d><Orion /></Orion3d></div>
        <div className="join-card">
          <h1>Scan to board!</h1>
          <Qr link={url} alt="QR code to join the game" />
          <p>Then tap your name</p>
        </div>
        <div className="join-sign" ref={board}>
          {rows.map(({ team: t, people, state }, i) => (
            <div key={t.id} className={`is-${state}${called(t.id) ? ' called' : ''}`} style={{ '--team': t.colour }}>
              {state === 'aboard' && <img src={teamArt(t, data.game)} alt="" />}
              <strong>{state === 'aboard' ? t.name : `Team ${i + 1}`}</strong>{(called(t.id) || DOING[state]) && <em> {called(t.id) ? 'we’re waiting for you!' : DOING[state]}</em>}
              <p>{people.map((p, k) => <span key={p.id} className={p.joined || state === 'aboard' ? 'in' : ''}>{p.name}{k < people.length - 1 && ', '}</span>)}</p>
            </div>
          ))}
        </div>
      </div>
      {fresh && <div className="polaroid" key={latest.id}><img src={b[latest.id].photo} alt="" /><span>{latest.name}</span></div>}
      <div className="boarding-train" style={{ width: `min(97vw, ${trainWidth(cars.length) / 222 * 23}vh)` }}><MagicTrain teams={cars} rails={false} rolling={false} game={data.game} /></div>
    </div>
  )
}
