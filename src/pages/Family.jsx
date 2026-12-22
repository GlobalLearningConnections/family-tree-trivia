// For family members: log in, find the family, type its password, pick your name.
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAccount, canLogIn, findFamily, joinFamily, familyPeople, pickMe, myPage } from '../lib/account.js'
import { LoginForm, LogOut } from '../components/Groups.jsx'
import { Page } from './Home.jsx'

export default function Family() {
  const { find } = useParams()
  const { status, families, who } = useAccount()
  const [more, setMore] = useState(false)
  if (!canLogIn) return <Page title="Find your family"><div className="paper">Logins only work on the website.</div></Page>
  if (status === 'loading') return <div className="scene" />
  if (status === 'out') return <Page title="Find your family"><p style={{ fontSize: 19, textShadow: '0 2px 8px #000' }}>First, make a login with your name and a password only you know.</p><LoginForm start="new" /></Page>
  // Joined, but no name picked yet: that comes first.
  const open = families.find(f => !f.player)
  if (open) return <Page title={`Which one is you, ${who.split('@')[0]}?`}><Names key={open.code} family={open} /><div className="paper only-logout"><LogOut /></div></Page>
  const looking = more || !families.length || (find && !families.some(f => f.code === find.toUpperCase()))
  return (
    <Page title={families.length ? 'Your family' : 'Find your family'}>
      {families.map(f => (
        <div key={f.code} className="paper">
          <h2>{f.name}</h2>
          <p style={{ marginTop: 0 }}>The {f.family} Christmas Village</p>
          <div className="row"><Link className="btn" to={myPage(f.code)}>My profile and fun facts</Link><Link className="btn gold" to={`/play/${f.code}`}>Play on game night</Link></div>
        </div>
      ))}
      {looking ? <Finder first={find ?? ''} /> : <p><button type="button" className="btn ghost light" onClick={() => setMore(true)}>+ Find another family</button></p>}
      <div className="paper only-logout"><LogOut /></div>
    </Page>
  )
}

function Finder({ first }) {
  const [text, setText] = useState(first)
  const [found, setFound] = useState(null)
  const [pick, setPick] = useState(null)
  const [pass, setPass] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const run = async fn => { setBusy(true); setErr(''); try { await fn() } catch (e) { setErr(e.message) } setBusy(false) }
  const look = t => run(async () => { const list = await findFamily(t); setFound(list); setPick(list.length === 1 ? list[0] : null) })
  // The link a game master sends already says which family.
  useEffect(() => { if (first) look(first) }, [first])
  return (
    <div className="paper">
      <form onSubmit={e => { e.preventDefault(); look(text) }}>
        <label htmlFor="ff" style={{ marginTop: 0 }}>Your family's last name, or their code</label>
        <div className="row" style={{ flexWrap: 'nowrap' }}>
          <input id="ff" value={text} autoComplete="off" onChange={e => { setText(e.target.value); setFound(null); setPick(null); setErr('') }} />
          <button className="btn" style={{ flex: 'none' }} disabled={busy || text.trim().length < 2}>Search</button>
        </div>
      </form>
      {found?.length === 0 && <p role="status">No family found. Check the spelling, or ask your game master for the code. They need to have set a family password.</p>}
      {found?.length > 0 && (
        <div className="group-list" style={{ marginTop: 12 }}>
          {found.map(f => (
            <button type="button" key={f.ref} className={`name-pick${pick?.ref === f.ref ? ' on' : ''}`} aria-pressed={pick?.ref === f.ref} onClick={() => { setPick(f); setPass(''); setErr('') }}>The {f.family} Christmas Village</button>
          ))}
        </div>
      )}
      {pick && (
        <form onSubmit={e => { e.preventDefault(); run(() => joinFamily(pick.ref, pass)) }}>
          <label htmlFor="fp">Family password</label>
          <div className="row" style={{ flexWrap: 'nowrap' }}>
            <input id="fp" value={pass} autoComplete="off" autoCapitalize="none" onChange={e => { setPass(e.target.value); setErr('') }} placeholder="The one your family shares" />
            <button className="btn gold" style={{ flex: 'none' }} disabled={busy || !pass.trim()}>Go in</button>
          </div>
        </form>
      )}
      {err && <p role="alert" className="form-err">{err}</p>}
    </div>
  )
}

function Names({ family }) {
  const nav = useNavigate()
  const [people, setPeople] = useState(null)
  const [find, setFind] = useState('')
  const [me, setMe] = useState(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  useEffect(() => { familyPeople(family.code).then(setPeople, e => setErr(e.message)) }, [family.code])
  async function yes() {
    setBusy(true); setErr('')
    try { await pickMe(family.code, me.id); nav(myPage(family.code)) } catch (e) {
      setErr(e.message); setMe(null); setBusy(false)
      familyPeople(family.code).then(setPeople, () => {})
    }
  }
  if (me) return (
    <div className="paper">
      <h2>You're {me.name}?</h2>
      <div className="row"><button type="button" className="btn gold" disabled={busy} onClick={yes}>{busy ? 'One moment…' : 'Yes, that’s me'}</button><button type="button" className="btn ghost" disabled={busy} onClick={() => setMe(null)}>No, go back</button></div>
    </div>
  )
  const list = people?.filter(p => p.name.toLowerCase().includes(find.trim().toLowerCase()))
  return (
    <div className="paper">
      <h2>The {family.family} family</h2>
      {err && <p role="alert" className="form-err">{err}</p>}
      <input aria-label="Find your name" placeholder="Type your name" value={find} onChange={e => setFind(e.target.value)} />
      <div className="group-list" style={{ marginTop: 12 }}>
        {list?.map(p => <button type="button" key={p.id} className="name-pick" disabled={p.taken} onClick={() => setMe(p)}>{p.name}{p.taken && <span className="small"> already picked</span>}</button>)}
      </div>
      {list?.length === 0 && <p>Can't find your name? Ask your game master to add you.</p>}
    </div>
  )
}
