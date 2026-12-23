// Profiles: a game master picks any name and fills in that person's profile for them.
// It's the same profile the person's own link opens.
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { savePlayer, saveProfile, saveSub, removeSub } from '../lib/store.js'
import { ageOf, describeLink } from '../lib/family.js'
import { roleOf } from '../lib/teams.js'
import { QUESTIONS, answered, factsOf } from '../lib/ask.js'
import { FEET, INCHES, fromFeet, fromCm, heightParts } from '../lib/height.js'
import { setRole, BY_GM } from '../lib/people.js'
import { PhotoPick, KindSection, KINDS, memoryKinds } from './FactFields.jsx'
import Titled from './HowTo.jsx'

const byName = players => [...players].sort((a, b) => a.name.localeCompare(b.name))
const nameFor = p => p.name.trim() || 'No name yet'

export function Profiles({ data }) {
  const { players, subs, game } = data
  const [find, setFind] = useState('')
  const want = find.trim().toLowerCase()
  const shown = byName(players).filter(p => `${p.name} ${p.profile?.nickname ?? ''}`.toLowerCase().includes(want))
  return (
    <div className="paper">
      <Titled how="profiles">Profiles</Titled>
      {players.length === 0 ? <p>Add names in <Link to={`/host/${game.code}/people`}>People</Link> first.</p> : <>
        <label htmlFor="find">Find a name</label>
        <input id="find" type="search" autoComplete="off" value={find} onChange={e => setFind(e.target.value)} />
        <ul className="profile-list">
          {shown.map(p => <li key={p.id}><Link to={p.id}><Face p={p} /><span><strong>{nameFor(p)}</strong><small>{progress(p, subs)}</small></span></Link></li>)}
        </ul>
        {!shown.length && <p role="status">Nobody called “{find.trim()}”.</p>}
      </>}
    </div>
  )
}

const Face = ({ p }) => (p.profile?.photo ? <img className="profile-face" src={p.profile.photo} alt="" /> : <span className="profile-face" aria-hidden="true">{p.name.trim().slice(0, 1).toUpperCase() || '?'}</span>)

function progress(p, subs) {
  if (p.memorial) return '✦ In loving memory'
  const n = QUESTIONS.filter(q => answered(q, p, subs)).length
  return n === QUESTIONS.length ? '✓ All filled in' : n ? `${n} of ${QUESTIONS.length} filled in` : 'Nothing filled in yet'
}

export function Profile({ data }) {
  const { who } = useParams()
  const all = byName(data.players), i = all.findIndex(p => p.id === who)
  useEffect(() => { window.scrollTo(0, 0) }, [who])
  const list = `/host/${data.game.code}/profiles`
  if (i < 0) return <div className="paper"><p>This person isn’t in the village any more.</p><Link className="btn" to={list}>All names</Link></div>
  return (
    <>
      <Link className="btn gold profile-back" to={list}>All names</Link>
      <Fields key={who} data={data} p={all[i]} />
      <NextPerson key={'next' + who} all={all} i={i} list={list} />
    </>
  )
}

// Names sort as they're typed, so who comes next is settled when the page opens.
function NextPerson({ all, i, list }) {
  const [id] = useState(all[i + 1]?.id)
  const p = all.find(x => x.id === id)
  return (
    <Link className="next-step" to={p ? `${list}/${p.id}` : list}>
      <span className="next-label">{p ? `Next: ${nameFor(p)}` : 'Back to all names'} <span aria-hidden="true">→</span></span>
    </Link>
  )
}

function HeightField({ value, onSave }) {
  const [h, setH] = useState(() => heightParts(value))
  const set = patch => {
    const n = { ...h, ...patch }, v = n.unit === 'cm' ? fromCm(n.cm) : fromFeet(n.feet, n.inches)
    setH(n)
    if (v || !(n.cm || n.feet || n.inches)) onSave(v)
  }
  const pick = (label, k, list, unit) => <select aria-label={label} value={h[k]} onChange={e => set({ [k]: e.target.value })}><option value="">{unit}</option>{list.map(n => <option key={n} value={n}>{n} {unit}</option>)}</select>
  return (
    <div className="profile-field profile-height" role="group" aria-label="Height">
      <span>Height</span>
      <div>
        {h.unit === 'cm' ? <input aria-label="Height in centimetres" inputMode="numeric" autoComplete="off" value={h.cm} onChange={e => set({ cm: e.target.value.replace(/\D/g, '').slice(0, 3) })} />
          : <>{pick('Feet', 'feet', FEET, 'ft')}{pick('Inches', 'inches', INCHES, 'in')}</>}
        <select aria-label="Feet or centimetres" value={h.unit} onChange={e => setH({ unit: e.target.value, cm: '', feet: '', inches: '' })}><option value="ft">feet</option><option value="cm">cm</option></select>
      </div>
    </div>
  )
}

function Fields({ data, p }) {
  const { game, players, links, subs } = data
  const code = game.code, pr = p.profile ?? {}, lost = !!p.memorial
  const nameOf = id => players.find(x => x.id === id)?.name ?? '?'
  const save = patch => savePlayer(code, { id: p.id, ...patch })
  const setP = k => v => saveProfile(code, p.id, { profile: { [k]: v } })
  const text = (label, value, onChange, rest) => <label className="profile-field">{label}<input autoComplete="off" value={value ?? ''} onChange={e => onChange(e.target.value)} {...rest} /></label>
  const pick = (label, value, onChange, options) => <label className="profile-field">{label}<select value={value} onChange={e => onChange(e.target.value)}>{options.map(([v, say]) => <option key={v} value={v}>{say}</option>)}</select></label>
  const family = links.filter(l => l.a === p.id || l.b === p.id)
  return (
    <>
      <div className="paper">
        <div className="profile-top"><Face p={p} /><div><h2>{nameFor(p)}</h2>{lost && <em>In loving memory</em>}</div></div>
        <div className="grid2">
          {text('Name', p.name, v => save({ name: v }))}
          {text('Nickname', pr.nickname, setP('nickname'))}
          {text('Birthday', p.birthday, v => save({ birthday: v }), { type: 'date' })}
          {!lost && <>
            {text('Age', p.birthday ? ageOf(p) : p.age, v => save({ age: v.replace(/\D/g, '').slice(0, 3) }), { inputMode: 'numeric', disabled: !!p.birthday })}
            <HeightField value={pr.height} onSave={setP('height')} />
            {pick('Boy or girl', p.gender ?? '', v => save({ gender: v }), [['', 'Not set'], ['boy', 'Boy'], ['girl', 'Girl'], ['nonbinary', 'Non-binary']])}
            {pick('Game night', p.away ? 'no' : 'yes', v => save({ away: v === 'no' }), [['yes', 'Coming'], ['no', 'Can’t come']])}
            {pick('Role', roleOf(p), v => setRole(data, p, v), [['player', 'Player'], ['training', 'Player in training'], ['fun', 'Just for fun'], ['gm', 'Game master']])}
            {text('Phone', p.phone, v => save({ phone: v }), { type: 'tel' })}
            {text('Email', p.email, v => save({ email: v }), { type: 'email' })}
          </>}
        </div>
        <div className="row profile-ticks">
          {!lost && <label className="toggle"><input type="checkbox" checked={!!p.noPhone} onChange={e => save({ noPhone: e.target.checked })} /> Doesn’t have a phone</label>}
          <label className="toggle"><input type="checkbox" checked={lost} onChange={e => save({ memorial: e.target.checked })} /> In memory of</label>
        </div>
      </div>
      <div className="paper">
        <h2>Christmas favourites</h2>
        <div className="grid2">
          {text('Movie', pr.favMovie, setP('favMovie'))}
          {text('Song', pr.favSong, setP('favSong'))}
          {text('Holiday food', pr.favFood, setP('favFood'))}
          {text('Tradition', pr.favTradition, setP('favTradition'))}
        </div>
      </div>
      <div className="paper">
        <h2>Photos</h2>
        <div className="grid2">
          <PhotoPick code={code} id="photo-now" label={lost ? 'A photo of them' : 'A photo of them now'} value={pr.photo} onPick={setP('photo')} />
          <PhotoPick code={code} id="photo-baby" shape="oval" label="A baby photo" value={pr.babyPhoto} onPick={setP('babyPhoto')} />
          <PhotoPick code={code} id="photo-globe" label={`A ${lost ? 'favourite' : 'fun'} photo of just them, for the snow globe guess`} value={pr.globePhoto} onPick={setP('globePhoto')} />
        </div>
      </div>
      <div className="paper">
        <h2>{lost ? 'Memories' : 'Fun facts'}</h2>
        {(lost ? memoryKinds(nameFor(p)) : KINDS).map(k => (
          <KindSection key={k.id} draftKey={`fact:host:${code}:${p.id}:${k.id}`} k={k} lost={lost ? nameFor(p) : ''} max={Number(game.settings.factsPerPerson ?? 3)} mine={factsOf(subs, p.id, k.id)}
            onSave={(id, d) => saveSub(code, { id, kind: k.id, about: p.id, data: d, ...(subs.some(s => s.id === id) ? {} : { by: BY_GM }) })} onRemove={id => removeSub(code, id)} />
        ))}
      </div>
      <div className="paper">
        <h2>Family</h2>
        {family.length ? <ul>{family.map(l => <li key={l.id}>{describeLink(l, nameOf)}</li>)}</ul> : <p>Not connected to anyone yet.</p>}
        <Link className="btn ghost small" to={`/host/${code}/connections`}>Change connections</Link>
      </div>
    </>
  )
}
