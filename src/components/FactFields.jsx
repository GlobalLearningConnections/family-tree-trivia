// The photo and fun fact boxes game masters fill in: on a person's profile (Profiles.jsx)
// and on the page for someone the family has lost (pages/Me.jsx).
import { useEffect, useRef, useState } from 'react'
import { shrinkPhoto } from '../lib/useGame.js'
import { uploadPhoto } from '../lib/store.js'
import { useDraft } from '../lib/useDraft.js'

export function PhotoPick({ label, value, onPick, id, code }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(false)
  const take = async e => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    setBusy(true); setErr(false)
    try { onPick(await uploadPhoto(code, await shrinkPhoto(f))) } catch { setErr(true) } finally { setBusy(false) }
  }
  return (
    <div className="photo-pick">
      {value ? <img className="photo" src={value} alt="" /> : <div className="photo" aria-hidden="true" />}
      <div>
        <strong id={`${id}-label`}>{label}</strong>
        <div className="row">
          <label className="btn ghost small">{busy ? 'Adding…' : value ? 'Change photo' : 'Add a photo'}<input id={id} className="sr-only" type="file" accept="image/*" aria-describedby={`${id}-label`} disabled={busy} onChange={take} /></label>
          {value && !busy && <SureButton onSure={() => onPick('')}>Remove</SureButton>}
        </div>
        {err && <span className="small" role="alert">That photo didn't upload. Try again?</span>}
      </div>
    </div>
  )
}

// Removing takes a second tap, so nobody's answer goes by accident.
function SureButton({ onSure, children }) {
  const [sure, setSure] = useState(false)
  return <button type="button" className={`btn small${sure ? '' : ' ghost'}`} onBlur={() => setSure(false)} onClick={() => { if (sure) onSure(); setSure(!sure) }}>{sure ? 'Tap again to remove' : children}</button>
}

export const KINDS = [
  { id: 'letter', title: 'Unsigned Letter', where: 'The Post Office', help: 'A funny story or a quote, in their own words. The family guesses who wrote it.', example: 'I once drove two hours to the wrong airport for Thanksgiving.' },
  { id: 'tale', title: 'Yule Never Believe It', where: 'The Market', help: 'Two true things and one made-up thing about them. Tap which one is the fib.' },
  { id: 'number', title: 'Peppermint Prediction', where: 'The Sweet Shop', help: 'A question about them with a number answer, asked as if they’re asking it. Closest guess wins.', example: 'How many countries have I visited?' },
]

// The same kinds of facts, worded for someone we're remembering.
export function memoryKinds(name) {
  const help = {
    letter: [`Something ${name} always said`, `A saying, a joke or a quote only ${name} would say. The family guesses who said it.`, `Well, I'll be a monkey's uncle!`],
    tale: ['Yule Never Believe It', `Two true things and one made-up thing about ${name}. Tap which one is the fib.`],
    number: ['Peppermint Prediction', `A question about ${name} with a number answer. Closest guess wins.`, `How many grandkids did ${name} have?`],
  }
  return KINDS.map(k => ({ ...k, title: help[k.id][0], help: help[k.id][1], example: help[k.id][2] ?? k.example }))
}

const BLANK = { lines: ['', '', ''], fib: 2, clues: ['', '', '', ''] }
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), x => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]).join('')

function valid(kind, d) {
  if (kind === 'letter') return !!d.text?.trim()
  if (kind === 'tale') return d.lines.every(l => l.trim())
  if (kind === 'number') return !!d.question?.trim() && d.answer !== undefined && d.answer !== ''
  if (kind === 'recipe') return d.clues.filter(c => c.trim()).length >= 3
  if (kind === 'memory') return !!d.photo && !!d.caption?.trim()
  return false
}
function clean(kind, d) {
  if (kind === 'letter') return { text: d.text }
  if (kind === 'tale') return { lines: d.lines, fib: d.fib }
  if (kind === 'number') return { question: d.question, answer: d.answer }
  if (kind === 'recipe') return { clues: d.clues.filter(c => c.trim()) }
  return { photo: d.photo, caption: d.caption }
}

// One kind of fact: the ones already saved, plus one being written. A fact being
// written is kept on this phone until every part is filled in, then it saves itself.
export function KindSection({ draftKey, code, k, max, mine, onSave, onRemove }) {
  const [draft, setDraft] = useDraft(draftKey, null)
  const [firstId] = useState(newId)
  useEffect(() => { if (draft && mine.some(s => s.id === draft.id)) setDraft(null) }, [draft, mine, setDraft])
  const open = draft ?? (mine.length === 0 ? { id: firstId, d: BLANK } : null)
  const entries = mine.map(s => ({ id: s.id, data: s.data, saved: true }))
  if (open && !mine.some(s => s.id === open.id)) entries.push({ id: open.id, data: open.d, saved: false })
  return (
    <section style={{ borderTop: '2px dashed var(--line)', paddingTop: 12, marginTop: 12 }}>
      <h3>{k.title} <span className="small muted" style={{ fontFamily: 'Baloo 2' }}>{k.where}</span></h3>
      <p className="small muted" style={{ margin: 0 }}>{k.help}</p>
      {entries.map(e => (
        <FactCard key={e.id} fid={e.id} code={code} kind={k} initial={e.data} saved={e.saved}
          onDraft={e.saved ? null : d => setDraft({ id: e.id, d })}
          onSave={data => onSave(e.id, data)}
          onRemove={() => (e.saved ? onRemove(e.id) : setDraft(null))} />
      ))}
      {entries.every(e => e.saved) && mine.length < max && (
        <button className="btn ghost small" style={{ marginTop: 8 }} onClick={() => setDraft({ id: newId(), d: BLANK })}>+ Add {mine.length ? 'another' : 'one'}</button>
      )}
    </section>
  )
}

function FactCard({ fid, code, kind, initial, saved, onDraft, onSave, onRemove }) {
  const [d, setD] = useState(() => ({ ...BLANK, ...initial }))
  const [status, setStatus] = useState(saved ? 'saved' : 'draft')
  // Changed on the person's own phone meanwhile: show theirs, unless it's being typed in here.
  const box = useRef(null)
  const latest = JSON.stringify(initial), [seen, setSeen] = useState(latest)
  useEffect(() => {
    if (!saved || latest === seen || box.current.contains(document.activeElement)) return
    setSeen(latest)
    setD({ ...BLANK, ...JSON.parse(latest) })
    setStatus('saved')
  }, [saved, latest, seen])
  // Every change is handed to the store straight away. It keeps it on this phone
  // and sends it a moment later, so nothing typed is lost.
  const set = (k, v) => {
    const n = { ...d, [k]: v }
    setD(n)
    onDraft?.(n)
    if (valid(kind.id, n)) { onSave(clean(kind.id, n)); setStatus('saved') } else setStatus('incomplete')
  }
  const id = 'f-' + fid
  let body
  if (kind.id === 'letter') {
    body = <textarea aria-label={kind.title} value={d.text ?? ''} onChange={e => set('text', e.target.value)} placeholder={kind.example} />
  } else if (kind.id === 'tale') {
    body = d.lines.map((l, i) => (
      <div key={i} className="row" style={{ marginTop: 6 }}>
        <input aria-label={`Statement ${i + 1}`} style={{ flex: 1 }} value={l} onChange={e => set('lines', d.lines.map((x, j) => (j === i ? e.target.value : x)))} placeholder={i === d.fib ? 'The made-up one' : 'Something true'} />
        <label className="toggle small"><input type="radio" name={id} checked={d.fib === i} onChange={() => set('fib', i)} /> The fib</label>
      </div>
    ))
  } else if (kind.id === 'number') {
    body = <div className="grid2"><input aria-label="Question" value={d.question ?? ''} onChange={e => set('question', e.target.value)} placeholder={kind.example} /><input aria-label="Answer" inputMode="decimal" value={d.answer ?? ''} onChange={e => set('answer', e.target.value.replace(/[^\d.]/g, ''))} placeholder="The number" /></div>
  } else if (kind.id === 'recipe') {
    body = d.clues.map((c, i) => <input key={i} aria-label={`Clue ${i + 1}`} style={{ marginTop: 6 }} value={c} onChange={e => set('clues', d.clues.map((x, j) => (j === i ? e.target.value : x)))} placeholder={['Hardest clue: 1 cup of…', 'Next: 2 spoons of…', 'Easier: a pinch of…', 'Easiest (optional): sprinkle of…'][i]} />)
  } else if (kind.id === 'memory') {
    body = <div className="grid2"><PhotoPick code={code} id={id} label="Photo" value={d.photo} onPick={v => set('photo', v)} /><div><label htmlFor={id + 'c'}>What is it? (where, when or who)</label><input id={id + 'c'} value={d.caption ?? ''} onChange={e => set('caption', e.target.value)} placeholder="Our 2019 trip to the cottage" /></div></div>
  }
  const note = { saved: '✓ Saved', incomplete: saved ? 'Fill in every part and it saves.' : 'Fill in every part and it saves by itself.', draft: '' }[status]
  return (
    <div className="fact-card" ref={box}>
      {body}
      <div className="row" style={{ marginTop: 6, justifyContent: 'space-between' }}>
        <span className="small" role="status">{note}</span>
        <SureButton onSure={onRemove}>Remove</SureButton>
      </div>
    </div>
  )
}
