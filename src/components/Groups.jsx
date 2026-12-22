// Logging in, and choosing between the families and groups saved to a login.
import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAccount, canLogIn, signUp, logIn, logOut, onlyHere, saveToAccount } from '../lib/account.js'
import { hostedGames } from '../lib/keys.js'
import { showDay } from '../lib/dates.js'

const about = g => [g.people != null && `${g.people} ${g.people === 1 ? 'person' : 'people'}`, g.date && showDay(g.date)].filter(Boolean).join(' · ')

export function LoginForm({ start = 'in', onStart, onDone }) {
  const [mode, setMode] = useState(start)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const here = onlyHere([])
  const [skip, setSkip] = useState([])
  async function go(e) {
    e.preventDefault()
    setBusy(true); setErr(''); onStart?.()
    try {
      await (mode === 'new' ? signUp : logIn)(email, password)
    } catch (x) { setErr(x.message); setBusy(false); return }
    // Logged in. If saving a village fails, Settings still offers it.
    const codes = here.map(g => g.code).filter(c => !skip.includes(c)).reverse() // the one used last is saved last, so it opens first
    try { if (codes.length) await saveToAccount(codes) } catch (x) { console.warn(x) }
    onDone?.()
  }
  return (
    <form className="paper login" onSubmit={go} noValidate>
      <div className="login-tabs" role="group" aria-label="Log in or make a login">
        {[['in', 'Log in'], ['new', 'Make a login']].map(([m, l]) => <button key={m} type="button" className={mode === m ? 'on' : ''} aria-pressed={mode === m} onClick={() => { setMode(m); setErr('') }}>{l}</button>)}
      </div>
      <label htmlFor="le">Your name or email</label>
      <input id="le" autoComplete="username" autoCapitalize="words" value={email} onChange={e => { setEmail(e.target.value); setErr('') }} />
      <label htmlFor="lp">Your own password</label>
      <div className="row" style={{ flexWrap: 'nowrap' }}>
        <input id="lp" type={show ? 'text' : 'password'} autoComplete={mode === 'new' ? 'new-password' : 'current-password'} value={password} onChange={e => { setPassword(e.target.value); setErr('') }} placeholder={mode === 'new' ? 'At least 8 characters' : ''} />
        <button type="button" className="btn ghost small" style={{ flex: 'none' }} aria-pressed={show} onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button>
      </div>
      {here.length > 0 && (
        <fieldset className="login-save">
          <legend>Save to my login</legend>
          {here.map(g => <label key={g.code} className="toggle"><input type="checkbox" checked={!skip.includes(g.code)} onChange={e => setSkip(e.target.checked ? skip.filter(c => c !== g.code) : [...skip, g.code])} /> {g.family} <span className="badge">{g.code}</span></label>)}
        </fieldset>
      )}
      {err && <p role="alert" className="form-err">{err}</p>}
      <button className="btn" style={{ marginTop: 14 }} disabled={busy || !email.trim() || !password}>{busy ? 'One moment…' : mode === 'new' ? 'Make my login' : 'Log in'}</button>
    </form>
  )
}

// Every group, with the one in use marked. `using` is its code.
export function GroupList({ using }) {
  const { status, groups } = useAccount()
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState('')
  const loggedIn = status === 'in'
  const here = loggedIn ? onlyHere(groups) : hostedGames()
  const save = async code => {
    setBusy(code); setErr('')
    try { await saveToAccount([code]) } catch (e) { setErr(e.message) }
    setBusy('')
  }
  const row = (g, saved) => (
    <div key={g.code} className={`group-row${g.code === using ? ' on' : ''}`}>
      <div><strong>{g.family}</strong> <span className="badge">{g.code}</span><div className="small muted">{about(g)}{loggedIn && !saved && `${about(g) && ' · '}Only on this device`}</div></div>
      <div className="row">
        {loggedIn && !saved && <button type="button" className="btn small" disabled={!!busy} onClick={() => save(g.code)}>{busy === g.code ? 'Saving…' : 'Save to my login'}</button>}
        {g.code === using ? <span className="group-now">✓ Using now</span> : <Link className="btn ghost small" to={`/host/${g.code}/people`}>Open</Link>}
      </div>
    </div>
  )
  return (
    <>
      <div className="group-list">{loggedIn && groups.map(g => row(g, true))}{here.map(g => row(g, false))}</div>
      {err && <p role="alert" className="form-err">{err}</p>}
    </>
  )
}

export function LogOut() {
  const { who } = useAccount()
  const [err, setErr] = useState('')
  return (
    <div className="row group-out">
      <span className="small">Logged in as <strong>{who}</strong></span>
      <button type="button" className="btn ghost small" onClick={() => logOut().catch(e => setErr(e.message))}>Log out</button>
      {err && <p role="alert" className="form-err">{err}</p>}
    </div>
  )
}

// The top of Settings.
export function GroupSettings({ game }) {
  const { status } = useAccount()
  return (
    <div className="paper" id="groups">
      <h2>Your families and groups</h2>
      <GroupList using={game.code} />
      <div className="row" style={{ marginTop: 14 }}>
        <Link className="btn" to="/new">+ Make a new group</Link>
        {canLogIn && status === 'out' && <Link className="btn gold" to="/login">Log in to save your groups</Link>}
      </div>
      {status === 'in' && <LogOut />}
    </div>
  )
}

// Beside the village's name: jump to another group, keeping the same tab open.
export function GroupSwitcher({ game }) {
  const { status, groups } = useAccount()
  const nav = useNavigate()
  const tab = useLocation().pathname.split('/')[3] || 'people'
  const list = status === 'in' ? [...groups, ...onlyHere(groups)] : hostedGames()
  const all = list.some(g => g.code === game.code) ? list : [game, ...list]
  const sorted = [...all].sort((a, b) => a.family.localeCompare(b.family) || a.code.localeCompare(b.code))
  const twins = f => all.filter(g => g.family === f).length > 1
  return (
    <span className="row group-switch">
      <select aria-label="Family or group" value={game.code} onChange={e => nav(e.target.value === 'new' ? '/new' : `/host/${e.target.value}/${tab}`)}>
        {sorted.map(g => <option key={g.code} value={g.code}>{g.code === game.code ? game.family : g.family}{twins(g.family) ? ` (${g.code})` : ''}</option>)}
        <option value="new">+ Make a new group</option>
      </select>
      {canLogIn && status === 'out' && <Link className="btn gold small" to="/login">Log in</Link>}
    </span>
  )
}
