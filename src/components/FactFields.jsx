// The photo and fun fact boxes game masters fill in: on a person's profile (Profiles.jsx)
// and on the page for someone the family has lost (pages/Me.jsx).
import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { shrinkPhoto } from '../lib/useGame.js'
import { uploadPhoto } from '../lib/store.js'
import { useDraft } from '../lib/useDraft.js'
import { BLANK, factToSave, tellOrder } from '../lib/ask.js'
import { ideasFor, addIdea, truthSlot, written } from '../lib/ideas.js'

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

const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), x => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]).join('')

// One kind of fact: the ones already saved, plus one being written. A fact being
// written is kept on this phone until every part is filled in, then it saves itself.
// lost: the name of someone we're remembering, so the suggestions are about them.
export function KindSection({ draftKey, k, max, mine, lost, onSave, onRemove }) {
  const [draft, setDraft] = useDraft(draftKey, null)
  const [firstId] = useState(newId)
  useEffect(() => { if (draft && mine.some(s => s.id === draft.id)) setDraft(null) }, [draft, mine, setDraft])
  const open = draft ?? (mine.length === 0 ? { id: firstId, d: BLANK } : null)
  const entries = mine.map(s => ({ id: s.id, data: s.data, saved: true }))
  if (open && !mine.some(s => s.id === open.id)) entries.push({ id: open.id, data: open.d, saved: false })
  return (
    <section style={{ borderTop: '2px dashed var(--line)', paddingTop: 12, marginTop: 12 }}>
      <h3>{k.title} <span className="small muted" style={{ fontFamily: 'Baloo 2' }}>{k.where}</span></h3>
      <p className="fact-help">{k.help}</p>
      {entries.map(e => (
        <FactCard key={e.id} fid={e.id} kind={k} initial={e.data} saved={e.saved} lost={lost}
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

function FactCard({ fid, kind, initial, saved, lost, onDraft, onSave, onRemove }) {
  const [d, setD] = useState(() => ({ ...BLANK, ...initial }))
  const [status, setStatus] = useState(saved ? 'saved' : 'draft')
  // Changed on the person's own phone meanwhile: show theirs, unless it's being typed in here.
  const box = useRef(null)
  const latest = JSON.stringify(initial), [seen, setSeen] = useState(latest)
  useEffect(() => {
    if (!saved || latest === seen || status === 'incomplete' || box.current.contains(document.activeElement)) return
    setSeen(latest)
    setD({ ...BLANK, ...JSON.parse(latest) })
    setStatus('saved')
  }, [saved, latest, seen, status])
  // Every change is handed to the store straight away. It keeps it on this phone
  // and sends it a moment later, so nothing typed is lost. A suggestion nobody has
  // finished yet is never saved.
  const set = patch => {
    const n = { ...d, ...patch }
    setD(n)
    onDraft?.(n)
    const out = factToSave(kind.id, n, lost)
    if (out) onSave(out)
    setStatus(out && (kind.id !== 'letter' || out.text === n.text) ? 'saved' : 'incomplete')
  }
  const id = 'f-' + fid
  const line = (i, text) => set({ lines: d.lines.map((x, j) => (j === i ? text : x)) })

  // Suggestions only ever go where nothing has been written.
  const slots = tellOrder(d.fib), truth = truthSlot([d.lines[slots[0]], d.lines[slots[1]]], lost)
  const isIdea = t => ideasFor('number', lost).list.some(([, idea]) => idea === t)
  const ideas = {
    letter: 'story',
    tale: truth >= 0 ? 'truth' : written(d.lines[d.fib], lost) ? null : 'fib',
    number: !d.question?.trim() || (!d.answer && isIdea(d.question)) ? 'number' : null,
  }[kind.id]
  // Puts it in with the cursor after it, ready to finish the sentence.
  const use = (what, text) => {
    const at = what === 'truth' ? slots[truth] : d.fib
    flushSync(() => {
      if (what === 'story') set({ text: addIdea(d.text ?? '', text, lost) })
      else if (what === 'number') set({ question: text })
      else line(at, text)
    })
    const el = document.getElementById(`${id}-${{ story: 'text', number: 'answer' }[what] ?? at}`)
    el.focus()
    el.setSelectionRange(el.value.length, el.value.length)
  }

  let body
  if (kind.id === 'letter') {
    body = <textarea id={id + '-text'} aria-label={kind.title} value={d.text ?? ''} onChange={e => set({ text: e.target.value })} placeholder={kind.example} />
  } else if (kind.id === 'tale') {
    body = d.lines.map((l, i) => (
      <div key={i} className="row" style={{ marginTop: 6 }}>
        <input id={`${id}-${i}`} aria-label={`Statement ${i + 1}`} style={{ flex: 1 }} value={l} onChange={e => line(i, e.target.value)} placeholder={i === d.fib ? 'The made-up one' : 'Something true'} />
        <label className="toggle small"><input type="radio" name={id} checked={d.fib === i} onChange={() => set({ fib: i })} /> The fib</label>
      </div>
    ))
  } else {
    body = <div className="grid2"><input aria-label="Question" value={d.question ?? ''} onChange={e => set({ question: e.target.value })} placeholder={kind.example} /><input id={id + '-answer'} aria-label="Answer" inputMode="decimal" value={d.answer ?? ''} onChange={e => set({ answer: e.target.value.replace(/[^\d.]/g, '') })} placeholder="The number" /></div>
  }
  const unfinished = kind.id === 'letter' ? 'Finish the sentence and it saves.' : 'Fill in every part and it saves.'
  const note = { saved: '✓ Saved', incomplete: kind.id === 'letter' && !d.text?.trim() ? '' : unfinished, draft: '' }[status]
  return (
    <div className="fact-card" ref={box}>
      {body}
      <div className="fact-foot">
        {ideas && <Suggestions key={ideas} what={ideas} lost={lost} title={kind.title} onUse={text => use(ideas, text)} />}
        <div className="row fact-end">
          <span className="small" role="status">{note}</span>
          <SureButton onSure={onRemove}>Remove</SureButton>
        </div>
      </div>
    </div>
  )
}

// One suggestion at a time, showing exactly what it will type.
const IDEA_FOR = { story: 'Suggestion', truth: 'A true one', fib: 'A fib', number: 'Suggestion' }
function Suggestions({ what, lost, title, onUse }) {
  const [at, setAt] = useState(0)
  const { list } = ideasFor(what, lost), text = list[at][1]
  const step = n => setAt((at + n + list.length) % list.length)
  return (
    <div className="fact-ideas" role="group" aria-label={`Suggestions for ${title}`}>
      <button type="button" className="btn ghost small" onClick={() => step(-1)}>Back</button>
      <p aria-live="polite"><small>{IDEA_FOR[what]}</small>{what === 'number' ? text : `${text.trim().replace(/,$/, '')}…`}</p>
      <button type="button" className="btn ghost small" onClick={() => step(1)}>Next</button>
      <button type="button" className="btn gold small" onClick={() => { onUse(text); step(1) }}>Use this</button>
    </div>
  )
}
