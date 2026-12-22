import { useState } from 'react'
import { useNavigate, Link, Navigate } from 'react-router-dom'
import { createGame, loadGame, updateGame } from '../lib/store.js'
import { hostedGames } from '../lib/keys.js'
import { useAccount, canLogIn, saveToAccount } from '../lib/account.js'
import { useDraft } from '../lib/useDraft.js'
import Garland from '../components/Garland.jsx'
import { LoginForm, GroupList, LogOut } from '../components/Groups.jsx'

export const Page = ({ title, children }) => (
  <div className="scene">
    <div className="lights" aria-hidden="true"><Garland count={44} strip /></div>
    <div className="wrap"><div className="home-col"><h1>{title}</h1>{children}</div></div>
  </div>
)

// The front page. Logged in, it goes straight to the village map: the group opened last
// for a game master, or the family a member picked their name in.
export default function Home() {
  const { status, groups, families } = useAccount()
  if (status === 'loading') return <div className="scene" />
  if (status === 'in' && groups.length) return <Navigate to={`/village/${groups[0].code}`} replace />
  if (status === 'in' && families.length) return <Navigate to={families.every(f => f.player) ? `/village/${families[0].code}` : '/family'} replace />
  return (
    <Page title="Your family's Christmas village">
      <p style={{ fontSize: 19, textShadow: '0 2px 8px #000' }}>
        The village runs on family memories, and this Christmas Eve they've gone foggy.
        Remember enough about each other to win the Golden Key and open the North Pole.
      </p>
      {canLogIn && <p className="row"><Link className="btn gold" to="/family">Find my family</Link>{status === 'out' && <Link className="btn ghost light" to="/login">Log in</Link>}</p>}
      <Build />
      {hostedGames().length > 0 && <div className="paper"><h3>Your families and groups</h3><GroupList /></div>}
      {status === 'in' && <div className="paper"><LogOut /></div>}
    </Page>
  )
}

export function Login() {
  const nav = useNavigate()
  const { status, groups } = useAccount()
  const [going, setGoing] = useState(false) // the form stays up while it saves the groups
  if (status === 'loading') return <div className="scene" />
  if ((status === 'in' && !going) || !canLogIn) return <Navigate to={groups.length ? `/host/${groups[0].code}/settings` : '/'} replace />
  return <Page title="Your village is waiting"><LoginForm onStart={() => setGoing(true)} onDone={() => nav('/', { replace: true })} /></Page>
}

export function NewGroup() {
  const nav = useNavigate()
  return <Page title="A brand new village"><Build /><p><button type="button" className="btn ghost light" onClick={() => nav(-1)}>← Back</button></p></Page>
}

// A new family or group, with its own people, tree, teams, facts and settings.
function Build() {
  const nav = useNavigate()
  const { status, groups } = useAccount()
  const [family, setFamily] = useDraft('home:family', '')
  const [date, setDate] = useDraft('home:date', '')
  const [copy, setCopy] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const from = groups[0] ?? hostedGames()[0]

  async function start(e) {
    e.preventDefault()
    if (!family.trim()) return setErr('Type a family or group name first.')
    setBusy(true); setErr('')
    try {
      const old = copy && from ? await loadGame(from.code) : null
      const { code } = await createGame({ family: family.trim(), date })
      if (old) {
        // Songs stay behind: their recordings live with the other group.
        const settings = { ...old.game.settings }
        delete settings.songs; delete settings.deadline
        await updateGame(code, { settings })
      }
      // If this fails the group is still here, and Settings offers to save it again.
      if (status === 'in') await saveToAccount([code]).catch(x => console.warn(x))
      setFamily(''); setDate('')
      nav(`/host/${code}/people`)
    } catch {
      setErr("That didn't go through. Check your internet and try again.")
      setBusy(false)
    }
  }
  return (
    <form className="paper" onSubmit={start} noValidate>
      <h2>Build a village</h2>
      <label htmlFor="fam">Family or group name</label>
      <input id="fam" required value={family} onChange={e => setFamily(e.target.value)} placeholder="Winterberry" />
      <label htmlFor="date">Game night (optional)</label>
      <input id="date" type="date" value={date} onChange={e => setDate(e.target.value)} />
      {from && <label className="toggle" style={{ marginTop: 14 }}><input type="checkbox" checked={copy} onChange={e => setCopy(e.target.checked)} /> Use the same stops, timers and mascot names as {from.family}</label>}
      <p className="muted small">You can change all of this later in Settings.</p>
      {err && <p role="alert" className="form-err">{err}</p>}
      <button className="btn" disabled={busy}>{busy ? 'Building…' : 'Start building'}</button>
    </form>
  )
}
