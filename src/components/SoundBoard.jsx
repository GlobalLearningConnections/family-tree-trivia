import { useEffect, useRef, useState } from 'react'
import { say, recordJoe, joeStatus, savePlayer } from '../lib/store.js'
import { uid } from '../lib/ops.js'
import { READY, CHEEKY, joeName, joePeople, welcomes, spoken, tidy, why, linesLeft, MAX_TYPED } from '../lib/joe.js'

const SAVED = code => 'ftt:joe:' + code
const readSaved = code => { try { return JSON.parse(localStorage.getItem(SAVED(code)) || '[]') } catch { return [] } }

// The game master's phone: tap a line and Father Christmas says it on the TV.
export default function SoundBoard({ data, open = false }) {
  const code = data.game.code
  const [tab, setTab] = useState('ready')
  const [who, setWho] = useState('')
  const [typed, setTyped] = useState('')
  const [saved, setSaved] = useState(() => readSaved(code))
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const [status, setStatus] = useState(null)
  const turn = useRef(0) // a newer tap wins over an older one still being recorded
  const people = joePeople(data.players)
  const person = people.find(p => p.id === who)

  useEffect(() => {
    let on = true
    joeStatus(code).then(s => on && setStatus(s))
    return () => { on = false }
  }, [code])

  const keep = text => setSaved(list => {
    const next = [text, ...list.filter(t => t !== text)].slice(0, 12)
    try { localStorage.setItem(SAVED(code), JSON.stringify(next)) } catch { /* private mode */ }
    return next
  })
  const forget = text => setSaved(list => {
    const next = list.filter(t => t !== text)
    try { localStorage.setItem(SAVED(code), JSON.stringify(next)) } catch { /* private mode */ }
    return next
  })

  async function send(line, ok) {
    const sent = await say(code, { id: uid(8), ...line })
    setNote(sent ? ok : 'That didn’t reach the TV. Check your signal and try again.')
  }
  function ready(l) {
    turn.current++
    setBusy(false)
    send({ line: l.id }, `Sent to the TV: ${l.label}`)
  }
  function stop() {
    turn.current++
    setBusy(false)
    send({ stop: true }, 'Father Christmas has stopped.')
  }
  // Record a line (free if he's said it before), then play it unless it's only being saved.
  async function speak(raw, play = true) {
    const text = tidy(raw)
    if (!spoken(text)) return
    const mine = ++turn.current
    setBusy(true)
    setNote(play ? 'Father Christmas is clearing his throat…' : 'Recording it for later…')
    const r = await recordJoe(code, text)
    if (r.limit != null) setStatus(s => ({ ...s, used: r.used, limit: r.limit }))
    if (mine !== turn.current) return
    setBusy(false)
    if (!play) return setNote(r.url ? 'Saved. It will play straight away when you tap it.' : `Saved, but ${why(r.error)}, so the TV’s built-in voice will say it.`)
    await send({ text, ...(r.url ? { url: r.url } : {}) }, r.url ? 'Sent to the TV.' : `Sent to the TV in its built-in voice, because ${why(r.error)}.`)
  }
  function submit(play) {
    const text = tidy(typed)
    if (!spoken(text)) return
    keep(text)
    setTyped('')
    speak(text, play)
  }

  const left = status?.ready ? linesLeft(status) : null
  return (
    <details className="paper joe-board" open={open}>
      <summary><h3>🎙 Father Christmas’s sound board</h3></summary>
      <div className="joe-tabs" role="group" aria-label="Kind of line">
        {[['ready', 'Ready-made'], ['family', 'Family'], ['type', 'Type a line']].map(([id, l]) => (
          <button key={id} type="button" className={tab === id ? 'on' : ''} aria-pressed={tab === id} onClick={() => setTab(id)}>{l}</button>
        ))}
      </div>

      {tab === 'ready' && <div className="joe-grid">
        {READY.map(l => <button key={l.id} type="button" className="btn" title={l.text} onClick={() => ready(l)}>{l.label}</button>)}
      </div>}

      {tab === 'family' && (<>
        <label htmlFor="joe-who">Who is it for?</label>
        <select id="joe-who" value={who} onChange={e => setWho(e.target.value)}>
          <option value="">Pick someone…</option>
          {people.map(p => <option key={p.id} value={p.id}>{joeName(p)}{joeName(p) !== p.name.trim() ? ` (${p.name.trim()})` : ''}</option>)}
        </select>
        {person && <JoeCalls key={person.id} person={person} save={name => savePlayer(code, { id: person.id, joeName: name })} />}
        <div className="joe-grid">
          {CHEEKY.map(c => <button key={c.id} type="button" className="btn" disabled={!person || busy} onClick={() => speak(c.say(joeName(person), person))}>{c.label}</button>)}
        </div>
        {people.length > 0 && <>
          <p className="small" style={{ margin: '14px 0 6px' }}><strong>Welcome everyone by name</strong></p>
          <div className="row">
            {welcomes(data.players).map((t, i, all) => <button key={i} type="button" className="btn gold" disabled={busy} onClick={() => speak(t)}>👋 {all.length > 1 ? `Welcome, part ${i + 1}` : 'Say every name'}</button>)}
          </div>
        </>}
      </>)}

      {tab === 'type' && (<>
        <label htmlFor="joe-typed">What should Father Christmas say?</label>
        <textarea id="joe-typed" maxLength={MAX_TYPED} value={typed} onChange={e => setTyped(e.target.value)} placeholder="Okay Uncle Chuck, be a good chap and quiet down so we can start the show." />
        <div className="small muted" style={{ textAlign: 'right' }}>{typed.length} of {MAX_TYPED}</div>
        <div className="row">
          <button type="button" className="btn gold" style={{ flex: 1, justifyContent: 'center' }} disabled={busy || !spoken(typed)} onClick={() => submit(true)}>▶ Say it now</button>
          <button type="button" className="btn ghost" disabled={busy || !spoken(typed)} onClick={() => submit(false)}>Save for later</button>
        </div>
        {saved.length > 0 && <>
          <p className="small" style={{ margin: '14px 0 6px' }}><strong>Your lines</strong> <span className="muted">(saved on this phone)</span></p>
          {saved.map(t => (
            <div key={t} className="joe-saved">
              <button type="button" className="joe-line" disabled={busy} onClick={() => speak(t)}>▶ {t}</button>
              <button type="button" className="joe-x" aria-label={`Remove: ${t}`} onClick={() => forget(t)}>✕</button>
            </div>
          ))}
        </>}
      </>)}

      <div className="joe-foot">
        <p role="status" className="small">{note || (tab === 'ready' ? 'Tap a line and it plays on the TV.' : status && !status.ready ? `For now the TV’s built-in voice says these, because ${why(status.error ?? 'no_key')}.` : left != null ? `About ${left} new lines left. Repeats are free.` : '')}</p>
        <button type="button" className="btn ghost small" onClick={stop}>◼ Stop</button>
      </div>
    </details>
  )
}

// "Charles" in People, "Uncle Chuck" to Father Christmas.
function JoeCalls({ person, save }) {
  const [name, setName] = useState(joeName(person))
  const done = () => { if (tidy(name) !== joeName(person)) save(tidy(name)) }
  return (
    <div>
      <label htmlFor="joe-name">Father Christmas calls them</label>
      <input id="joe-name" value={name} maxLength={40} onChange={e => setName(e.target.value)} onBlur={done} onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()} />
      <p className="small muted" style={{ margin: '4px 0 0' }}>Type a nickname, or spell it the way it sounds if he says it wrong.</p>
    </div>
  )
}
