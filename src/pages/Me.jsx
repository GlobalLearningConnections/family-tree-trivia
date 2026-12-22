import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useInvite, shrinkPhoto } from '../lib/useGame.js'
import { meProfile, meSub, meRemoveSub, uploadPhoto } from '../lib/store.js'
import { kidsManagedBy } from '../lib/family.js'
import { inGame } from '../lib/challenges.js'
import { showDay } from '../lib/dates.js'
import { useDraft } from '../lib/useDraft.js'
import SaveStatus from '../components/SaveStatus.jsx'
import Garland from '../components/Garland.jsx'
import Titled from '../components/HowTo.jsx'

export default function Me() {
  const { token } = useParams()
  const data = useInvite(token)
  const [who, setWho] = useState(null)
  if (data === undefined) return <div className="scene" />
  const mine = token.startsWith('my:')
  if (!data && mine) return <div className="scene"><div className="wrap"><div className="paper">We couldn't open your profile. <Link to="/family">Log in and pick your name</Link></div></div></div>
  if (!data) return <div className="scene"><div className="wrap"><div className="paper">This invite link isn't working. Ask whoever sent it for a fresh one.</div></div></div>
  const { game, me, players, links, subs } = data
  const kids = kidsManagedBy(me.id, players, links)
  const person = players.find(p => p.id === (who ?? me.id)) ?? me
  const forKid = person.id !== me.id
  const remembered = me.memorial ? [] : players.filter(p => p.memorial)
  if (me.memorial) return <MemoryPage token={token} game={game} p={me} subs={subs.filter(s => s.about === me.id)} />
  return (
    <div className="scene">
      <div className="lights" aria-hidden="true"><Garland count={44} strip /></div>
      <div className="wrap" style={{ maxWidth: 720 }}>
        <h1>The {game.family} Christmas Village</h1>
        <div className="row"><SaveStatus token={token} />{mine && <Link className="btn ghost small light" to="/family">My family</Link>}</div>
        <p style={{ textShadow: '0 2px 8px #000' }}>
          The village runs on family memories. Fill in your profile and send in a few fun facts. Everything is optional, and nobody sees your answers until game night{game.date ? `, ${showDay(game.date)}` : ''}.
          {game.settings.deadline && <> Please send them by {new Date(game.settings.deadline + 'T12:00').toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}.</>}
        </p>
        {kids.length > 0 && (
          <nav className="tabs" aria-label="Whose profile">
            {[me, ...kids].map(p => <a key={p.id} href="#" className={p.id === person.id ? 'on' : ''} onClick={e => { e.preventDefault(); setWho(p.id) }}>{p.id === me.id ? 'Me' : p.name}</a>)}
          </nav>
        )}
        <Coming token={token} game={game} p={person} forKid={forKid} />
        <Profile key={person.id} token={token} game={game} p={person} forKid={forKid} />
        <Facts key={'f' + person.id} token={token} game={game} p={person} by={me.id} subs={subs.filter(s => s.about === person.id)} forKid={forKid} />
        {remembered.map(m => (
          <div key={m.id} className="paper memory-box">
            <h2>✦ Remembering {m.name}</h2>
            <p className="muted">Share a favourite memory of {m.name}. Each one becomes a gentle question in {m.name}'s honour on game night. Only you and the game masters see what you write. Everything here is optional.</p>
            {memoryKinds(m.name).map(k => <KindSection key={k.id} token={token} code={game.code} p={m} by={me.id} k={k} max={game.settings.factsPerPerson ?? 3} mine={subs.filter(s => s.about === m.id && s.by === me.id && s.kind === k.id).sort((x, y) => x.at - y.at)} />)}
          </div>
        ))}
      </div>
    </div>
  )
}

// Coming or not. Nothing is asked of them: everyone is coming until they say otherwise.
function Coming({ token, game, p, forKid }) {
  const away = !!p.away
  const set = v => { if (v !== away) meProfile(token, p.id, { away: v }) }
  const who = forKid ? p.name : 'you'
  return (
    <div className={`paper coming-card${away ? ' away' : ''}`}>
      <h2>{forKid ? `Is ${p.name} coming to game night?` : 'Are you coming to game night?'}</h2>
      {game.date && <p className="muted" style={{ margin: '0 0 8px' }}>{showDay(game.date)}</p>}
      <div className="coming-pick" role="group" aria-label="Game night">
        <button type="button" className={`btn ${away ? 'ghost' : 'gold'}`} aria-pressed={!away} onClick={() => set(false)}>{!away && '✓ '}{forKid ? 'Coming' : 'I’ll be there'}</button>
        <button type="button" className={`btn ${away ? '' : 'ghost'}`} aria-pressed={away} onClick={() => set(true)}>{away && '✓ '}{forKid ? 'Can’t come' : 'I can’t come'}</button>
      </div>
      {away && <p role="status" style={{ marginBottom: 0 }}>We'll miss {who}! {forKid ? `${p.name} won't` : 'You won’t'} be on a team, but the family would still love to play with {forKid ? 'their' : 'your'} fun facts.</p>}
    </div>
  )
}

// The page for someone the family has lost, opened by a game master from Invites.
function MemoryPage({ token, game, p, subs }) {
  const pr = p.profile ?? {}
  const save = patch => meProfile(token, p.id, patch)
  const setP = k => e => save({ profile: { [k]: e.target.value } })
  return (
    <div className="scene">
      <div className="lights" aria-hidden="true"><Garland count={44} strip /></div>
      <div className="wrap" style={{ maxWidth: 720 }}>
        <h1>✦ Remembering {p.name}</h1>
        <SaveStatus token={token} />
        <p style={{ textShadow: '0 2px 8px #000' }}>{p.name} is part of the {game.family} Christmas Village. Anything you add here becomes a gentle question in {p.name}'s honour, and the TV shows "In loving memory of {p.name}" with it. {p.name} isn't on a team. Everything is optional and saves as you type.</p>
        <div className="paper memory-box">
          <h2>{inGame('ice') ? `${p.name}'s favourites` : `Photos of ${p.name}`}</h2>
          {/* Someone we're remembering has their favourites asked about only in Thin Ice. */}
          {inGame('ice') && <>
            <p className="muted small">For Thin Ice.</p>
            <div className="grid2">
              <div><label htmlFor="fs">Favourite Christmas song</label><input id="fs" value={pr.favSong ?? ''} onChange={setP('favSong')} /></div>
              <div><label htmlFor="fm">Favourite Christmas movie</label><input id="fm" value={pr.favMovie ?? ''} onChange={setP('favMovie')} /></div>
              <div><label htmlFor="ff">Favourite holiday food</label><input id="ff" value={pr.favFood ?? ''} onChange={setP('favFood')} /></div>
              <div><label htmlFor="ft">Favourite tradition</label><input id="ft" value={pr.favTradition ?? ''} onChange={setP('favTradition')} /></div>
            </div>
          </>}
          <div className="grid2" style={{ marginTop: 8 }}>
            <PhotoPick code={game.code} id="ph" label={`A photo of ${p.name}`} value={pr.photo} onPick={v => save({ profile: { photo: v } })} />
            <PhotoPick code={game.code} id="pbaby" label="A baby photo (for Baby, It’s Cold Outside)" value={pr.babyPhoto} onPick={v => save({ profile: { babyPhoto: v } })} />
            <PhotoPick code={game.code} id="pglobe" label={`One clear photo of just ${p.name}, funny or from long ago (for Snow Globe Memories)`} value={pr.globePhoto} onPick={v => save({ profile: { globePhoto: v } })} />
          </div>
        </div>
        <div className="paper memory-box">
          <h2>Memories of {p.name}</h2>
          {memoryKinds(p.name).map(k => <KindSection key={k.id} token={token} code={game.code} p={p} by={p.id} k={k} max={game.settings.factsPerPerson ?? 3} mine={subs.filter(s => s.kind === k.id).sort((x, y) => x.at - y.at)} />)}
        </div>
      </div>
    </div>
  )
}

function PhotoPick({ label, value, onPick, id, code }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(false)
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <div className="row">
        {value ? <img className="photo" src={value} alt="" /> : <div className="photo" aria-hidden="true" />}
        <input id={id} type="file" accept="image/*" style={{ maxWidth: 260 }} disabled={busy} onChange={async e => { const f = e.target.files?.[0]; if (!f) return; setBusy(true); setErr(false); try { onPick(await uploadPhoto(code, await shrinkPhoto(f))) } catch { setErr(true) } finally { setBusy(false) } }} />
        {busy && <span className="small">Uploading…</span>}
        {err && <span className="small" role="alert">That photo didn't upload. Try again?</span>}
      </div>
    </div>
  )
}

function Profile({ token, game, p, forKid }) {
  const pr = p.profile ?? {}
  const save = patch => meProfile(token, p.id, patch)
  const setP = k => e => save({ profile: { [k]: e.target.value } })
  return (
    <div className="paper">
      <Titled how="profile">{forKid ? `${p.name}'s profile` : 'Your profile'}</Titled>
      <div className="grid2">
        <div><label htmlFor="pn">Name</label><input id="pn" value={p.name} onChange={e => save({ name: e.target.value })} /></div>
        <div><label htmlFor="pb">Birthday</label><input id="pb" type="date" value={p.birthday ?? ''} onChange={e => save({ birthday: e.target.value })} /></div>
        {!p.birthday && <div><label htmlFor="pa">Or just age</label><input id="pa" inputMode="numeric" value={p.age ?? ''} onChange={e => save({ age: e.target.value })} /></div>}
        <div><label htmlFor="pnick">Nickname (optional)</label><input id="pnick" value={pr.nickname ?? ''} onChange={setP('nickname')} /></div>
      </div>
      <div className="grid2" style={{ marginTop: 8 }}>
        <PhotoPick code={game.code} id="ph" label="A photo of you now" value={pr.photo} onPick={v => save({ profile: { photo: v } })} />
        <PhotoPick code={game.code} id="pbaby" label="A baby photo (for Baby, It’s Cold Outside)" value={pr.babyPhoto} onPick={v => save({ profile: { babyPhoto: v } })} />
        <PhotoPick code={game.code} id="pglobe" label="One clear photo of just you, funny or from long ago (for Snow Globe Memories)" value={pr.globePhoto} onPick={v => save({ profile: { globePhoto: v } })} />
      </div>
      <h3 style={{ marginTop: 16 }}>Favourites</h3>
      <div className="grid2">
        <div><label htmlFor="fs">Favourite Christmas song</label><input id="fs" value={pr.favSong ?? ''} onChange={setP('favSong')} /></div>
        <div><label htmlFor="fm">Favourite Christmas movie</label><input id="fm" value={pr.favMovie ?? ''} onChange={setP('favMovie')} /></div>
        {inGame('ice') && <div><label htmlFor="ff">Favourite holiday food</label><input id="ff" value={pr.favFood ?? ''} onChange={setP('favFood')} /></div>}
        {inGame('ice') && <div><label htmlFor="ft">Favourite tradition</label><input id="ft" value={pr.favTradition ?? ''} onChange={setP('favTradition')} /></div>}
      </div>
    </div>
  )
}

const KINDS = [
  { id: 'letter', title: 'Unsigned Letter', where: 'The Post Office', help: 'A funny story or a quote only you would say. The family guesses who wrote it.', example: 'I once drove two hours to the wrong airport for Thanksgiving.' },
  { id: 'tale', title: 'Yule Never Believe It', where: 'The Market', help: 'Two true things and one made-up thing about yourself. Tap which one is the fib.' },
  { id: 'number', title: 'Peppermint Prediction', where: 'The Sweet Shop', help: 'A question with a number answer about you. Closest guess wins.', example: 'How many countries have I visited?' },
]

// The same kinds of facts, worded for someone we're remembering.
function memoryKinds(name) {
  const help = {
    letter: [`Something ${name} always said`, `A saying, a joke or a quote only ${name} would say. The family guesses who said it.`, `Well, I'll be a monkey's uncle!`],
    tale: ['Yule Never Believe It', `Two true things and one made-up thing about ${name}. Tap which one is the fib.`],
    number: ['Peppermint Prediction', `A question about ${name} with a number answer. Closest guess wins.`, `How many grandkids did ${name} have?`],
  }
  return KINDS.map(k => ({ ...k, title: help[k.id][0], help: help[k.id][1], example: help[k.id][2] ?? k.example }))
}

function Facts({ token, game, p, by, subs, forKid }) {
  const max = game.settings.factsPerPerson ?? 3
  return (
    <div className="paper">
      <Titled how="facts">{forKid ? `Fun facts about ${p.name}` : 'Send in fun facts'}</Titled>
      {KINDS.map(k => <KindSection key={k.id} token={token} code={game.code} p={p} by={by} k={k} max={max} mine={subs.filter(s => s.kind === k.id).sort((x, y) => x.at - y.at)} />)}
    </div>
  )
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
function KindSection({ token, code, p, by, k, max, mine }) {
  const [draft, setDraft] = useDraft(`fact:${token}:${p.id}:${k.id}`, null)
  const [firstId] = useState(newId)
  useEffect(() => { if (draft && mine.some(s => s.id === draft.id)) setDraft(null) }, [draft, mine, setDraft])
  const open = draft ?? (mine.length === 0 ? { id: firstId, d: BLANK } : null)
  const entries = mine.map(s => ({ id: s.id, data: s.data, saved: true }))
  if (open && !mine.some(s => s.id === open.id)) entries.push({ id: open.id, data: open.d, saved: false })
  const save = (id, data) => meSub(token, { id, kind: k.id, about: p.id, by, data })
  return (
    <section style={{ borderTop: '2px dashed var(--line)', paddingTop: 12, marginTop: 12 }}>
      <h3>{k.title} <span className="small muted" style={{ fontFamily: 'Baloo 2' }}>{k.where}</span></h3>
      <p className="small muted" style={{ margin: 0 }}>{k.help}</p>
      {entries.map(e => (
        <FactCard key={e.id} fid={e.id} code={code} kind={k} initial={e.data} saved={e.saved}
          onDraft={e.saved ? null : d => setDraft({ id: e.id, d })}
          onSave={data => save(e.id, data)}
          onRemove={() => (e.saved ? meRemoveSub(token, e.id) : setDraft(null))} />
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
    <div className="fact-card">
      {body}
      <div className="row" style={{ marginTop: 6, justifyContent: 'space-between' }}>
        <span className="small" role="status">{note}</span>
        <button className="btn ghost small" onClick={onRemove}>Remove</button>
      </div>
    </div>
  )
}
