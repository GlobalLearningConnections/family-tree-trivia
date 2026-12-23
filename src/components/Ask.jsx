// What people see from their invite link: one easy question per screen, each asked by a
// village character. Everything saves as they type, and everything can be skipped.
import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useSearchParams } from 'react-router-dom'
import AskScreen, { Back, Lights, Row } from './AskScreen.jsx'
import { shrinkPhoto } from '../lib/useGame.js'
import { meProfile, meSub, meRemoveSub, uploadPhoto, saveState } from '../lib/store.js'
import { ageOf, kidsManagedBy } from '../lib/family.js'
import { showDay } from '../lib/dates.js'
import { FEET, INCHES, fromFeet, fromCm, heightParts, showHeight } from '../lib/height.js'
import { useDraft } from '../lib/useDraft.js'
import { ideasFor, addIdea, truthSlot, written } from '../lib/ideas.js'
import { QUESTIONS, MONTHS, BLANK, question, factsOf, toAsk, askedBefore, rememberAsked, birthdayFrom, birthdayParts, factToSave, tellOrder } from '../lib/ask.js'

const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), x => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]).join('')

// The screen on show lives in the address, so the phone's own back button goes back one.
export default function Ask({ token, data }) {
  const { game, me, players, links, subs } = data
  const [at, setAt] = useSearchParams()
  const kids = kidsManagedBy(me.id, players, links)
  const lost = players.filter(p => p.memorial)
  const p = [me, ...kids, ...lost].find(x => x.id === at.get('for')) ?? players.find(x => x.id === me.id) ?? me
  const step = at.get('q') ?? 'hello', fact = at.get('fact')
  const go = (q, who = p.id, id) => setAt({ q, ...(who === me.id ? {} : { for: who }), ...(id ? { fact: id } : {}) })
  const max = Number(game.settings.factsPerPerson ?? 3)
  const list = toAsk(p, subs, askedBefore(token, p.id))
  const all = { token, game, me, p, subs, kids, lost, go, max, list, forKid: p.id !== me.id && !p.memorial, key: [p.id, step, fact].join() }

  // The next painting is fetched early, so it's there when they tap Next.
  const next = list[list.findIndex(x => x.q.id === step) + 1]?.q
  useEffect(() => { if (next) for (const f of [`${next.scene}.jpg`, `${next.who}.webp`]) new Image().src = `${import.meta.env.BASE_URL}art/ask/${f}` }, [next])

  const { key, ...rest } = all
  if (p.memorial) return question(step)?.kind ? <Question key={key} {...rest} q={question(step)} fact={fact} /> : <Remember key={key} {...rest} />
  if (question(step)) return <Question key={key} {...rest} q={question(step)} fact={fact} />
  if (step === 'done') return <Done key={key} {...rest} />
  if (step === 'answers') return <Answers key={key} {...rest} />
  if (step === 'about') return <About key={key} {...rest} />
  return <Hello key={key} {...rest} />
}

const Next = ({ children, ...rest }) => <button type="button" className="ask-btn" {...rest}>{children}</button>
const Quiet = ({ children, ...rest }) => <button type="button" className="ask-btn quiet" {...rest}>{children}</button>

// "Saved", "Saving…" or no internet, in few words. Says nothing until something was typed.
function Saved({ token, note, quiet }) {
  const s = saveState('t:' + token)
  const text = s === 'offline' ? 'No internet. We’ll send it when you’re back.' : note || (quiet ? '' : s === 'saving' ? 'Saving…' : '✓ Saved')
  return <p className="ask-saved" role="status">{text}</p>
}

// ---- Welcome ----
const stillTime = due => !!due && new Date().toLocaleDateString('en-CA') <= due
const COUNT = ['', 'One quick question', 'Two quick questions', 'Three quick questions', 'Four quick questions', 'Five quick questions', 'Six quick questions', 'Seven quick questions', 'Eight quick questions']
function Hello({ token, game, me, p, list, go, forKid }) {
  const away = !!p.away
  const left = list.find(x => !x.done)?.q, begun = list.some(x => x.done)
  const onward = () => go(left ? left.id : 'answers')
  // Their answer turns the page by itself, once they've seen it take. "Can't come" waits a
  // little longer, so they can read that we still want their answers.
  const [turn, setTurn] = useState(0)
  useEffect(() => { if (turn) { const t = setTimeout(onward, turn); return () => clearTimeout(t) } }, [turn]) // eslint-disable-line react-hooks/exhaustive-deps
  const set = v => { if (v !== away) meProfile(token, p.id, { away: v }); setTurn(v ? 2200 : 350) }
  const due = game.settings.deadline
  return (
    <AskScreen who="pip" name="Pip the elf" look="tall" title={forKid ? `Now for ${p.name}` : `Hi, ${p.name}!`}
      top={forKid && <Back onClick={() => go('done', me.id)} />}
      actions={<Next onClick={onward}>{!left ? (forKid ? 'See their profile' : 'See your profile') : begun ? 'Keep going' : 'Let’s go'}</Next>}>
      <p>{!list.length ? 'We already have everything we need. Thank you!' : !left ? 'Every question is answered. Thank you!' : begun ? 'Pick up where you left off. Everything is optional.' : `${COUNT[list.length]} for our family Christmas game. ${list.length > 1 ? 'Everything is optional.' : 'It’s optional.'}`}{left && stillTime(due) && ` Please finish by ${showDay(due)}.`}</p>
      <fieldset className="ask-coming">
        <legend>{forKid ? `Is ${p.name} coming` : 'Are you coming'}{game.date ? ` on ${showDay(game.date)}` : ' on game night'}?</legend>
        <button type="button" aria-pressed={!away} onClick={() => set(false)}>{forKid ? 'Coming' : 'I’ll be there'}</button>
        <button type="button" aria-pressed={away} onClick={() => set(true)}>{forKid ? 'Can’t come' : 'I can’t come'}</button>
      </fieldset>
      {away && <p role="status">{forKid ? `We’ll miss ${p.name}!` : 'We’ll miss you!'} We’d still love {forKid ? 'their' : 'your'} answers.</p>}
    </AskScreen>
  )
}

// ---- The questions ----
function Question(all) {
  const { token, q, p, list, go } = all
  const i = list.findIndex(x => x.q === q), last = i === list.length - 1
  // Changing one answer, or adding one more, goes back to the list and not on through the rest.
  const [params] = useSearchParams()
  const single = p.memorial || params.has('fact') || i < 0
  const ask = single ? null : list[i].ask
  useEffect(() => { if (ask) rememberAsked(token, p.id, q.id, ask) }) // eslint-disable-line react-hooks/exhaustive-deps
  const home = p.memorial ? 'remember' : 'answers'
  const lit = list.map(x => x.done)
  const onward = () => go(single || last ? home : list[i + 1].q.id)
  const back = () => go(single ? home : i ? list[i - 1].q.id : 'hello')
  const Body = q.id === 'birthday' ? Birthday : q.id === 'height' ? Height : q.id === 'favourites' ? Favourites : q.photo ? Photo : Fact
  return (
    <Body {...all} ask={ask} screen={{
      scene: q.scene, who: q.who, name: q.name,
      top: single ? <Back onClick={back} /> : <Lights lit={lit} at={i + 1} />,
      kicker: single ? null : `Question ${i + 1} of ${list.length} · optional`,
      actions: single ? <Next onClick={onward}>Done</Next>
        // Done is always there: it goes to their profile, however many they've answered.
        : <><Quiet onClick={back}>Back</Quiet>{!last && <Quiet onClick={() => go(home)}>Done</Quiet>}<Next onClick={onward}>{last ? 'Done' : 'Next'}</Next></>,
    }} />
  )
}

function Field({ label, wide, ...rest }) {
  return <label className={`ask-field${wide ? ' wide' : ''}`}><span>{label}</span><input type="text" autoComplete="off" {...rest} /></label>
}

// One sentence, in a box that grows so all of it can be read.
function Line({ label, onChange, ...rest }) {
  return <label className="ask-field"><span>{label}</span><textarea rows={1} {...rest} onChange={e => { e.target.value = e.target.value.replace(/\n/g, ' '); onChange(e) }} /></label>
}

function Birthday({ token, p, forKid, screen }) {
  const [b, setB] = useState(() => birthdayParts(p.birthday))
  const [typed, setTyped] = useState(false)
  const set = (k, v) => {
    const n = { ...b, [k]: v }
    setB(n); setTyped(true)
    const day = birthdayFrom(n)
    if (day || !(n.month || n.day || n.year)) meProfile(token, p.id, { birthday: day })
  }
  const num = (k, len) => e => set(k, e.target.value.replace(/\D/g, '').slice(0, len))
  const some = b.month || b.day || b.year
  const note = some && !birthdayFrom(b) ? (b.month && b.day && b.year.length === 4 ? 'Check the date?' : 'Add the month, day and full year.') : ''
  return (
    <AskScreen {...screen} title={forKid ? `When’s ${p.name}’s birthday?` : 'When’s your birthday?'}>
      <div className="ask-date">
        <label className="ask-field"><span>Month</span><select value={b.month} onChange={e => set('month', e.target.value)}><option value="">Pick</option>{MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select></label>
        <Field label="Day" inputMode="numeric" value={b.day} onChange={num('day', 2)} />
        <Field label="Year" inputMode="numeric" value={b.year} onChange={num('year', 4)} />
      </div>
      {!some && <div style={{ width: '12rem' }}><Field label={forKid ? 'Or just their age' : 'Or just your age'} inputMode="numeric" value={p.age ?? ''} onChange={e => { setTyped(true); meProfile(token, p.id, { age: e.target.value.replace(/\D/g, '').slice(0, 3) }) }} /></div>}
      <Saved token={token} note={note} quiet={!typed} />
    </AskScreen>
  )
}

function Height({ token, p, forKid, screen }) {
  const [h, setH] = useState(() => heightParts(p.profile?.height))
  const [typed, setTyped] = useState(false)
  const cm = h.unit === 'cm'
  const valueOf = x => (x.unit === 'cm' ? fromCm(x.cm) : fromFeet(x.feet, x.inches))
  const set = patch => {
    const n = { ...h, ...patch }, v = valueOf(n)
    setH(n); setTyped(true)
    if (v || !(n.cm || n.feet || n.inches)) meProfile(token, p.id, { profile: { height: v } })
  }
  const pick = (label, k, list, unit) => <label className="ask-field"><span>{label}</span><select value={h[k]} onChange={e => set({ [k]: e.target.value })}><option value="">Pick</option>{list.map(n => <option key={n} value={n}>{n} {unit}</option>)}</select></label>
  const note = valueOf(h) || !(h.cm || h.feet || h.inches) ? '' : cm ? 'Add the full height in centimetres.' : 'Add the feet and the inches.'
  return (
    <AskScreen {...screen} title={forKid ? `How tall is ${p.name}?` : 'How tall are you?'}>
      {cm ? <div style={{ width: '12rem' }}><Field label="Centimetres" inputMode="numeric" value={h.cm} onChange={e => set({ cm: e.target.value.replace(/\D/g, '').slice(0, 3) })} /></div>
        : <div className="ask-height">{pick('Feet', 'feet', FEET, 'ft')}{pick('Inches', 'inches', INCHES, 'in')}</div>}
      <div className="ask-chips"><button type="button" className="ask-chip" onClick={() => setH({ unit: cm ? 'ft' : 'cm', cm: '', feet: '', inches: '' })}>{cm ? 'Use feet and inches' : 'Use centimetres'}</button></div>
      <p>For a tallest to shortest question. Your best guess is fine!</p>
      <Saved token={token} note={note} quiet={!typed} />
    </AskScreen>
  )
}

function Favourites({ token, p, forKid, screen, ask }) {
  const pr = p.profile ?? {}
  const [typed, setTyped] = useState(false)
  const [list, setList] = useState(null)
  const save = (k, v) => { setTyped(true); meProfile(token, p.id, { profile: { [k]: v } }) }
  // Only what isn't known yet: a movie, a song or both.
  const movie = !ask || ask.includes('favMovie'), song = !ask || ask.includes('favSong')
  const what = movie && song ? '' : movie ? 'movie' : 'song'
  return (
    <AskScreen {...screen} title={what ? `What’s ${forKid ? `${p.name}’s` : 'your'} favourite Christmas ${what}?` : `What are ${forKid ? `${p.name}’s` : 'your'} Christmas favourites?`}>
      {movie && <Field label="Movie" placeholder="The one you never skip" value={pr.favMovie ?? ''} onChange={e => save('favMovie', e.target.value)} />}
      {song && <Field label="Song" placeholder="The one you sing loudest" value={pr.favSong ?? ''} onChange={e => save('favSong', e.target.value)} />}
      <div className="ask-chips">{movie && <More onClick={() => setList('movie')}>Movie ideas</More>}{song && <More onClick={() => setList('song')}>Song ideas</More>}</div>
      <Saved token={token} quiet={!typed} />
      {list && <Ideas {...ideasFor(list)} onPick={t => { setList(null); save(list === 'movie' ? 'favMovie' : 'favSong', t) }} onClose={() => setList(null)} />}
    </AskScreen>
  )
}

// The favourite questions, on buttons: [button, what it types, grown-ups only]. Every
// text is also in lib/ideas.js, which is how an unfinished one is known.
const CHIPS = {
  story: [['Trouble as a kid', 'The most trouble I ever got into as a kid was when '], ['Kitchen disaster', 'My worst kitchen disaster was when '], ['Broke something', 'I never confessed that I broke '], ['Believed too long', 'For way too long, I believed '], ['Worst gift', 'The worst gift ever was ']],
  truth: [['Strangest job', 'The strangest job I’ve had was '], ['Met a star', 'I once met '], ['Weirdest food', 'The weirdest thing I’ve eaten is '], ['Secret talent', 'I can '], ['Won something', 'I once won ']],
  number: [['Speeding tickets', 'How many speeding tickets have I had?', true], ['First dates', 'How many first dates have I been on?', true], ['Days with no shower', 'What’s the longest I’ve gone without showering, in days?'], ['Christmas cookies', 'How many Christmas cookies could I eat in one sitting?'], ['First kiss', 'How old was I at my first kiss?', true]],
}

// A story, two truths and a fib, or a number. One being written stays on this phone until
// every part is filled in, then it saves itself.
function Fact({ token, p, me, subs, q, fact, forKid, screen, go }) {
  const kind = q.kind
  const mine = factsOf(subs, p.id, kind).filter(s => !p.memorial || s.by === me.id)
  const [draft, setDraft] = useDraft(`fact:${token}:${p.id}:${kind}`, null)
  const [open] = useState(() => {
    const saved = fact ? mine.find(s => s.id === fact) : mine[0]
    if (saved) return { id: saved.id, d: { ...BLANK, ...saved.data } }
    if (draft) return { id: draft.id, d: { ...BLANK, ...draft.d } }
    return { id: fact && fact !== 'new' ? fact : newId(), d: BLANK }
  })
  const [d, setD] = useState(open.d)
  const [typed, setTyped] = useState(false)
  const [list, setList] = useState(null)
  const saved = mine.some(s => s.id === open.id)
  useEffect(() => { if (saved && draft?.id === open.id) setDraft(null) }, [saved, draft, open.id, setDraft])
  const lost = p.memorial ? p.name : ''
  const set = patch => {
    const n = { ...d, ...patch }
    setD(n); setTyped(true)
    if (!saved) setDraft({ id: open.id, d: n })
    const out = factToSave(kind, n, lost)
    if (out) meSub(token, { id: open.id, kind, about: p.id, by: me.id, data: out })
  }
  const remove = () => {
    if (saved) meRemoveSub(token, open.id)
    setDraft(null)
    if (fact || lost) go(lost ? 'remember' : 'answers')
    else { setD(BLANK); setTyped(false) }
  }
  const slots = tellOrder(d.fib)
  const line = (n, text) => set({ lines: d.lines.map((l, i) => (i === slots[n] ? text : l)) })
  const truths = [d.lines[slots[0]], d.lines[slots[1]]]
  // Puts a suggestion in and the cursor after it, ready to finish the sentence. All within
  // the tap itself: phones only open their keyboard then.
  const use = (what, text) => {
    const slot = what === 'truth' ? truthSlot(truths, lost) : 2
    flushSync(() => {
      setList(null)
      if (what === 'story') set({ text: addIdea(d.text ?? '', text, lost) })
      else if (what === 'number') set({ question: text })
      else line(slot, text)
    })
    const el = document.getElementById(`ask-${{ story: 'story', number: 'answer' }[what] ?? slot}`)
    el.focus()
    el.setSelectionRange(el.value.length, el.value.length)
  }
  const adult = ageOf(p) >= 18
  const starts = what => (lost ? null : CHIPS[what].filter(c => adult || !c[2]).map(([say, text]) => <button key={say} type="button" className="ask-chip" onClick={() => use(what, text)}>{say}</button>))
  const title = {
    letter: lost ? `What do you remember about ${lost}?` : forKid ? `Tell us a funny story about ${p.name}` : 'Tell us a funny story about you',
    tale: `Two truths and one fib about ${lost || (forKid ? p.name : 'you')}`,
    number: `What number should we guess about ${lost || (forKid ? p.name : 'you')}?`,
  }[kind]
  const missing = !factToSave(kind, d, lost)
  const note = !typed || !missing ? '' : kind === 'letter' ? (d.text?.trim() ? 'Finish the sentence and it saves.' : '') : kind === 'tale' ? 'Fill in all three and it saves.' : 'Add the question and the number, and it saves.'
  const foot = <div className="ask-line"><Saved token={token} note={note} quiet={!typed} />{saved && <button type="button" className="ask-remove" onClick={remove}>Remove</button>}</div>
  return (
    <AskScreen {...screen} title={title}>
      {kind === 'letter' && <>
        <textarea id="ask-story" aria-label={title} rows={4} value={d.text ?? ''} placeholder={lost ? 'Something they always said or did' : 'Just a sentence or two'} onChange={e => set({ text: e.target.value })} />
        <div className="ask-chips">
          {!lost && <p>Tap one to start.</p>}
          {starts('story')}
          <More onClick={() => setList('story')} />
        </div>
      </>}
      {kind === 'tale' && <>
        {!lost && truthSlot(truths) >= 0 && <div className="ask-chips"><p>Tap one for a true one.</p>{starts('truth')}</div>}
        <Line id="ask-0" label="True" placeholder={lost ? '' : 'I have met a real reindeer'} value={truths[0]} onChange={e => line(0, e.target.value)} />
        <Line id="ask-1" label="Also true" placeholder={lost ? '' : 'I sang on the radio'} value={truths[1]} onChange={e => line(1, e.target.value)} />
        <Line id="ask-2" label="The fib" placeholder="Make this one up" value={d.lines[slots[2]]} onChange={e => line(2, e.target.value)} />
        <div className="ask-chips">
          {truthSlot(truths, lost) >= 0 && <More onClick={() => setList('truth')}>True ideas</More>}
          {!written(d.lines[slots[2]], lost) && <More onClick={() => setList('fib')}>Fib ideas</More>}
        </div>
      </>}
      {kind === 'number' && <>
        <div className="ask-chips">
          <p>Tap one, or write your own.</p>
          {starts('number')}
          <More onClick={() => setList('number')} />
        </div>
        <label className="ask-field"><span>Question</span><textarea rows={2} value={d.question ?? ''} placeholder="How many…?" onChange={e => set({ question: e.target.value.replace(/\n/g, ' ') })} /></label>
        <div className="ask-answer"><Field id="ask-answer" label="Answer" inputMode="decimal" placeholder="0" value={d.answer ?? ''} onChange={e => set({ answer: e.target.value.replace(/[^\d.]/g, '') })} />{foot}</div>
      </>}
      {kind !== 'number' && foot}
      {list && <Ideas {...ideasFor(list, lost, adult)} onPick={text => use(list, text)} onClose={() => setList(null)} />}
    </AskScreen>
  )
}

function PhotoButton({ code, value, onPick }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(false)
  const take = async e => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    setBusy(true); setErr(false)
    try { onPick(await uploadPhoto(code, await shrinkPhoto(f))) } catch { setErr(true) } finally { setBusy(false) }
  }
  const file = <input type="file" accept="image/*" disabled={busy} onChange={take} />
  return (
    <>
      {value ? (
        <div className="ask-got"><span className="ask-print"><img src={value} alt="The photo you added" /></span><div><strong role="status">{busy ? 'Adding…' : 'Got it!'}</strong><label className="ask-chip">Change it{file}</label></div></div>
      ) : (
        <label className="ask-add"><svg aria-hidden="true" width="34" height="34" viewBox="0 0 34 34" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round"><path d="M4 11H10L13 6H21L24 11H30V28H4Z" /><circle cx="17" cy="19" r="5.5" /></svg><span role="status">{busy ? 'Adding…' : 'Add a photo'}</span>{file}</label>
      )}
      {err && <p role="alert">That photo didn’t go through. Try again, or pick another one.</p>}
    </>
  )
}

function Photo({ token, game, p, q, forKid, screen }) {
  const baby = q.id === 'baby'
  return (
    <AskScreen {...screen} title={baby ? (forKid ? `Got a baby photo of ${p.name}?` : 'Got a baby photo of you?') : `One photo of just ${forKid ? p.name : 'you'}`}>
      <p>{baby ? 'A picture of an old print is perfect.' : 'We’ll hide it in the snow globe for everyone to guess.'}</p>
      <PhotoButton code={game.code} value={p.profile?.[q.photo]} onPick={v => meProfile(token, p.id, { profile: { [q.photo]: v } })} />
    </AskScreen>
  )
}

// ---- Suggestions ----
const More = ({ children = 'More suggestions', ...rest }) => (
  <button type="button" className="ask-more" {...rest}><svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M8 2V14M2 8H14" /></svg>{children}</button>
)

function Ideas({ title, list, onPick, onClose }) {
  const box = useRef(null)
  useEffect(() => { const d = box.current; d.showModal(); return () => d.close() }, [])
  return (
    <dialog ref={box} className="ask-ideas" aria-label={title} onCancel={e => { e.preventDefault(); onClose() }} onClick={e => { if (e.target === box.current) onClose() }}>
      <div>
        <header><h2>{title}</h2><button type="button" aria-label="Close" onClick={onClose}><svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round"><path d="M4 4L16 16M16 4L4 16" /></svg></button></header>
        <ul>{list.map(([say, text]) => <li key={say}><button type="button" onClick={() => onPick(text)}>{say}</button></li>)}</ul>
      </div>
    </dialog>
  )
}

// ---- After the questions: their profile to look over, then a thank you ----
function Done({ token, me, p, subs, kids, lost, go, max, forKid, list }) {
  const lit = list.map(x => x.done)
  const state = saveState('t:' + token)
  const stories = factsOf(subs, p.id, 'letter').length
  return (
    <AskScreen who="pip" name="Pip the elf" look="tall lit" title={lit.some(Boolean) || !lit.length ? `Thank you${forKid ? '' : `, ${p.name}`}!` : 'All done!'}
      top={<><Back onClick={() => go('answers')} />{list.length > 0 && <Lights lit={lit} />}</>}>
      <p role="status">{state === 'offline' ? 'No internet right now. Keep this page open and it will send when you’re back.' : state === 'saving' ? 'Saving…' : `${lit.some(Boolean) ? `${forKid ? `${p.name}’s answers are` : 'It’s all'} saved. ` : ''}${p.away ? 'We’ll miss you on game night!' : 'See you on game night.'}`}</p>
      <div className="ask-rows">
        <Row onClick={() => go('answers')}>{forKid ? `See ${p.name}’s profile` : 'See my profile'}</Row>
        {stories > 0 && stories < max && <Row onClick={() => go('story', p.id, 'new')}>Tell another story</Row>}
        {[me, ...kids].filter(k => k.id !== p.id).map(k => <Row key={k.id} onClick={() => go(k.id === me.id ? 'done' : 'hello', k.id)}>{k.id === me.id ? 'Back to my answers' : `Answer for ${k.name}`}</Row>)}
        {!forKid && lost.map(m => <Row key={m.id} onClick={() => (subs.some(s => s.about === m.id && s.by === me.id) ? go('remember', m.id) : go('story', m.id))}>Remember {m.name}</Row>)}
      </div>
    </AskScreen>
  )
}

const short = t => (t.length > 60 ? `${t.slice(0, 58).trimEnd()}…` : t)
const summary = s => short(s.kind === 'letter' ? s.data.text : s.kind === 'tale' ? s.data.lines.join(' · ') : `${s.data.question} ${s.data.answer}`)

function Answers({ token, p, subs, go, max, forKid, list }) {
  const pr = p.profile ?? {}
  const note = q => (q.id === 'birthday' ? (p.birthday ? showDay(p.birthday, { month: 'long', day: 'numeric', year: 'numeric' }) : p.age ? `Age ${p.age}` : '')
    : q.id === 'height' ? showHeight(pr.height) : q.id === 'favourites' ? [pr.favMovie, pr.favSong].filter(Boolean).join(' · ') : pr[q.photo] ? '✓ Added' : '')
  // One they began but didn't finish waits on this phone, and opens where they left it.
  const begun = q => { try { return !!localStorage.getItem(`ftt:draft:fact:${token}:${p.id}:${q.kind}`) } catch { return false } }
  const state = saveState('t:' + token)
  return (
    <AskScreen look="short" title={forKid ? `Here’s ${p.name}’s profile` : `Here’s your profile, ${p.name}!`} top={list.length > 0 && <Lights lit={list.map(x => x.done)} />}
      actions={<><Quiet onClick={() => go(list.at(-1)?.q.id ?? 'hello')}>Back</Quiet><Next onClick={() => go('done')}>Looks good!</Next></>}>
      <p role="status">{state === 'offline' ? 'No internet right now. Keep this page open and it will send when you’re back.' : state === 'saving' ? 'Saving…' : 'Tap anything to add or change it.'}</p>
      <div className="ask-rows">
        {QUESTIONS.map(q => {
          const facts = q.kind ? factsOf(subs, p.id, q.kind) : []
          if (!facts.length) return <Row key={q.id} photos={pr[q.photo] ? [pr[q.photo]] : []} note={note(q) || (q.kind && begun(q) ? 'Not finished yet' : 'Not answered yet')} onClick={() => go(q.id, p.id, 'new')}>{q.short}</Row>
          return [
            ...facts.map(s => <Row key={s.id} note={summary(s)} onClick={() => go(q.id, p.id, s.id)}>{q.short}</Row>),
            facts.length < max && <button key={q.id + '+'} type="button" className="ask-more" onClick={() => go(q.id, p.id, 'new')}>{{ letter: '+ Another story', tale: '+ Another two truths and a fib', number: '+ Another number' }[q.kind]}</button>,
          ]
        })}
        <Row photos={pr.photo ? [pr.photo] : []} note={pr.nickname && `“${pr.nickname}”`} onClick={() => go('about')}>Nickname and photo</Row>
      </div>
    </AskScreen>
  )
}

function About({ token, game, p, go, forKid }) {
  const pr = p.profile ?? {}
  const [typed, setTyped] = useState(false)
  return (
    <AskScreen look="short" title={forKid ? `About ${p.name}` : 'About you'} top={<Back onClick={() => go('answers')} />} actions={<Next onClick={() => go('answers')}>Done</Next>}>
      <Field label="Nickname" value={pr.nickname ?? ''} onChange={e => { setTyped(true); meProfile(token, p.id, { profile: { nickname: e.target.value } }) }} />
      <p className="ask-label">{forKid ? `A photo of ${p.name} now` : 'A photo of you now'}</p>
      <PhotoButton code={game.code} value={pr.photo} onPick={v => meProfile(token, p.id, { profile: { photo: v } })} />
      <Saved token={token} quiet={!typed} />
    </AskScreen>
  )
}

function Remember({ me, p, subs, go, max }) {
  const kinds = QUESTIONS.filter(q => q.kind)
  const mine = subs.filter(s => s.about === p.id && s.by === me.id)
  const names = { letter: 'Memory', tale: 'Two truths and a fib', number: 'Guess the number' }
  return (
    <AskScreen look="short" title={`Remembering ${p.name}`} top={<Back onClick={() => go('done', me.id)} />} actions={<Next onClick={() => go('done', me.id)}>Done</Next>}>
      <p>{mine.length ? 'Thank you. Each one becomes a gentle question on game night.' : 'Each memory becomes a gentle question on game night.'}</p>
      <div className="ask-rows">
        {kinds.flatMap(q => factsOf(mine, p.id, q.kind).map(s => <Row key={s.id} note={summary(s)} onClick={() => go(q.id, p.id, s.id)}>{names[q.kind]}</Row>))}
        {kinds.filter(q => factsOf(mine, p.id, q.kind).length < max).map(q => <button key={q.id} type="button" className="ask-more" onClick={() => go(q.id, p.id, 'new')}>+ {{ letter: 'Share a memory', tale: 'Two truths and a fib', number: 'A number to guess' }[q.kind]}</button>)}
      </div>
    </AskScreen>
  )
}
