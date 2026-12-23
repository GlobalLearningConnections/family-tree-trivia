// Where the family QR code leads: the family password, then "Who are you?".
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import AskScreen, { Back, Row } from '../components/AskScreen.jsx'
import { canLogIn } from '../lib/account.js'
import { scanHello, scanOpen, scanPick, myPicks, pickPage } from '../lib/scan.js'

const Pip = props => <AskScreen who="pip" name="Pip the elf" look="tall" {...props} />

export default function Scan() {
  const { ref } = useParams()
  const nav = useNavigate()
  const [family, setFamily] = useState(canLogIn ? undefined : null)
  const [mine] = useState(() => myPicks(ref))
  const [other, setOther] = useState(false) // somebody else on a phone that's been here before
  const [pass, setPass] = useState('')
  const [people, setPeople] = useState(null)
  const [me, setMe] = useState(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  useEffect(() => { if (canLogIn) scanHello(ref).then(setFamily, e => { setErr(e.message); setFamily('') }) }, [ref])
  const run = async fn => { setBusy(true); setErr(''); try { await fn() } catch (e) { setErr(e.message) } setBusy(false) }

  if (family === undefined) return <div className="ask-page" />
  if (family === '') return <Pip title="Oh no!" actions={<button type="button" className="ask-btn" onClick={() => location.reload()}>Try again</button>}><p role="alert">{err}</p></Pip>
  if (family === null) return <Pip title="Oh no!"><p>This code isn’t working. Ask your game master for a new one.</p></Pip>

  if (mine.length && !other) return (
    <Pip key="back" title="Welcome back!">
      <div className="ask-rows">
        {mine.map(p => <Row key={p.id} onClick={() => nav(pickPage(p))}>I’m {p.name}</Row>)}
        <Row onClick={() => setOther(true)}>I’m somebody else</Row>
      </div>
    </Pip>
  )

  if (!people) return (
    <form onSubmit={e => { e.preventDefault(); run(async () => setPeople(await scanOpen(ref, pass))) }}>
      <Pip key="pass" title="Come on in!" top={other && <Back onClick={() => setOther(false)} />} actions={<button className="ask-btn" disabled={busy || !pass.trim()}>{busy ? 'One moment…' : 'Go in'}</button>}>
        <p>Welcome to the {family} Christmas Village.</p>
        <label className="ask-field"><span>Family password</span><input type="text" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="The one your family shares" value={pass} onChange={e => { setPass(e.target.value); setErr('') }} /></label>
        {err && <p role="alert">{err}</p>}
      </Pip>
    </form>
  )

  if (me) return (
    <Pip key="sure" title={`You’re ${me.name}?`} actions={<div className="ask-two">
      <button type="button" className="ask-btn" disabled={busy} onClick={() => run(async () => {
        try { nav(pickPage(await scanPick(ref, pass, me)), { replace: true }) } catch (e) { setMe(null); setPeople(await scanOpen(ref, pass).catch(() => people)); throw e }
      })}>{busy ? 'One moment…' : 'Yes, that’s me'}</button>
      <button type="button" className="ask-btn quiet" disabled={busy} onClick={() => setMe(null)}>No, go back</button>
    </div>} />
  )
  return <Names key="names" people={people} err={err} onPick={p => { setErr(''); setMe(p) }} />
}

function Names({ people, err, onPick }) {
  const [find, setFind] = useState('')
  const list = people.filter(p => p.name.toLowerCase().includes(find.trim().toLowerCase()))
  return (
    <AskScreen look="short" title="Who are you?">
      {err && <p role="alert">{err}</p>}
      {people.length > 7 && <input type="text" autoComplete="off" aria-label="Find your name" placeholder="Find your name" value={find} onChange={e => setFind(e.target.value)} />}
      <div className="ask-rows">
        {list.map(p => (p.taken
          ? <button key={p.id} type="button" className="ask-row" disabled><span>{p.name}</span><small>✓ Started</small></button>
          : <button key={p.id} type="button" className="ask-row solid" onClick={() => onPick(p)}><span>{p.name}</span></button>))}
      </div>
      {!list.length && <p>Can’t find your name? Ask your game master to add you.</p>}
      {list.some(p => p.taken) && <p className="ask-label">Yours says “Started”? Use the phone or link you started with, or ask your game master.</p>}
    </AskScreen>
  )
}
