// Settings: the one password that lets the whole family in, the link to send them, and who
// has picked which name.
import { useCallback, useEffect, useState } from 'react'
import { familyAdmin, setFamilyPassword, undoPick } from '../lib/account.js'
import { undoScan } from '../lib/scan.js'
import QrCard from './QrCard.jsx'

export default function FamilyLogins({ game, players }) {
  const [info, setInfo] = useState(null)
  const [pass, setPass] = useState('')
  const [sent, setSent] = useState('') // the password just saved, to share. It can't be read back later.
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [copied, setCopied] = useState(false)
  const code = game.code
  const load = useCallback(() => familyAdmin(code).then(setInfo, () => {}), [code])
  useEffect(() => { load(); const id = setInterval(() => document.hidden || load(), 20000); return () => clearInterval(id) }, [load])

  const run = async fn => { setBusy(true); setErr(''); try { await fn(); await load() } catch (e) { setErr(e.message) } setBusy(false) }
  const save = e => { e.preventDefault(); run(async () => { await setFamilyPassword(code, pass); setSent(pass.trim()); setPass(''); setEditing(false) }) }
  const link = `${location.origin}${location.pathname}#/family/${code}`
  const text = `Come and join the ${game.family} Christmas Village! Make a login, find our family and pick your name: ${link}${sent ? ` The family password is: ${sent}` : ''}`
  const copy = async () => { try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { /* the other buttons still work */ } }
  const nameOf = id => players.find(p => p.id === id)?.name
  const scans = [...(info?.scans ?? [])].filter(nameOf).sort((a, b) => nameOf(a).localeCompare(nameOf(b)))
  const members = [...(info?.members ?? [])].sort((a, b) => (nameOf(a.player) ?? '').localeCompare(nameOf(b.player) ?? ''))
  return (
    <div className="paper">
      <h2>Family password</h2>
      <p style={{ margin: '0 0 8px' }}>One password for everyone. With it, family can find {game.family}, pick their name and make their profile.</p>
      {info?.set && !editing ? (
        <div className="row">
          <span className="group-now">✓ {sent ? <>Saved: {sent}</> : 'A family password is set'}</span>
          <button type="button" className="btn ghost small" onClick={() => setEditing(true)}>Change it</button>
        </div>
      ) : info && (
        <form className="row" onSubmit={save}>
          <input aria-label="Family password" style={{ flex: '1 1 220px', width: 'auto' }} autoComplete="off" value={pass} onChange={e => { setPass(e.target.value); setErr('') }} placeholder="At least 6 letters or numbers" />
          <button className="btn" disabled={busy || !pass.trim()}>Save family password</button>
          {editing && <button type="button" className="btn ghost" onClick={() => { setEditing(false); setPass(''); setErr('') }}>Cancel</button>}
        </form>
      )}
      {err && <p role="alert" className="form-err">{err}</p>}
      {info?.set && !editing && (
        <>
          <QrCard link={`${location.origin}${location.pathname}#/scan/${info.ref}`} />
          <h3 style={{ marginTop: 18 }}>Or send a message</h3>
          <div className="row">
            <a className="btn small" href={`sms:?&body=${encodeURIComponent(text)}`}>Text the family</a>
            <a className="btn small" href={`mailto:?subject=${encodeURIComponent(`The ${game.family} Christmas Village`)}&body=${encodeURIComponent(text)}`}>Email the family</a>
            <button type="button" className="btn ghost small" onClick={copy}>{copied ? 'Copied!' : 'Copy the message'}</button>
          </div>
          {!sent && <p className="small muted">The message has the link. Add the password yourself, or change it here to include it.</p>}
        </>
      )}
      {members.length + scans.length > 0 && (
        <>
          <h3 style={{ marginTop: 18 }}>Who has joined</h3>
          {scans.map(id => (
            <div key={id} className="group-row">
              <div><strong>{nameOf(id)}</strong><div className="small muted">Scanned the QR code</div></div>
              <button type="button" className="btn ghost small" disabled={busy} title="Wrong person, or a new phone? This frees the name so it can be picked again. Their answers stay." onClick={() => run(() => undoScan(code, id))}>Undo</button>
            </div>
          ))}
          {members.map(m => (
            <div key={m.user} className="group-row">
              <div><strong>{nameOf(m.player) ?? 'No name picked yet'}</strong><div className="small muted">Login: {m.who}</div></div>
              <button type="button" className="btn ghost small" disabled={busy} title="Wrong person? This frees the name so it can be picked again. Their answers stay." onClick={() => run(() => undoPick(code, m.user))}>{m.player ? 'Undo' : 'Remove'}</button>
            </div>
          ))}
        </>
      )}
    </div>
  )
}
