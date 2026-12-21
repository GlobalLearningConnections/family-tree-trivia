import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useInvite, shrinkPhoto } from '../lib/useGame.js'
import { meProfile, meSub, meRemoveSub, uploadPhoto } from '../lib/store.js'
import { kidsManagedBy, ageOf } from '../lib/family.js'
import { SubPreview } from './Host.jsx'

export default function Me() {
  const { token } = useParams()
  const data = useInvite(token)
  const [who, setWho] = useState(null)
  if (data === undefined) return <div className="scene" />
  if (!data) return <div className="scene"><div className="wrap"><div className="paper">This invite link isn't working. Ask whoever sent it for a fresh one.</div></div></div>
  const { game, me, players, links, subs } = data
  const kids = kidsManagedBy(me.id, players, links)
  const person = players.find(p => p.id === (who ?? me.id)) ?? me
  const forKid = person.id !== me.id
  return (
    <div className="scene">
      <div className="lights" aria-hidden="true" />
      <div className="wrap" style={{ maxWidth: 720 }}>
        <h1>The {game.family} Christmas Village</h1>
        <p style={{ textShadow: '0 2px 8px #000' }}>
          The village runs on family memories. Fill in your profile and send in a few fun facts. Everything is optional, and nobody sees your answers until game night{game.date ? `, ${new Date(game.date).toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}` : ''}.
          {game.settings.deadline && <> Please send them by {new Date(game.settings.deadline + 'T12:00').toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}.</>}
        </p>
        {kids.length > 0 && (
          <nav className="tabs" aria-label="Whose profile">
            {[me, ...kids].map(p => <a key={p.id} href="#" className={p.id === person.id ? 'on' : ''} onClick={e => { e.preventDefault(); setWho(p.id) }}>{p.id === me.id ? 'Me' : p.name}</a>)}
          </nav>
        )}
        <Profile key={person.id} token={token} game={game} p={person} forKid={forKid} />
        <Facts key={'f' + person.id} token={token} game={game} p={person} by={me.id} subs={subs.filter(s => s.about === person.id)} forKid={forKid} />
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
  const name = forKid ? p.name : 'you'
  return (
    <div className="paper">
      <h2>{forKid ? `${p.name}'s profile` : 'Your profile'}</h2>
      <div className="grid2">
        <div><label htmlFor="pn">Name</label><input id="pn" value={p.name} onChange={e => save({ name: e.target.value })} /></div>
        <div><label htmlFor="pb">Birthday</label><input id="pb" type="date" value={p.birthday ?? ''} onChange={e => save({ birthday: e.target.value })} /></div>
        {!p.birthday && <div><label htmlFor="pa">Or just age</label><input id="pa" inputMode="numeric" value={p.age ?? ''} onChange={e => save({ age: e.target.value })} /></div>}
        <div><label htmlFor="pnick">Nickname (optional)</label><input id="pnick" value={pr.nickname ?? ''} onChange={setP('nickname')} /></div>
      </div>
      <div className="grid2" style={{ marginTop: 8 }}>
        <PhotoPick code={game.code} id="ph" label="A photo of you now" value={pr.photo} onPick={v => save({ profile: { photo: v } })} />
        <PhotoPick code={game.code} id="pbaby" label="A baby photo (for The Lost Portraits)" value={pr.babyPhoto} onPick={v => save({ profile: { babyPhoto: v } })} />
      </div>
      <h3 style={{ marginTop: 16 }}>Favourites</h3>
      <p className="muted small">For Whose Favourite? at Carolers' Corner. The family guesses who picked each one.</p>
      <div className="grid2">
        <div><label htmlFor="fs">Favourite Christmas song</label><input id="fs" value={pr.favSong ?? ''} onChange={setP('favSong')} /></div>
        <div><label htmlFor="fm">Favourite Christmas movie</label><input id="fm" value={pr.favMovie ?? ''} onChange={setP('favMovie')} /></div>
        <div><label htmlFor="ff">Favourite holiday food</label><input id="ff" value={pr.favFood ?? ''} onChange={setP('favFood')} /></div>
        <div><label htmlFor="ft">Favourite tradition</label><input id="ft" value={pr.favTradition ?? ''} onChange={setP('favTradition')} /></div>
      </div>
      <p className="muted small">Saved as you type. {ageOf(p) != null && `Age ${ageOf(p)}.`} Questions about {name} will never be shown to {name}'s own phone during the game.</p>
    </div>
  )
}

const KINDS = [
  { id: 'letter', title: 'Unsigned Letter', where: 'The Post Office', help: 'A funny story or a quote only you would say. The family guesses who wrote it.', example: 'I once drove two hours to the wrong airport for Thanksgiving.' },
  { id: 'tale', title: 'Tall Tale', where: 'The Market', help: 'Two true things and one made-up thing about yourself. Tap which one is the tall tale.' },
  { id: 'number', title: 'Candy Jar number', where: 'The Sweet Shop', help: 'A question with a number answer about you. Closest guess wins.', example: 'How many countries have I visited?' },
  { id: 'recipe', title: 'Recipe for a Relative', where: 'The Gingerbread Bakery', help: 'Clues about you, from hardest to easiest. Each is read one at a time.' },
  { id: 'memory', title: 'Snow Globe memory', where: 'The Toy Shop', help: 'A photo of a family moment, and what it is. It starts zoomed way in.' },
]

function Facts({ token, game, p, by, subs, forKid }) {
  const max = game.settings.factsPerPerson ?? 3
  return (
    <div className="paper">
      <h2>{forKid ? `Fun facts about ${p.name}` : 'Send in fun facts'}</h2>
      <p className="muted">Each one becomes a question at a different stop in the village. Send as many or as few as you like.</p>
      {KINDS.map(k => {
        const mine = subs.filter(s => s.kind === k.id)
        return (
          <section key={k.id} style={{ borderTop: '2px dashed var(--line)', paddingTop: 12, marginTop: 12 }}>
            <h3>{k.title} <span className="small muted" style={{ fontFamily: 'Baloo 2' }}>{k.where}</span></h3>
            <p className="small muted" style={{ margin: 0 }}>{k.help}</p>
            {mine.map(s => (
              <div key={s.id} className="row" style={{ justifyContent: 'space-between', background: 'var(--paper2)', borderRadius: 12, padding: '4px 12px', marginTop: 8 }}>
                <SubPreview s={s} />
                <button className="btn ghost small" onClick={() => meRemoveSub(token, s.id)}>Remove</button>
              </div>
            ))}
            {mine.length < max && <FactForm code={game.code} kind={k} onSave={d => meSub(token, { kind: k.id, about: p.id, by, data: d })} />}
          </section>
        )
      })}
    </div>
  )
}

function FactForm({ code, kind, onSave }) {
  const [d, setD] = useState({ lines: ['', '', ''], fib: 2, clues: ['', '', '', ''] })
  const [saved, setSaved] = useState(false)
  const set = (k, v) => setD(x => ({ ...x, [k]: v }))
  const done = () => { setD({ lines: ['', '', ''], fib: 2, clues: ['', '', '', ''] }); setSaved(true); setTimeout(() => setSaved(false), 2000) }
  const id = 'f-' + kind.id
  let body, ok
  if (kind.id === 'letter') {
    ok = d.text?.trim()
    body = <textarea id={id} aria-label={kind.title} value={d.text ?? ''} onChange={e => set('text', e.target.value)} placeholder={kind.example} />
  } else if (kind.id === 'tale') {
    ok = d.lines.every(l => l.trim())
    body = d.lines.map((l, i) => (
      <div key={i} className="row" style={{ marginTop: 6 }}>
        <input aria-label={`Statement ${i + 1}`} style={{ flex: 1 }} value={l} onChange={e => set('lines', d.lines.map((x, j) => (j === i ? e.target.value : x)))} placeholder={i === d.fib ? 'The made-up one' : 'Something true'} />
        <label className="toggle small"><input type="radio" name={id} checked={d.fib === i} onChange={() => set('fib', i)} /> Tall tale</label>
      </div>
    ))
  } else if (kind.id === 'number') {
    ok = d.question?.trim() && d.answer !== undefined && d.answer !== ''
    body = <div className="grid2"><input aria-label="Question" value={d.question ?? ''} onChange={e => set('question', e.target.value)} placeholder={kind.example} /><input aria-label="Answer" inputMode="decimal" value={d.answer ?? ''} onChange={e => set('answer', e.target.value.replace(/[^\d.]/g, ''))} placeholder="The number" /></div>
  } else if (kind.id === 'recipe') {
    ok = d.clues.filter(c => c.trim()).length >= 3
    body = d.clues.map((c, i) => <input key={i} aria-label={`Clue ${i + 1}`} style={{ marginTop: 6 }} value={c} onChange={e => set('clues', d.clues.map((x, j) => (j === i ? e.target.value : x)))} placeholder={['Hardest clue: 1 cup of…', 'Next: 2 spoons of…', 'Easier: a pinch of…', 'Easiest (optional): sprinkle of…'][i]} />)
  } else if (kind.id === 'memory') {
    ok = d.photo && d.caption?.trim()
    body = <div className="grid2"><PhotoPick code={code} id={id} label="Photo" value={d.photo} onPick={v => set('photo', v)} /><div><label htmlFor={id + 'c'}>What is it? (where, when or who)</label><input id={id + 'c'} value={d.caption ?? ''} onChange={e => set('caption', e.target.value)} placeholder="Our 2019 trip to the cottage" /></div></div>
  }
  return (
    <form style={{ marginTop: 8 }} onSubmit={e => { e.preventDefault(); if (ok) { onSave(kind.id === 'recipe' ? { clues: d.clues.filter(c => c.trim()) } : kind.id === 'tale' ? { lines: d.lines, fib: d.fib } : d); done() } }}>
      {body}
      <div className="row" style={{ marginTop: 8 }}><button className="btn small" disabled={!ok}>Send it in</button>{saved && <span className="small">Sent! Thank you.</span>}</div>
    </form>
  )
}
