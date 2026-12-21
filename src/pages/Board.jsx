import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useGame, shrinkPhoto } from '../lib/useGame.js'
import { board, uploadPhoto } from '../lib/store.js'
import { TEAM_NAMES } from '../lib/challenges.js'
import Garland from '../components/Garland.jsx'

// The captain's boarding pass: a team photo, then a team name. Teams join the train
// in the order their photos arrive, so the last crew aboard rides the Caboose.
export default function Board() {
  const { code, team: teamParam } = useParams()
  const data = useGame(code)
  const [picked, setPicked] = useState(null)
  const [shot, setShot] = useState(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [name, setName] = useState(null)
  const [renaming, setRenaming] = useState(false)
  if (data === undefined) return <Shell />
  if (!data) return <Shell><div className="paper">No game with code {code}.</div></Shell>
  const teams = data.teams ?? []
  const nameOf = id => data.players.find(p => p.id === id)?.name ?? ''
  const team = teams.find(t => t.id === (teamParam ?? picked))
  if (!team) {
    return (
      <Shell>
        <h1 style={{ fontSize: 32 }}>All aboard!</h1>
        <div className="paper">
          <h2>Which captain are you?</h2>
          <div style={{ display: 'grid', gap: 8 }}>
            {teams.map(t => <button key={t.id} className="btn ghost" style={{ borderLeft: `8px solid ${t.colour}` }} onClick={() => setPicked(t.id)}>{t.captain ? nameOf(t.captain) : t.name}<span className="small muted">&nbsp;· {t.members.length} in the crew</span></button>)}
          </div>
          {!teams.length && <p className="muted">Teams haven't been made yet.</p>}
        </div>
      </Shell>
    )
  }
  const crew = team.members.map(nameOf).filter(Boolean)
  const mine = data.live?.boarded?.[team.id]
  const order = Object.entries(data.live?.boarded ?? {}).sort((a, b) => a[1].at - b[1].at).map(([id]) => id)
  const place = order.indexOf(team.id)
  const head = (
    <div className="paper board-head" style={{ borderTop: `8px solid ${team.colour}` }}>
      <div className="small muted">Captain {team.captain ? nameOf(team.captain) : ''}</div>
      <div><strong>Your crew:</strong> {crew.join(', ')}</div>
    </div>
  )
  if (!data.live) return <Shell>{head}<div className="paper"><h2>The train hasn't pulled in yet</h2><p>Keep this page open. When the elf calls your name at the station, you'll take your crew's photo here.</p></div></Shell>

  async function sendPhoto() {
    setBusy(true); setErr('')
    try {
      const url = await uploadPhoto(code, shot)
      const ok = await board(code, team.id, { photo: url })
      if (ok === false) throw new Error('not saved')
    } catch { setErr("That didn't send. Check your signal and tap Submit photo again.") }
    finally { setBusy(false) }
  }
  async function saveName(e) {
    e.preventDefault()
    const n = (name ?? '').trim()
    if (!n) return
    setBusy(true)
    try { await board(code, team.id, { name: n }); setRenaming(false) } finally { setBusy(false) }
  }

  if (!mine) {
    return (
      <Shell>
        {head}
        <div className="paper board-step">
          <div className="badge">Step 1 of 2</div>
          <h2>Take a picture of your group to begin</h2>
          <p className="muted">Squeeze everyone in! The faster your photo arrives, the closer your car rides to the engine.</p>
          {shot && <img className="board-shot" src={shot} alt="Your crew photo" />}
          <label className={`btn ${shot ? 'ghost' : 'gold'} big-btn`}>
            {shot ? 'Retake photo' : '📸 Take a picture of your group'}
            <input type="file" accept="image/*" capture="environment" className="sr-only" disabled={busy}
              onChange={async e => { const f = e.target.files?.[0]; if (f) { setErr(''); setShot(await shrinkPhoto(f, 900)) } }} />
          </label>
          {shot && <button className="btn big-btn" onClick={sendPhoto} disabled={busy}>{busy ? 'Sending…' : 'Submit photo'}</button>}
          {err && <p role="alert" style={{ color: 'var(--red)' }}>{err}</p>}
        </div>
      </Shell>
    )
  }
  const named = !!data.live.boarded[team.id].name && !renaming
  return (
    <Shell>
      {head}
      <div className="paper board-step">
        {mine.photo && <img className="board-shot" src={mine.photo} alt="Your crew photo" />}
        <p className="big" style={{ textAlign: 'center', margin: '6px 0' }}>You're aboard! Car {place + 1} of {teams.length}{place === 0 ? ', right behind the engine!' : ''}</p>
        {!named ? (
          <form onSubmit={saveName}>
            <div className="badge">Step 2 of 2</div>
            <h2>Pick your team name</h2>
            <input aria-label="Team name" maxLength={30} placeholder="Like The Snow Angels" value={name ?? ''} onChange={e => setName(e.target.value)} autoFocus />
            <div className="row" style={{ marginTop: 8, gap: 6 }}>
              {TEAM_NAMES.slice(0, 6).map(n => <button type="button" key={n} className="btn ghost small" onClick={() => setName('The ' + n)}>The {n}</button>)}
            </div>
            <button className="btn big-btn" disabled={busy || !(name ?? '').trim()}>Put our name on the train</button>
          </form>
        ) : (
          <div style={{ textAlign: 'center' }}>
            <h2>{team.name}</h2>
            <p>Your name is on the train. Eyes on the TV!</p>
            <button className="btn ghost small" onClick={() => { setName(team.name); setRenaming(true) }}>Change name</button>
            <p className="small muted" style={{ marginTop: 12 }}>Everyone can answer questions from <Link to={`/play/${code}`}>the game page</Link>.</p>
          </div>
        )}
      </div>
    </Shell>
  )
}

function Shell({ children }) {
  return (
    <div className="scene" style={{ backgroundImage: `linear-gradient(180deg, rgba(34,20,60,.25), rgba(22,12,41,.85)), url(${import.meta.env.BASE_URL}art/stops/express-1.jpg)` }}>
      <div style={{ height: 40, overflow: 'hidden' }}><Garland count={8} /></div>
      <div className="wrap" style={{ maxWidth: 520, paddingTop: 8 }}>{children}</div>
    </div>
  )
}
