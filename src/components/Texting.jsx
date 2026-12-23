// The host's speech bubble: pick anybody, change the words, and open it in the host's own
// messages app. They press send there. On the waiting screen and beside Nudge all game.
import { useState } from 'react'
import { savePlayer } from '../lib/store.js'
import { playing } from '../lib/family.js'
import { crews, notJoined, openingOf } from '../lib/opening.js'
import { groupText, joinLink, joinWords, numberOf, systemOf, withLink } from '../lib/textThem.js'
import './texting.css'

export const Bubble = () => <svg className="bubble" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3C6.5 3 2 6.6 2 11c0 2.5 1.4 4.7 3.7 6.2L5 21.5l4.6-2.8c.8.2 1.6.3 2.4.3 5.5 0 10-3.6 10-8s-4.5-8-10-8z" /><circle cx="7.5" cy="11" r="1.4" /><circle cx="12" cy="11" r="1.4" /><circle cx="16.5" cy="11" r="1.4" /></svg>

// The host's own words are kept on this device for the next text.
const keep = { get: k => { try { return localStorage.getItem(k) } catch { return null } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v) } catch { /* private tab */ } } }

export default function Texting({ data, first = [], close }) {
  const { game, players } = data, stage = openingOf(data)?.stage, waiting = !!stage && stage !== 'done'
  const usual = joinWords(game, waiting), slot = `ftt:words:${game.code}:${waiting ? 'join' : 'play'}`
  const [words, setWords] = useState(() => keep.get(slot) ?? usual)
  const [link, setLink] = useState(true) // on again every time, so it's never left out by accident
  const [ids, setIds] = useState(first)
  const [copied, setCopied] = useState('')

  const all = playing(players).filter(p => !p.noPhone || numberOf(p))
  const rows = crews(data).map((c, i) => ({ id: c.team.id, colour: c.team.colour, name: c.at != null || !waiting ? c.team.name : `Team ${i + 1}`, people: c.people.map(p => all.find(x => x.id === p.id)).filter(Boolean) })).filter(r => r.people.length)
  const rest = all.filter(p => !rows.some(r => r.people.includes(p)))
  if (rest.length) rows.push({ id: 'rest', colour: '#c99a3c', name: rows.length ? 'the others' : 'them', people: rest })
  const missing = waiting ? notJoined(data).map(p => p.id).filter(id => all.some(p => p.id === id)) : []

  const picked = all.filter(p => ids.includes(p.id)), can = picked.filter(numberOf), cannot = picked.filter(p => !numberOf(p))
  const has = list => list.length > 0 && list.every(id => ids.includes(id))
  const flip = list => setIds(has(list) ? ids.filter(id => !list.includes(id)) : [...new Set([...ids, ...list])])
  const write = v => { setWords(v); setCopied(''); keep.set(slot, v === usual ? null : v) }
  const message = link ? withLink(words, joinLink(game.code)) : words.trim()
  const copy = (what, s) => async () => { try { await navigator.clipboard.writeText(s); setCopied(what) } catch { setCopied('no') } }

  return (
    <section className="texting" aria-label="Text people">
      <h3>Who do you want to text?</h3>
      <div className="tx-quick">
        {missing.length > 0 && <button type="button" aria-pressed={has(missing)} onClick={() => flip(missing)}>Everyone not in yet</button>}
        <button type="button" aria-pressed={has(all.map(p => p.id))} onClick={() => flip(all.map(p => p.id))}>Everyone</button>
        {ids.length > 0 && <button type="button" className="plain" onClick={() => setIds([])}>Clear</button>}
      </div>
      {rows.map(r => (
        <div key={r.id} className="tx-team" style={{ '--team': r.colour }} role="group" aria-label={r.name}>
          <div><button type="button" className="tx-all" aria-pressed={has(r.people.map(p => p.id))} onClick={() => flip(r.people.map(p => p.id))}>All of {r.name}</button>
            {r.people.map(p => <button key={p.id} type="button" aria-pressed={ids.includes(p.id)} onClick={() => flip([p.id])}>{p.name}{!numberOf(p) && <small>no number</small>}</button>)}</div>
          {r.people.filter(p => cannot.includes(p)).map(p => <AddNumber key={p.id} code={game.code} p={p} />)}
        </div>
      ))}
      <label className="tx-words"><span>Your message</span><textarea rows="4" value={words} onChange={e => write(e.target.value)} /></label>
      <label className="tx-link"><input type="checkbox" checked={link} onChange={e => setLink(e.target.checked)} /><span>Add the join link at the end</span></label>
      {words !== usual && <button type="button" className="plain" onClick={() => write(usual)}>Put the usual message back</button>}
      {systemOf() !== 'other' && (can.length && message
        ? <a className="tx-go" target="_top" href={groupText(can.map(numberOf), message)}><Bubble />{can.length === 1 ? `Text ${can[0].name}` : `Text ${can.length} people together`}</a>
        : <p className="tx-go off"><Bubble />{!message ? 'Write a message' : cannot.length ? 'Add their number' : 'Pick someone to text'}</p>)}
      <p className="tx-note">Your messages app opens with this filled in. You press send there.</p>
      <div className="tx-quick">
        <button type="button" className="plain" onClick={copy('words', message)}>{copied === 'words' ? 'Copied!' : 'Copy the message'}</button>
        {can.length > 0 && <button type="button" className="plain" onClick={copy('numbers', can.map(numberOf).join(', '))}>{copied === 'numbers' ? 'Copied!' : can.length > 1 ? 'Copy the numbers' : 'Copy the number'}</button>}
        <button type="button" className="plain" onClick={close}>Close</button>
      </div>
      {copied === 'no' && <p role="alert">This browser won’t copy. Select the message above instead.</p>}
    </section>
  )
}

function AddNumber({ code, p }) {
  const [n, setN] = useState('')
  const [state, setState] = useState('')
  const save = async e => {
    e.preventDefault(); setState('busy')
    try { await savePlayer(code, { id: p.id, phone: n.trim() }) } catch (x) { console.warn(x); setState('no') }
  }
  return (
    <form className="tx-add" onSubmit={save}>
      <label><span>{p.name}’s number</span><input type="tel" autoComplete="off" value={n} onChange={e => setN(e.target.value)} /></label>
      <button type="submit" disabled={!numberOf({ phone: n }) || state === 'busy'}>Save</button>
      {state === 'no' && <p role="alert">That didn’t save. Check your internet and try again.</p>}
    </form>
  )
}

// Beside Nudge, all game long.
export function TextRow({ data }) {
  const [open, setOpen] = useState(false)
  return open ? <Texting data={data} close={() => setOpen(false)} /> : <button type="button" className="tx-open" onClick={() => setOpen(true)}><Bubble />Text someone</button>
}
