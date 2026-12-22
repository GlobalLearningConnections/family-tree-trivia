import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { createGame, myGames } from '../lib/store.js'
import { useDraft } from '../lib/useDraft.js'
import Garland from '../components/Garland.jsx'

export default function Home() {
  const nav = useNavigate()
  const [family, setFamily] = useDraft('home:family', '')
  const [date, setDate] = useDraft('home:date', '')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const mine = myGames()

  async function start(e) {
    e.preventDefault()
    if (!family.trim()) return setErr('Type your family name first.')
    setBusy(true); setErr('')
    try {
      const { code } = await createGame({ family: family.trim(), date })
      setFamily(''); setDate('')
      nav(`/host/${code}/people`)
    } catch {
      setErr("That didn't go through. Check your internet and try again.")
      setBusy(false)
    }
  }

  return (
    <div className="scene">
      <div className="lights" aria-hidden="true"><Garland count={44} strip /></div>
      <div className="wrap">
        <div style={{ maxWidth: 560, marginTop: '18vh' }}>
          <h1>Your family's Christmas village</h1>
          <p style={{ fontSize: 19, textShadow: '0 2px 8px #000' }}>
            The village runs on family memories, and this Christmas Eve they've gone foggy.
            Remember enough about each other to win the Golden Key and open the North Pole.
          </p>
          <form className="paper" onSubmit={start} noValidate>
            <h2>Build a village</h2>
            <label htmlFor="fam">Family name</label>
            <input id="fam" required value={family} onChange={e => setFamily(e.target.value)} placeholder="Brimmer" />
            <label htmlFor="date">Game night (optional)</label>
            <input id="date" type="date" value={date} onChange={e => setDate(e.target.value)} />
            <p className="muted small">No start time needed. The night begins when a game master presses Start.</p>
            <p className="muted small">You can change all of this later in Settings.</p>
            {err && <p role="alert" style={{ color: 'var(--red, #b3122e)', fontWeight: 700 }}>{err}</p>}
            <button className="btn" disabled={busy}>{busy ? 'Building…' : 'Start building'}</button>
          </form>
          {mine.length > 0 && (
            <div className="paper">
              <h3>Your villages</h3>
              {mine.map(g => (
                <p key={g.code} style={{ margin: '4px 0' }}>
                  <Link to={`/host/${g.code}/people`}>The {g.family} Christmas Village</Link> <span className="badge">{g.code}</span>
                </p>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
