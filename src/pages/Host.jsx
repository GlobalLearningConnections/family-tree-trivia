import MusicControls from '../components/MusicControls.jsx'
import { scrollNames } from '../lib/grandRide.js'
import { useState, useRef, useEffect, Fragment } from 'react'
import { useAccount, openedGroup, canLogIn } from '../lib/account.js'
import FamilyLogins from '../components/FamilyLogins.jsx'
import { GroupSettings } from '../components/Groups.jsx'
import { useParams, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom'
import { useGame, inviteUrl } from '../lib/useGame.js'
import { current, isFrozen } from '../lib/night.js'
import { grandOn } from '../lib/finale.js'
import { choosesOn, switchChoosing } from '../lib/chooseStop.js'
import { dayOf, showDay } from '../lib/dates.js'
import { savePlayer, removePlayer, addLink, removeLink, updateGame, saveSub, removeSub, isHost, setTeams, gameMasterLink, online } from '../lib/store.js'
import { readiness, startOver } from '../lib/start.js'
import { useDraft } from '../lib/useDraft.js'
import SaveStatus from '../components/SaveStatus.jsx'
import FamilyTree from '../components/FamilyTree.jsx'
import StopPage from '../components/StopPage.jsx'
import { makeTeams, TEAM_COLOURS, bonusKind, BONUS_LABEL, suggestCaptains, resizeTeams, teamLabel, roleOf, isGM, tagOf } from '../lib/teams.js'
import { useNavigate } from 'react-router-dom'
import { STOPS, RELATIONS } from '../lib/challenges.js'
import { stopPictures } from '../lib/stopArt.js'
import { mascotsFor, mascotArt } from '../lib/mascots.js'
import { showHeight } from '../lib/height.js'
import { ageOf, isKid, kidsManagedBy, describeLink, parentsOf, generations, households, isAway, playing } from '../lib/family.js'
import { Profiles, Profile } from '../components/Profiles.jsx'
import { setRole, BY_GM } from '../lib/people.js'
import { sortFacts } from '../lib/sortFacts.js'
import RemoteQr from '../components/RemoteQr.jsx'
import AwayNote from '../components/AwayNote.jsx'
import Garland from '../components/Garland.jsx'
import Titled from '../components/HowTo.jsx'

// Each group gets a fresh page, so nothing half-typed in one shows up in another.
export default function Host() {
  const { code } = useParams()
  const { status } = useAccount()
  // A bookmark on a new device: the login is still fetching this village's key.
  if (status === 'loading' && !isHost(code)) return <div className="scene" />
  return <Village key={code} code={code} />
}

function Village({ code }) {
  const data = useGame(code)
  const { status } = useAccount()
  useEffect(() => { openedGroup(code) }, [code, status])
  if (data === undefined || (data && isHost(code) && !data.subs)) return <div className="scene" />
  if (!data || !isHost(code)) return <div className="scene"><div className="wrap"><div className="paper">This village wasn't found on this device. {canLogIn && status === 'out' && <><Link to="/login">Log in</Link> or </>}<Link to="/">go home</Link>.</div></div></div>
  const g = data.game
  return (
    <div className="scene">
      <div className="lights" aria-hidden="true"><Garland count={44} strip /></div>
      <div className="wrap">
        <h1>The {g.family} Christmas Village</h1>
        <div className="row host-row"><span className="badge">Game code {g.code}</span><SaveStatus code={code} /><span>{g.date ? showDay(g.date, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) : 'No date set yet'}</span></div>
        <Routes>
          <Route path="people" element={<People data={data} />} />
          <Route path="profiles" element={<Profiles data={data} />} />
          <Route path="profiles/:who" element={<Profile data={data} />} />
          <Route path="connections" element={<Connections data={data} />} />
          <Route path="tree" element={<TreeTab data={data} />} />
          <Route path="invites" element={<Invites data={data} />} />
          <Route path="stops" element={<Stops data={data} />} />
          <Route path="stops/:stop" element={<StopPage data={data} />} />
          <Route path="questions" element={<Questions data={data} />} />
          <Route path="settings" element={<Settings data={data} />} />
          <Route path="mascots" element={<Mascots data={data} />} />
          <Route path="teams" element={<Teams data={data} />} />
          <Route path="*" element={<Navigate to="people" replace />} />
        </Routes>
        <NextStep code={code} />
      </div>
    </div>
  )
}

function People({ data }) {
  const { game, players } = data
  const [paste, setPasteState] = useDraft('paste:' + game.code, '')
  const pasteRef = useRef(paste)
  const setPaste = v => { pasteRef.current = v; setPasteState(v) }
  // Names are added when you press the button or click away from the box.
  async function addMany() {
    const text = pasteRef.current
    if (!text.trim()) return
    setPaste('')
    const seen = new Set(players.map(p => p.name.toLowerCase()))
    for (const name of text.split(/[\n,]+/).map(s => s.trim()).filter(Boolean)) {
      if (seen.has(name.toLowerCase())) continue
      seen.add(name.toLowerCase())
      await savePlayer(game.code, { name })
    }
  }
  const set = (p, k) => e => savePlayer(game.code, { id: p.id, [k]: e.target.value })
  return (
    <>
      <div className="paper">
        <Titled how="people">Who's invited?</Titled>
        <label htmlFor="paste">Add everyone who's invited</label>
        <textarea id="paste" value={paste} onChange={e => setPaste(e.target.value)} onBlur={() => setTimeout(addMany, 200)} placeholder={'Grandma Jean\nGrandpa Bill\nAunt Becky'} />
        <div className="row" style={{ marginTop: 8 }}><button className="btn" onClick={addMany} disabled={!paste.trim()}>Add to the village</button><HeadCount players={players} /></div>
        <AwayNote data={data} />
      </div>
      {players.length > 0 && (
        <div className="paper guest-list">
          <div className="person head"><span>Name</span><span>Game night</span><span>Age</span><span>Boy / girl</span><span title="Player, just for fun (a bonus player on a team) or game master">Role</span><span>Birthday</span><span>Phone</span><span>Email</span><span title="For a little kid or someone without a smartphone">No phone?</span><span /></div>
          {players.map(p => (
            <div className={`person${p.memorial ? ' memorial' : p.away ? ' away' : ''}`} key={p.id}>
              <input aria-label="Name" value={p.name} onChange={set(p, 'name')} />
              {p.memorial ? (
                <>
                  <span /><span /><span /><span />
                  <input aria-label="Birthday" type="date" value={p.birthday} onChange={set(p, 'birthday')} />
                  <span className="mem-note small">✦ In loving memory. Not on a team. Family can share memories of {p.name || 'them'}.</span>
                  <span />
                </>
              ) : (
                <>
                  <select aria-label={`Is ${p.name} coming to game night?`} className="coming" value={p.away ? 'no' : 'yes'} onChange={e => savePlayer(game.code, { id: p.id, away: e.target.value === 'no' })}><option value="yes">Coming</option><option value="no">Can't come</option></select>
                  <input aria-label="Age" inputMode="numeric" className={ageOf(p) == null ? 'age-missing' : ''} title={ageOf(p) == null ? 'No age yet, so they count as a Player' : undefined} value={p.birthday ? ageOf(p) ?? '' : p.age} disabled={!!p.birthday} onChange={set(p, 'age')} placeholder="?" />
                  <select aria-label="Boy or girl" value={p.gender ?? ''} onChange={set(p, 'gender')}><option value="">—</option><option value="boy">Boy</option><option value="girl">Girl</option><option value="nonbinary">Non-binary</option></select>
                  <select aria-label="Role" className={`role-${roleOf(p)}`} value={roleOf(p)} onChange={e => setRole(data, p, e.target.value)}><option value="player">Player</option><option value="training">Player in training</option><option value="fun">Just for fun</option><option value="gm">Game master</option></select>
                  <input aria-label="Birthday" type="date" value={p.birthday} onChange={set(p, 'birthday')} />
                  <input aria-label="Phone" type="tel" value={p.phone} onChange={set(p, 'phone')} placeholder="Phone" />
                  <input aria-label="Email" type="email" value={p.email} onChange={set(p, 'email')} placeholder="Email" />
                  <label className="toggle small no-phone" title="For a little kid or someone without a smartphone. They still play, and teams make sure everyone has phones to answer on."><input type="checkbox" checked={!!p.noPhone} onChange={e => savePlayer(game.code, { id: p.id, noPhone: e.target.checked })} /> 📵<span className="sr-only"> No phone</span></label>
                </>
              )}
              <div className="row" style={{ gap: 6, flexWrap: 'nowrap' }}>
                <button className={`btn ghost small mem-toggle${p.memorial ? ' on' : ''}`} aria-pressed={!!p.memorial} title="Someone the family has lost: remembered in the game, but not a player" onClick={() => savePlayer(game.code, { id: p.id, memorial: !p.memorial })}>✦ In memory of</button>
                <button className="btn ghost small" onClick={() => removePlayer(game.code, p.id)} aria-label={`Remove ${p.name}`}>Remove</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  )
}

function HeadCount({ players }) {
  const away = players.filter(isAway).length, coming = playing(players).length
  return <span className="small head-count"><strong>{coming + away}</strong> invited · <strong>{coming}</strong> coming{away > 0 && <> · <strong>{away}</strong> can't come</>}</span>
}

// A big button at the bottom of each setup tab that goes to the next one.
const NEXT = {
  people: ['connections', 'Connections', 'Who is married, dating, siblings or parents, so teams mix households and parents can fill in for their kids.'],
  connections: ['tree', 'Family tree', 'See the whole family, and tap anyone for their birthday, connections and facts.'],
  tree: ['stops', 'Village stops', 'Pick which challenges to play tonight and how many questions each.'],
  stops: ['invites', 'Invites', 'Text or email everyone their own link to fill in a profile and send fun facts.'],
  invites: ['questions', 'Questions', 'See what the family has sent in, and skip anything you don’t want.'],
  questions: ['mascots', 'Mascots', 'Meet the team mascots, and rename any of them.'],
  mascots: ['teams', 'Teams and start', 'Make fair teams, then start game night.'],
}
function NextStep({ code }) {
  // A single stop's page has no next step: Invites is in the gold seal menu.
  const [, , , tab, stop] = useLocation().pathname.split('/')
  const next = NEXT[tab]
  if (!next || stop) return null
  return (
    <Link className="next-step" to={`/host/${code}/${next[0]}`}>
      <span className="next-label">Next: {next[1]} <span aria-hidden="true">→</span></span>
      <span className="next-why">{next[2]}</span>
    </Link>
  )
}

// The Mascots tab: every team mascot, its name (editable) and a preview of a
// whole team of them, from 1 to 10.
function Mascots({ data }) {
  const { game } = data
  const names = game.settings?.mascotNames ?? {}
  const [counts, setCounts] = useDraft('mascotCounts:' + game.code, {})
  const rename = (id, v) => updateGame(game.code, { settings: { mascotNames: { ...names, [id]: v } } })
  const set = (id, n) => setCounts({ ...counts, [id]: Math.max(1, Math.min(10, n)) })
  return (
    <>
      <div className="paper">
        <Titled how="mascots">Team mascots</Titled>
      </div>
      <div className="mascot-grid">
        {mascotsFor(game).map(m => {
          const n = counts[m.id] ?? 1
          return (
            <div key={m.id} className="paper mascot-card">
              <div className={`mascot-stage n${Math.min(n, 10)}`}>
                {Array.from({ length: n }, (_, k) => (
                  <img key={k} className="mascot-fig" src={mascotArt(m, k)} alt={k ? '' : m.name}
                    style={{ '--d': `${(k * 0.37 + m.id.length * 0.11) % 1.6}s`, '--t': `${2.2 + ((k * 7) % 5) * 0.18}s`, '--s': 1 - ((k * 3) % 4) * 0.04, '--r': `${k % 2 ? -3 : 3}deg`, zIndex: 20 - Math.abs(k - (n - 1) / 2) * 2 | 0 }} />
                ))}
              </div>
              <input className="mascot-name" aria-label={`Name for the ${m.id} team`} value={names[m.id] ?? m.name} placeholder={MASCOT_DEFAULT[m.id]} maxLength={30} onChange={e => rename(m.id, e.target.value)} />
              <div className="mascot-count">
                <button className="btn ghost" aria-label="One fewer" disabled={n <= 1} onClick={() => set(m.id, n - 1)}>−</button>
                <span><strong>{n}</strong> on the team</span>
                <button className="btn ghost" aria-label="One more" disabled={n >= 10} onClick={() => set(m.id, n + 1)}>+</button>
              </div>
            </div>
          )
        })}
      </div>
    </>
  )
}
const MASCOT_DEFAULT = Object.fromEntries(mascotsFor(null).map(m => [m.id, m.name]))

// The Family tree tab: the whole family to look at. Tap anyone for their card.
function TreeTab({ data }) {
  const { players, links, subs } = data
  const nameOf = id => players.find(p => p.id === id)?.name ?? '?'
  return (
    <div className="paper">
      <h2>The {data.game.family} family tree</h2>
      {links.length === 0
        ? <p>Add connections first, and the tree grows here.</p>
        : <FamilyTree players={players} links={links} describe={l => describeLink(l, nameOf)} onRemove={() => {}} autoFit
            hint="Tap anyone to see their birthday, connections and fun facts."
            card={(id, close) => <PersonCard p={players.find(x => x.id === id)} links={links} subs={subs ?? []} nameOf={nameOf} close={close} />} />}
    </div>
  )
}

const FACT_LABEL = { letter: 'Unsigned Letter', tale: 'Yule Never Believe It', number: 'Peppermint Prediction', recipe: 'Clue by clue', memory: 'Snow Globe memory' }
function showBirthday(b) {
  if (!b) return null
  const [y, m, d] = b.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' })
}

function PersonCard({ p, links, subs, nameOf, close }) {
  const [spoil, setSpoil] = useState(false)
  if (!p) return null
  const pr = p.profile ?? {}
  const age = ageOf(p)
  const list = ids => [...new Set(ids)].map(nameOf).join(', ').replace(/, ([^,]*)$/, ' and $1')
  const par = links.filter(l => l.type === 'parent' && l.b === p.id).map(l => l.a)
  const kids = links.filter(l => l.type === 'parent' && l.a === p.id).map(l => l.b)
  const partners = links.filter(l => ['married', 'engaged', 'dating'].includes(l.type) && (l.a === p.id || l.b === p.id))
  const sibs = [...links.filter(l => l.type === 'sibling' && (l.a === p.id || l.b === p.id)).map(l => (l.a === p.id ? l.b : l.a)),
    ...links.filter(l => l.type === 'parent' && par.includes(l.a) && l.b !== p.id).map(l => l.b)]
  const others = links.filter(l => !['parent', 'married', 'engaged', 'dating', 'sibling'].includes(l.type) && (l.a === p.id || l.b === p.id))
  const WORD = { married: 'Married to', engaged: 'Engaged to', dating: 'Dating' }
  const fam = [
    ...partners.map(l => [WORD[l.type], nameOf(l.a === p.id ? l.b : l.a)]),
    par.length && ['Child of', list(par)],
    kids.length && ['Parent of', list(kids)],
    sibs.length && ['Siblings', list(sibs)],
    ...others.map(l => ['Also', describeLink(l, nameOf)]),
  ].filter(Boolean)
  const facts = subs.filter(s => s.about === p.id && s.status !== 'skip')
  const favs = [['Christmas song', pr.favSong], ['Christmas movie', pr.favMovie], ['Holiday food', pr.favFood], ['Tradition', pr.favTradition]].filter(x => x[1])
  return (
    <div className="pcard" role="region" aria-label={`About ${p.name}`}>
      <div className="pcard-top">
        {pr.photo ? <img className="pcard-photo" src={pr.photo} alt="" /> : <div className="pcard-photo" aria-hidden="true">{p.name.slice(0, 1)}</div>}
        <div style={{ flex: 1 }}>
          <h3 style={{ margin: 0 }}>{p.memorial && '✦ '}{p.name}{pr.nickname && <span className="small muted"> "{pr.nickname}"</span>}</h3>
          {p.memorial && <div className="small" style={{ color: '#6B4E8C', fontStyle: 'italic' }}>In loving memory</div>}
        </div>
        <button type="button" className="btn ghost small" onClick={close}>Close</button>
      </div>
      <dl>
        {isAway(p) && <><dt>Game night</dt><dd>Can't come</dd></>}
        {!p.memorial && age != null && <><dt>Age</dt><dd>{age}</dd></>}
        {p.birthday && <><dt>Birthday</dt><dd>{showBirthday(p.birthday)}</dd></>}
        {pr.height && <><dt>Height</dt><dd>{showHeight(pr.height)}</dd></>}
        {fam.map(([k, v], i) => <Fragment key={'f' + i}><dt>{k}</dt><dd>{v}</dd></Fragment>)}
        {favs.map(([k, v]) => <Fragment key={k}><dt>{k}</dt><dd>{v}</dd></Fragment>)}
        {!p.memorial && p.phone && <><dt>Phone</dt><dd>{p.phone}</dd></>}
        {!p.memorial && p.email && <><dt>Email</dt><dd>{p.email}</dd></>}
        {pr.babyPhoto && <><dt>Baby photo</dt><dd>✓ sent in</dd></>}
      </dl>
      {facts.length === 0
        ? <p className="small muted" style={{ marginBottom: 0 }}>No fun facts sent in about {p.name} yet.</p>
        : !spoil
          ? <button type="button" className="btn small" style={{ marginTop: 10 }} onClick={() => setSpoil(true)}>Show {facts.length} fun {facts.length === 1 ? 'fact' : 'facts'} (spoilers for game night!)</button>
          : <div className="facts">
              {facts.map(f => (
                <div className="fact" key={f.id}>
                  <div className="small" style={{ fontWeight: 800 }}>{FACT_LABEL[f.kind] ?? f.kind}{f.by && f.by !== p.id && <span className="muted"> · from {f.by === BY_GM ? 'a game master' : nameOf(f.by)}</span>}</div>
                  {f.kind === 'letter' && <div>"{f.data.text}"</div>}
                  {f.kind === 'tale' && <ul style={{ margin: '4px 0', paddingLeft: 18 }}>{f.data.lines.map((l, i) => <li key={i}>{l}{i === f.data.fib && <strong> (the fib)</strong>}</li>)}</ul>}
                  {f.kind === 'number' && <div>{f.data.question} <strong>{f.data.answer}</strong></div>}
                  {f.kind === 'recipe' && <div>{f.data.clues.join(' · ')}</div>}
                  {f.kind === 'memory' && <div>{f.data.caption}{f.data.photo && <img src={f.data.photo} alt="" />}</div>}
                </div>
              ))}
              <button type="button" className="btn ghost small" onClick={() => setSpoil(false)}>Hide facts</button>
            </div>}
    </div>
  )
}

function Connections({ data }) {
  const { game, players, links } = data
  // Each side can hold several people, so two parents and all their kids connect in one go.
  const [left, setLeft] = useState([''])
  const [right, setRight] = useState([''])
  const [type, setType] = useState('married')
  const [custom, setCustom] = useState('')
  const [done, setDone] = useState('')
  const nameOf = id => players.find(p => p.id === id)?.name ?? '?'
  const as = left.filter(Boolean), bs = right.filter(Boolean)
  const ready = as.length && bs.length && (type !== 'custom' || custom.trim())
  async function add(e) {
    e.preventDefault()
    if (!ready) return
    let n = 0
    for (const a of as) for (const b of bs) {
      if (a === b) continue
      if (type === 'child') await addLink(game.code, { a: b, b: a, type: 'parent' })
      else if (type === 'custom') await addLink(game.code, { a, b, type: 'custom', label: custom.trim() })
      else await addLink(game.code, { a, b, type })
      n++
    }
    setLeft(['']); setRight([''])
    setDone(`Added ${n} connection${n === 1 ? '' : 's'}.`)
    setTimeout(() => setDone(''), 3000)
  }
  const sorted = [...players].sort((x, y) => x.name.localeCompare(y.name))
  const side = (list, setList, other, label, idp) => (
    <div>
      <label htmlFor={idp + 0}>{label}</label>
      {list.map((v, i) => (
        <div key={i} className="row" style={{ gap: 6, marginBottom: 6, flexWrap: 'nowrap' }}>
          <select id={idp + i} value={v} onChange={e => setList(list.map((x, j) => (j === i ? e.target.value : x)))}>
            <option value="">Choose…</option>
            {sorted.filter(p => p.id === v || (!list.includes(p.id) && !other.includes(p.id))).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          {list.length > 1 && <button type="button" className="btn ghost small" aria-label="Remove this person" onClick={() => setList(list.filter((_, j) => j !== i))}>×</button>}
        </div>
      ))}
      <button type="button" className="btn ghost small" onClick={() => setList([...list, ''])}>+ Add another person</button>
    </div>
  )
  return (
    <div className="paper">
      <Titled how="connections">How is everyone connected?</Titled>
      <form className="connect-form" onSubmit={add}>
        {side(left, setLeft, right, 'Person', 'ca')}
        <div>
          <label htmlFor="ct">is</label>
          <select id="ct" value={type} onChange={e => setType(e.target.value)}>
            {RELATIONS.map(r => <option key={r.id} value={r.id}>{r.label}</option>)}
            <option value="child">child of</option>
            <option value="custom">something else (type it)…</option>
          </select>
          {type === 'custom' && <input aria-label="How they're connected" style={{ marginTop: 6 }} value={custom} onChange={e => setCustom(e.target.value)} placeholder="e.g. best friend of, cousin of, grandparent of" />}
        </div>
        {side(right, setRight, left, 'Person', 'cb')}
        <div style={{ alignSelf: 'end' }}>
          <button className="btn" disabled={!ready}>Connect{as.length * bs.length > 1 ? ` all ${as.length * bs.length}` : ''}</button>
          {done && <p className="small" role="status" style={{ margin: '6px 0 0' }}>{done}</p>}
        </div>
      </form>
      {links.length === 0 && <p className="muted" style={{ marginTop: 14 }}>No connections yet. Your family tree will grow here as you add them.</p>}
      {links.length > 0 && <FamilyTree players={players} links={links} describe={l => describeLink(l, nameOf)} onRemove={id => removeLink(game.code, id)} />}
    </div>
  )
}

function inviteText(game, p, kids, remembered = []) {
  const extra = (kids.length ? ` You can fill in for ${kids.map(k => k.name).join(' and ')} too.` : '') + (remembered.length ? ` There's also a spot to share a favourite memory of ${remembered.map(k => k.name).join(' and ')}.` : '')
  return `Hi ${p.name}! The ${game.family} Christmas Village needs your memories for our Christmas trivia game. Make your profile and send in a few fun facts here (it takes 5 minutes):${extra} ${inviteUrl(p.token)}`
}

const smsLink = (phone, text) => `sms:${phone.replace(/[^\d+]/g, '')}?&body=${encodeURIComponent(text)}`

// Everyone can be texted, coming or not. With no number yet, it asks for one first.
function TextInvite({ code, p, text }) {
  const [asking, setAsking] = useState(false)
  const [phone, setPhone] = useState('')
  if (p.phone) return <a className="btn small" href={smsLink(p.phone, text)}>Text</a>
  if (!asking) return <button type="button" className="btn small" onClick={() => setAsking(true)}>Text</button>
  const ready = phone.replace(/\D/g, '').length >= 7
  const send = e => {
    e.preventDefault()
    if (!ready) return
    savePlayer(code, { id: p.id, phone: phone.trim() })
    window.location.href = smsLink(phone, text)
  }
  return (
    <form className="row text-invite" onSubmit={send}>
      <input type="tel" autoFocus autoComplete="off" aria-label={`${p.name}’s phone number`} placeholder={`${p.name}’s number`} value={phone} onChange={e => setPhone(e.target.value)} />
      <button className="btn small" disabled={!ready}>Save and text</button>
    </form>
  )
}

function Invites({ data }) {
  const { game, players, links, subs } = data
  const [copied, setCopied] = useState('')
  async function copy(id, text) {
    try { await navigator.clipboard.writeText(text); setCopied(id); setTimeout(() => setCopied(''), 1500) } catch { setCopied('') }
  }
  const living = players.filter(p => !p.memorial)
  const remembered = players.filter(p => p.memorial)
  const managed = p => isKid(p) && parentsOf(p.id, links).some(id => living.some(x => x.id === id))
  const people = living.filter(p => !managed(p))
  return (
    <div className="paper">
      <Titled how="invites">Send invites</Titled>
      {online && <p className="small"><Link to="../settings" relative="path">Or share one QR code and a family password</Link></p>}
      {people.length > 0 && (
        <p className="small" style={{ margin: '6px 0 10px' }}>
          <span className="invite-key in">Sent facts</span> <span className="invite-key waiting">Nothing sent yet</span>
          <strong style={{ marginLeft: 8 }}>{people.filter(p => subs.some(s => s.by === p.id)).length} of {people.length}</strong> have sent at least one fun fact.
        </p>
      )}
      {people.map(p => {
        const kids = kidsManagedBy(p.id, players, links)
        const text = inviteText(game, p, kids, remembered)
        const sent = subs.filter(s => s.by === p.id).length
        const filled = subs.filter(s => s.about === p.id && s.by === BY_GM).length
        const done = Object.keys(p.profile ?? {}).length > 0
        return (
          <div key={p.id} className={`row invite-row ${sent > 0 ? 'in' : 'waiting'}`} title={sent > 0 ? 'Has sent fun facts' : 'Hasn’t sent any fun facts yet'}>
            <div>
              <strong>{p.name}</strong>{p.away && <span className="away-tag">Can't come</span>}{p.noPhone && <span title="No phone" aria-label="no phone"> 📵</span>} {kids.length > 0 && <span className="muted small">+ {kids.map(k => k.name).join(', ')}</span>}
              <div className="small muted">{done ? 'Profile started' : 'No profile yet'} · {sent} {sent === 1 ? 'fact' : 'facts'} sent{filled > 0 && ` · ${filled} filled in by a game master`}</div>
            </div>
            <div className="row">
              {(p.phone || !p.noPhone) && <TextInvite code={game.code} p={p} text={text} />}
              {p.email && <a className="btn small" href={`mailto:${p.email}?subject=${encodeURIComponent(`The ${game.family} Christmas Village`)}&body=${encodeURIComponent(text)}`}>Email</a>}
              <button className="btn ghost small" onClick={() => copy(p.id, text)}>{copied === p.id ? 'Copied!' : 'Copy invite'}</button>
              <a className="btn ghost small" href={`#/me/${p.token}`} target="_blank" rel="noreferrer">Open</a>
            </div>
          </div>
        )
      })}
      {people.length === 0 && <p>Add people first.</p>}
      {remembered.length > 0 && (
        <div className="paper memory-box" style={{ marginTop: 16 }}>
          <h3 style={{ marginTop: 0 }}>✦ In loving memory</h3>
          <p className="small muted">Everyone's invite page asks them to share a memory of {remembered.map(p => p.name).join(' and ')}. You can also fill in photos and memories yourself here.</p>
          {remembered.map(p => (
            <div key={p.id} className="row" style={{ justifyContent: 'space-between', padding: '6px 0' }}>
              <div><strong>{p.name}</strong><div className="small muted">{(n => `${n} ${n === 1 ? 'memory' : 'memories'} shared`)(subs.filter(s => s.about === p.id).length)}</div></div>
              <a className="btn ghost small" href={`#/me/${p.token}`} target="_blank" rel="noreferrer">Fill in {p.name}'s memories</a>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function Stops({ data }) {
  const { game } = data
  const stops = game.settings.stops
  // Grid of cards or one stop per line. Remembered on this device.
  const [view, setView] = useDraft('stopsView', 'grid')
  const set = (id, patch) => updateGame(game.code, { settings: { stops: { ...stops, [id]: { ...stops[id], ...patch } } } })
  const total = STOPS.filter(s => s.defaultCount && stops[s.id]?.on).reduce((n, s) => n + Number(stops[s.id].count || 0), 0)
  const controls = (s, st) => s.defaultCount ? (
    <>
      <label className="toggle"><input type="checkbox" checked={st.on} onChange={e => set(s.id, { on: e.target.checked })} /> Include</label>
      <label className="toggle small">Questions <input style={{ width: 64 }} type="number" min="1" max="15" value={st.count} disabled={!st.on} onChange={e => set(s.id, { count: e.target.value })} /></label>
    </>
  ) : <span className="small muted">Always part of the story</span>
  return (
    <>
      <div className="notice row" style={{ justifyContent: 'space-between' }}>
        <span>Pick the stops for your game night, and tap any stop to see its page. <strong>{total} questions</strong> in all, about {Math.round(total * 2.2)} minutes of play. <Link to="express" state={{ auto: true }}><strong>▶ Watch every stop play, one after another</strong></Link></span>
        <span className="view-switch" role="group" aria-label="View">
          <button type="button" className={view === 'grid' ? 'on' : ''} aria-pressed={view === 'grid'} onClick={() => setView('grid')}>▦ Grid</button>
          <button type="button" className={view === 'list' ? 'on' : ''} aria-pressed={view === 'list'} onClick={() => setView('list')}>☰ Lines</button>
        </span>
      </div>
      {view === 'list' ? (
        <div className="stop-lines">
          {STOPS.map((s, i) => {
            const st = stops[s.id] ?? { on: true, count: 0 }
            const on = st.on || !s.defaultCount
            return (
              <div key={s.id} className={`stop-line ${on ? '' : 'off'}`}>
                <Link to={s.id} className="stop-pic" style={{ '--d': `${(i % 5) * -3}s` }} aria-label={`Open ${s.name}`}>
                  <img src={stopPictures(s.id, isFrozen(data))[0]} alt="" />
                  <span className="stop-snow" aria-hidden="true" />
                  <span className="stop-num">{i + 1}</span>
                </Link>
                <div className="stop-line-text">
                  <div className="small stop-place">{s.place}{s.type ? ` · ${s.type}` : ''}</div>
                  <h3><Link to={s.id} className="stop-link">{s.name}</Link></h3>
                  <p>{s.what}</p>
                  <div className="row stop-line-ctl">{controls(s, st)}</div>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="stops">
          {STOPS.map(s => {
            const st = stops[s.id] ?? { on: true, count: 0 }
            return (
              <div key={s.id} className={`stop ${st.on ? '' : 'off'}`}>
                <Link to={s.id} aria-label={`Open ${s.name}`}><img src={stopPictures(s.id, isFrozen(data))[0]} alt="" /></Link>
                <div className="b">
                  <h3 style={{ color: 'var(--red)' }}><Link to={s.id} className="stop-link">{s.name}</Link></h3>
                  <div className="small muted">{s.place}{s.type ? ` · ${s.type}` : ''}</div>
                  <div className="small">{s.what}</div>
                  <div className="row" style={{ justifyContent: 'space-between' }}>{controls(s, st)}</div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </>
  )
}

const SUB_LABEL = { letter: 'Unsigned Letter', tale: 'Yule Never Believe It', number: 'Peppermint Prediction', recipe: 'Clue by clue', memory: 'Snow Globe memory' }
const SUB_PLURAL = { letter: 'Unsigned Letters', tale: 'Yule Never Believe Its', number: 'Peppermint Predictions', recipe: 'Clue by clue', memory: 'Snow Globe memories' }

function Questions({ data }) {
  const { game, players, subs } = data
  // Remembered on this device.
  const [by, setBy] = useDraft('questionsBy', 'question')
  const person = by === 'person'
  const nameOf = id => players.find(p => p.id === id)?.name ?? 'Someone'
  const babies = players.filter(p => p.profile?.babyPhoto).length
  const favs = players.filter(p => p.profile?.favSong || p.profile?.favMovie || p.profile?.favFood).length
  const heights = players.filter(p => p.profile?.height).length
  const groups = sortFacts(subs, players, by)
  const titleOf = g => person ? g.name : SUB_PLURAL[g.id]
  const quiet = players.filter(p => !subs.some(s => s.about === p.id))
  const jump = id => document.getElementById(`facts-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  return (
    <div className="paper">
      <Titled how="questions">What the family sent in</Titled>
      {subs.length === 0 ? <p>Nothing yet. Send the invites!</p> : (
        <>
          <span className="view-switch facts-switch" role="group" aria-label="Organize">
            <button type="button" className={person ? '' : 'on'} aria-pressed={!person} onClick={() => setBy('question')}>By question</button>
            <button type="button" className={person ? 'on' : ''} aria-pressed={person} onClick={() => setBy('person')}>By person</button>
          </span>
          <div className="facts-jump">
            {groups.map(g => <button type="button" key={g.id} onClick={() => jump(g.id)}>{titleOf(g)} <b>{g.subs.length}</b></button>)}
          </div>
        </>
      )}
      {groups.map(g => (
        <section key={g.id} id={`facts-${g.id}`} className="facts-group">
          <h3>{titleOf(g)} <span className="facts-count">{g.subs.length}</span></h3>
          <div className="facts-grid">
            {g.subs.map(s => (
              <article key={s.id} className={`fact-tile${s.status === 'skip' ? ' skipped' : ''}`}>
                <div className="fact-tile-top">
                  <strong>{person ? SUB_LABEL[s.kind] : nameOf(s.about)}</strong>
                  {s.by !== s.about && <span className="muted small">{s.by === BY_GM ? 'from a game master' : `from ${nameOf(s.by)}`}</span>}
                </div>
                <div className="fact-tile-body"><SubPreview s={s} /></div>
                <div className="fact-tile-end">
                  {s.status === 'skip' && <span className="small fact-out">Left out</span>}
                  <button className="btn ghost small" onClick={() => saveSub(game.code, { id: s.id, status: s.status === 'skip' ? 'new' : 'skip' })}>{s.status === 'skip' ? 'Use it' : 'Skip'}</button>
                  <button className="btn ghost small" onClick={() => removeSub(game.code, s.id)}>Delete</button>
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}
      {person && subs.length > 0 && quiet.length > 0 && <p className="small facts-quiet"><strong>Nothing yet about:</strong> {quiet.map(p => p.name).join(', ')}</p>}
      <p className="small muted">Also on profiles: {babies} baby {babies === 1 ? 'photo' : 'photos'}, favourites from {favs} {favs === 1 ? 'person' : 'people'}, and {heights} {heights === 1 ? 'height' : 'heights'}.</p>
    </div>
  )
}

export function SubPreview({ s }) {
  const d = s.data ?? {}
  if (s.kind === 'letter') return <p style={{ fontStyle: 'italic', margin: '6px 0' }}>"{d.text}"</p>
  if (s.kind === 'tale') return <ol style={{ margin: '6px 0' }}>{d.lines?.map((t, i) => <li key={i}>{t} {i === d.fib && <span className="badge">the fib</span>}</li>)}</ol>
  if (s.kind === 'number') return <p style={{ margin: '6px 0' }}>{d.question} <strong>{d.answer}</strong></p>
  if (s.kind === 'recipe') return <ul style={{ margin: '6px 0' }}>{d.clues?.filter(Boolean).map((t, i) => <li key={i}>{t}</li>)}</ul>
  if (s.kind === 'memory') return <div className="row" style={{ margin: '6px 0' }}>{d.photo && <img className="photo" src={d.photo} alt="" />}<span>{d.caption}</span></div>
  return null
}

function Settings({ data }) {
  const { game } = data
  const s = game.settings
  const set = patch => updateGame(game.code, { settings: patch })
  return (
    <>
    <GroupSettings game={game} />
    {online && <FamilyLogins game={game} players={data.players} />}
    <div className="paper">
      <h2>Settings for {game.family}</h2>
      <div className="grid2">
        <div><label htmlFor="sf">Family or group name</label><input id="sf" value={game.family} onChange={e => updateGame(game.code, { family: e.target.value })} /></div>
        <div><label htmlFor="sd">Game night (optional)</label><input id="sd" type="date" value={dayOf(game.date)} onChange={e => updateGame(game.code, { date: e.target.value })} /></div>
        <div><label htmlFor="sdl">Last day to send in facts</label><input id="sdl" type="date" value={s.deadline} onChange={e => set({ deadline: e.target.value })} /></div>
        <div><label htmlFor="sfp">Facts each person can send (per kind)</label><input id="sfp" type="number" min="1" max="5" value={s.factsPerPerson} onChange={e => set({ factsPerPerson: Number(e.target.value) })} /></div>
        <div><label htmlFor="ss">Seconds per question</label><input id="ss" type="number" min="10" max="120" value={s.seconds} onChange={e => set({ seconds: Number(e.target.value) })} /></div>
        <div><label htmlFor="sn">Seconds for number questions</label><input id="sn" type="number" min="10" max="180" value={s.numberSeconds} onChange={e => set({ numberSeconds: Number(e.target.value) })} /></div>
      </div>
      <label className="toggle" style={{ marginTop: 14 }}><input type="checkbox" checked={s.bet} onChange={e => set({ bet: e.target.checked })} /> Teams can bet points on the Midnight Snowball</label>
      {online && <CoHost code={game.code} game={game} />}
    </div>
    </>
  )
}

// Off plays the stops in their usual order. It can be switched in the middle of a game.
function WinnersChooseSwitch({ code, game }) {
  const data = useGame(code)
  const late = !!data?.live && !!current(data).step.grand
  return (
    <label className="row" style={{ gap: 10, alignItems: 'center', marginTop: 10 }}>
      <input type="checkbox" checked={choosesOn(game)} disabled={!data || late} onChange={e => switchChoosing(data, e.target.checked)} style={{ width: 22, height: 22 }} />
      <span><strong>🏘 Winners choose the next stop</strong> <span className="small muted">(after each round, the winning team picks the next building on the village map. Off: the usual order)</span></span>
    </label>
  )
}

// What Father Christmas says and writes for each person, and who he welcomes first.
function ScrollNames({ code, game }) {
  const data = useGame(code)
  if (!data) return null
  const scroll = game?.settings?.scroll ?? {}, { here, memory } = scrollNames(data.players, scroll)
  const save = patch => updateGame(code, { settings: { scroll: { ...scroll, ...patch } } })
  const rename = (n, value) => {
    const { [n.id]: _, ...names } = scroll.names ?? {}, mine = data.players.find(p => p.id === n.id)?.name.trim()
    if (value.trim() !== n.write) save({ names: value.trim() && value.trim() !== mine ? { ...names, [n.id]: value.trim() } : names })
  }
  const up = i => { const ids = here.map(n => n.id); [ids[i - 1], ids[i]] = [ids[i], ids[i - 1]]; save({ first: ids }) }
  return (
    <details style={{ margin: '8px 0 0 32px' }}>
      <summary><strong>📜 Names on his scroll</strong> <span className="small muted">(how he says and writes each one, in this order. Nobody’s profile changes)</span></summary>
      {[...here, ...memory].map((n, i) => (
        <div key={n.id} className="row" style={{ gap: 6, marginTop: 6, flexWrap: 'nowrap' }}>
          <input key={n.write} aria-label={`${n.write} on the scroll`} defaultValue={n.write} maxLength={40} onBlur={e => rename(n, e.target.value)} />
          {i > 0 && i < here.length && <button type="button" className="btn ghost small" aria-label={`Welcome ${n.write} sooner`} onClick={() => up(i)}>↑</button>}
          {i >= here.length && <span className="small muted" style={{ whiteSpace: 'nowrap' }}>In memory</span>}
        </div>
      ))}
    </details>
  )
}

// Off gives the short ending. It can't change once the finale has begun.
function GrandFinaleSwitch({ code, game }) {
  const data = useGame(code)
  const on = grandOn(game), late = !!data?.live && ['rest', 'home', 'mailbox', 'verdict', 'key', 'gates', 'northpole', 'awards'].includes(current(data).step.type)
  return (
    <label className="row" style={{ gap: 10, alignItems: 'center', marginTop: 10 }}>
      <input type="checkbox" checked={on} disabled={late} onChange={e => updateGame(code, { settings: { grandFinale: e.target.checked } })} style={{ width: 22, height: 22 }} />
      <span><strong>🎄 The North Pole grand finale</strong> <span className="small muted">{late ? '(the ending has started, so this can’t change now)' : '(after the last question, everything waits for “Finish the game” at the bottom of your phone. Off: the short ending)'}</span></span>
    </label>
  )
}

// A second game master (say, Dad) opens this once on their phone and can run the night too.
function CoHost({ code, game }) {
  const [copied, setCopied] = useState(false)
  const link = gameMasterLink(code)
  const copy = async () => { try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { /* show the link instead */ } }
  const text = `You're a game master for our Christmas Village trivia! Open this on your phone to run the night with me: ${link}`
  return (
    <div style={{ marginTop: 18 }}>
      <Titled as="h3" how="remote">Your phone is the remote</Titled>
      <PhoneLink code={code} />
      <Titled as="h3" how="secondGm" style={{ marginTop: 18 }}>Add a second game master</Titled>
      <p className="small">They can see the answers, so keep this link out of the family chat.</p>
      <div className="row">
        <a className="btn ghost small" href={`sms:?&body=${encodeURIComponent(text)}`}>Text it</a>
        <a className="btn ghost small" href={`mailto:?subject=${encodeURIComponent('Game master link')}&body=${encodeURIComponent(text)}`}>Email it</a>
        <button className="btn ghost small" onClick={copy}>{copied ? 'Copied!' : 'Copy link'}</button>
      </div>
      <label className="row" style={{ gap: 10, alignItems: 'center', marginTop: 10 }}>
        <input type="checkbox" checked={game?.settings?.narrator !== false} onChange={e => updateGame(code, { settings: { narrator: e.target.checked } })} style={{ width: 22, height: 22 }} />
        <span><strong>📖 Father Christmas, the storyteller</strong> <span className="small muted">(in a warm, old-fashioned British voice, he speaks between the stops, and each stop’s own character does the talking inside)</span></span>
      </label>
      <label className="row" style={{ gap: 10, alignItems: 'center', marginTop: 10 }}>
        <input type="checkbox" checked={game?.settings?.captions !== false} onChange={e => updateGame(code, { settings: { captions: e.target.checked } })} style={{ width: 22, height: 22 }} />
        <span><strong>💬 Captions for every character</strong> <span className="small muted">(their words light up on the TV as they say them. Off: speech bubbles)</span></span>
      </label>
      <div style={{ marginTop: 10 }}><MusicControls code={code} game={game} /></div>
      <label className="row" style={{ gap: 10, alignItems: 'center', marginTop: 10 }}>
        <input type="checkbox" checked={game?.settings?.trainArrives !== false} onChange={e => updateGame(code, { settings: { trainArrives: e.target.checked } })} style={{ width: 22, height: 22 }} />
        <span><strong>🚂 The train rolls up at every stop</strong> <span className="small muted">(like on the stop pages: a ride through the village and a hello before each round, about 10 seconds more per stop. Set it before you start the game)</span></span>
      </label>
      <WinnersChooseSwitch code={code} game={game} />
      <label className="row" style={{ gap: 10, alignItems: 'center', marginTop: 10 }}>
        <input type="checkbox" checked={game?.settings?.grandRide !== false} onChange={e => updateGame(code, { settings: { grandRide: e.target.checked } })} style={{ width: 22, height: 22 }} />
        <span><strong>🎅 The grand train ride opening</strong> <span className="small muted">(the train tours the village, then Father Christmas welcomes everyone by name and explains the rules, about 4 minutes. Off: Conductor Orion explains how to play)</span></span>
      </label>
      {game?.settings?.grandRide !== false && <ScrollNames code={code} game={game} />}
      <GrandFinaleSwitch code={code} game={game} />
      <label className="row" style={{ gap: 10, alignItems: 'center', marginTop: 10 }}>
        <input type="checkbox" checked={!!game?.settings?.helperControls} onChange={e => updateGame(code, { settings: { helperControls: e.target.checked } })} style={{ width: 22, height: 22 }} />
        <span><strong>Let the second game master drive</strong> <span className="small muted">(off: they can watch the answers and scores, but only your phone moves the game)</span></span>
      </label>
    </div>
  )
}

function PhoneLink({ code }) {
  const link = gameMasterLink(code, true)
  const [copied, setCopied] = useState(false)
  const copy = async () => { try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { /* the other buttons still work */ } }
  const text = `My game master remote: ${link}`
  return (
    <div className="row">
      <a className="btn small" href={`sms:?&body=${encodeURIComponent(text)}`}>Text it to myself</a>
      <a className="btn ghost small" href={`mailto:?subject=${encodeURIComponent('My game master remote')}&body=${encodeURIComponent(text)}`}>Email it to myself</a>
      <button type="button" className="btn ghost small" onClick={copy}>{copied ? 'Copied!' : 'Copy link'}</button>
      <RemoteQr link={link} />
    </div>
  )
}

// The captain gets a text with their boarding link on game night.
// The text a captain gets with their boarding link.
function CaptainText({ data, team }) {
  const { players, game } = data
  const cap = players.find(p => p.id === team.captain)
  if (!cap) return null
  const link = `${location.origin}${location.pathname}#/board/${game.code}/${team.id}`
  const text = `${cap.name.split(' ')[0]}, you're a team captain for the ${game.family} Christmas Village! When Conductor Orion calls your name at the train station, tap this link, pick your team mascot and snap a photo of your crew. Fastest crew rides up front! ${link}`
  const phone = (cap.phone ?? '').replace(/[^0-9+]/g, '')
  return (
    <div className="row" style={{ gap: 6 }}>
      {phone ? <a className="btn small" href={`sms:${phone}?&body=${encodeURIComponent(text)}`}>💬 Text {cap.name.split(' ')[0]}</a> : <span className="small" style={{ color: 'var(--red)' }}>Add {cap.name.split(' ')[0]}'s phone in People to text them</span>}
      <button type="button" className="btn ghost small" onClick={() => navigator.clipboard?.writeText(text)}>Copy text</button>
    </div>
  )
}

const TEAM_STEPS = ['Game masters', 'How many teams', 'Mascots to pick from', 'Captains', 'People', 'Start']

// Teams and start: five steps, done before game night.
function Teams({ data }) {
  const { game, players, teams: saved } = data
  const [step, setStep] = useDraft('teamsStep:' + game.code, 0)
  const regulars = playing(players).filter(p => !isGM(p) && !bonusKind(p))
  const bonus = playing(players).filter(p => !isGM(p) && bonusKind(p))
  const count = saved?.length || game.settings?.teamCount || Math.max(2, Math.min(12, Math.round(regulars.length / 4)))
  const teams = saved?.length ? saved : resizeTeams([], count)
  const save = t => setTeams(game.code, t)
  const go = i => { setStep(i); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  return (
    <>
      <div className="paper team-steps-head">
        <h2>Teams and start</h2>
        <ol className="team-steps">
          {TEAM_STEPS.map((l, i) => <li key={l}><button className={step === i ? 'on' : i < step ? 'done' : ''} onClick={() => go(i)}><span>{i + 1}</span>{l}</button></li>)}
        </ol>
        <AwayNote data={data} />
      </div>
      {step === 0 && <GameMasters data={data} teams={teams} save={save} />}
      {step === 1 && <TeamCount data={data} teams={teams} count={count} regulars={regulars} bonus={bonus} save={save} />}
      {step === 2 && <MascotChoices data={data} count={count} />}
      {step === 3 && <Captains data={data} teams={teams} save={save} />}
      {step === 4 && <TeamPeople data={data} teams={teams} save={save} />}
      {step === 5 && <StartNight data={data} />}
      {step < 5 && (
        <button className="next-step" onClick={() => go(step + 1)}>
          <span className="next-label">Next: {TEAM_STEPS[step + 1]} <span aria-hidden="true">→</span></span>
          <span className="next-why">{['Choose how many teams, now that you know who is playing.', 'Choose which mascots captains can pick from on game night.', 'Pick one captain for each team.', 'Put everyone on a team, with players in training and just-for-fun extras spread out.', 'Start game night when everyone is here.'][step]}</span>
        </button>
      )}
    </>
  )
}

function GameMasters({ data, teams, save }) {
  const { game, players } = data
  const gms = playing(players).filter(isGM)
  const can = playing(players).sort((a, b) => (ageOf(b) ?? 30) - (ageOf(a) ?? 30))
  const toggle = p => {
    const on = !isGM(p)
    savePlayer(game.code, { id: p.id, role: on ? 'gm' : 'player' })
    if (on && teams.some(t => t.members.includes(p.id))) save(teams.map(t => ({ ...t, members: t.members.filter(m => m !== p.id), fixed: (t.fixed ?? []).filter(m => m !== p.id), captain: t.captain === p.id ? null : t.captain })))
  }
  return (
    <div className="paper">
      <Titled as="h3" how="gameMasters">Who's running the night?</Titled>
      <p className={gms.length ? 'small muted' : 'warn-line'}>{gms.length ? `Game masters: ${gms.map(p => p.name).join(' and ')}` : 'No game master picked yet.'}</p>
      <div className="chips gm-chips">
        {can.map(p => <button key={p.id} type="button" className={`pchip${isGM(p) ? ' gm-on' : ''}`} aria-pressed={isGM(p)} onClick={() => toggle(p)}>{isGM(p) ? '🎩 ' : ''}{p.name}{ageOf(p) != null && <small>{ageOf(p)}</small>}</button>)}
      </div>
    </div>
  )
}

function TeamCount({ data, teams, count, regulars, bonus, save }) {
  const { game } = data
  const set = n => { n = Math.max(2, Math.min(12, n)); updateGame(game.code, { settings: { teamCount: n } }); save(resizeTeams(teams, n)) }
  const per = regulars.length / count
  return (
    <div className="paper">
      <Titled as="h3" how="teamCount">How many teams?</Titled>
      <div className="big-count">
        <button className="btn ghost" aria-label="One fewer team" disabled={count <= 2} onClick={() => set(count - 1)}>−</button>
        <strong>{count}</strong>
        <button className="btn ghost" aria-label="One more team" disabled={count >= 12} onClick={() => set(count + 1)}>+</button>
      </div>
      <p className="muted" style={{ textAlign: 'center' }}>{regulars.length} players, so <strong>{Math.floor(per)}{per % 1 ? `–${Math.ceil(per)}` : ''}</strong> players on each team{bonus.length > 0 && <>, plus about {Math.floor(bonus.length / count)}{bonus.length % count ? `–${Math.ceil(bonus.length / count)}` : ''} ✨ just-for-fun {bonus.length === 1 ? 'extra' : 'extras'}</>}.{playing(data.players).some(isGM) && <> Game masters ({playing(data.players).filter(isGM).map(p => p.name).join(', ')}) aren't counted.</>}</p>
      {bonus.length > 0 && (
        <p className="small muted" style={{ textAlign: 'center' }}>✨ Just for fun: {bonus.map(p => p.name).join(', ')}.</p>
      )}
    </div>
  )
}

function MascotChoices({ data, count }) {
  const { game } = data
  const off = game.settings?.mascotsOff ?? []
  const list = mascotsFor(game)
  const on = list.filter(m => !off.includes(m.id)).length
  const toggle = id => updateGame(game.code, { settings: { mascotsOff: off.includes(id) ? off.filter(x => x !== id) : [...off, id] } })
  return (
    <div className="paper">
      <Titled as="h3" how="mascotPicks">Which mascots can captains pick?</Titled>
      <p className={on < count ? 'warn-line' : 'small muted'}>{on} of {list.length} included{on < count ? `, but you have ${count} teams. Include at least ${count}.` : ` for ${count} teams.`}</p>
      <div className="mascot-picks">
        {list.map(m => (
          <button key={m.id} className={`mascot-pick${off.includes(m.id) ? '' : ' on'}`} aria-pressed={!off.includes(m.id)} onClick={() => toggle(m.id)}>
            <img src={mascotArt(m)} alt="" /><span>{m.name}</span><em>{off.includes(m.id) ? 'Left out' : '✓ Included'}</em>
          </button>
        ))}
      </div>
    </div>
  )
}

function Captains({ data, teams, save }) {
  const { players, links } = data
  const [seed, setSeed] = useState(1)
  const can = playing(players).filter(p => !isGM(p) && !p.noPhone && (ageOf(p) ?? 30) >= 10)
  const pick = (i, id) => save(teams.map((t, k) => {
    const members = t.members.filter(m => m !== id)
    if (k === i) return { ...t, captain: id || null, members: id ? [id, ...members.filter(m => m !== t.captain)] : members.filter(m => m !== t.captain) }
    return { ...t, captain: t.captain === id ? null : t.captain, members }
  }))
  const suggest = () => {
    const caps = suggestCaptains(players, links, teams.length, seed); setSeed(seed + 1)
    save(teams.map((t, i) => ({ ...t, captain: caps[i] ?? null, members: caps[i] ? [caps[i], ...t.members.filter(m => m !== t.captain && !caps.includes(m))] : t.members.filter(m => m !== t.captain) })))
  }
  return (
    <div className="paper">
      <Titled as="h3" how="captains">Team captains</Titled>
      <button className="btn" onClick={suggest}>{teams.some(t => t.captain) ? '✨ Suggest different captains' : '✨ Suggest captains'}</button>
      <div className="captain-list">
        {teams.map((t, i) => (
          <div key={t.id} className="captain-row" style={{ borderLeftColor: t.colour ?? TEAM_COLOURS[i] }}>
            <strong>{teamLabel(t, i)}</strong>
            <select aria-label={`Captain of ${teamLabel(t, i)}`} value={t.captain ?? ''} onChange={e => pick(i, e.target.value)}>
              <option value="">Pick a captain…</option>
              {can.filter(p => p.id === t.captain || !teams.some(x => x.captain === p.id)).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <CaptainText data={data} team={t} />
          </div>
        ))}
      </div>
    </div>
  )
}

const GENDER = { boy: 'Boys', girl: 'Girls', nonbinary: 'Non-binary' }
const BADGE = { fun: '✨', training: '🌱', elder: '👵' }
const AGE_BANDS = [[0, 5, 'Under 5'], [5, 10, '5 to 9'], [10, 18, '10 to 17'], [18, 30, '18 to 29'], [30, 50, '30 to 49'], [50, 65, '50 to 64'], [65, 200, '65 and up']]
const GROUPS = [['age', 'Age group'], ['gen', 'Generation'], ['gender', 'Boy / girl'], ['home', 'Household'], ['phone', 'Phone'], ['bonus', 'Role'], ['team', 'Team'], ['none', 'No groups']]

// People step: everyone as chips you can sort and group, then drag (or tap) onto a team.
// Anyone placed by hand stays put when you press Suggest again.
function TeamPeople({ data, teams, save }) {
  const { players, links } = data
  const [seed, setSeed] = useState(1)
  const [groupBy, setGroupBy] = useDraft('peopleGroup:' + data.game.code, 'age')
  const [sortBy, setSortBy] = useDraft('peopleSort:' + data.game.code, 'old')
  const [picked, setPicked] = useState(null)
  const [over, setOver] = useState(null)
  const live = playing(players).filter(p => !isGM(p))
  const byId = new Map(live.map(p => [p.id, p]))
  const gens = generations(live, links)
  const homes = households(live, links)
  const homeName = new Map()
  homes.forEach(g => { const names = g.map(id => byId.get(id)?.name ?? '').filter(Boolean); g.forEach(id => homeName.set(id, g.length > 1 ? names.slice(0, 2).join(' & ') + (names.length > 2 ? ` +${names.length - 2}` : '') : 'On their own')) })
  const teamAt = id => teams.findIndex(t => t.members.includes(id))
  const fixed = new Set(teams.flatMap(t => t.fixed ?? []))
  const age = p => ageOf(p)
  const groupOf = p => {
    const a = age(p)
    switch (groupBy) {
      case 'age': return a == null ? 'Age not known' : AGE_BANDS.find(([lo, hi]) => a >= lo && a < hi)[2]
      case 'gen': return gens.get(p.id) ? `Generation ${gens.get(p.id)}` : 'Not in the tree yet'
      case 'gender': return GENDER[p.gender] ?? 'Not filled in'
      case 'home': return homeName.get(p.id)
      case 'phone': return p.noPhone ? '📵 No phone' : '📱 Has a phone'
      case 'bonus': return tagOf(p) ? BADGE[tagOf(p)] + ' ' + BONUS_LABEL[tagOf(p)][0].toUpperCase() + BONUS_LABEL[tagOf(p)].slice(1) : 'Players'
      case 'team': return teamAt(p.id) >= 0 ? teamLabel(teams[teamAt(p.id)], teamAt(p.id)) : 'Not on a team'
      default: return 'Everyone'
    }
  }
  const order = (x, y) => sortBy === 'name' ? x.name.localeCompare(y.name)
    : sortBy === 'young' ? (age(x) ?? 999) - (age(y) ?? 999) : (age(y) ?? -1) - (age(x) ?? -1)
  const sorted = [...live].sort(order)
  const groups = []
  for (const p of sorted) { const g = groupOf(p); let row = groups.find(x => x[0] === g); if (!row) groups.push(row = [g, []]); row[1].push(p) }
  if (groupBy === 'age') groups.sort((x, y) => AGE_BANDS.findIndex(b => b[2] === y[0]) - AGE_BANDS.findIndex(b => b[2] === x[0]))
  if (groupBy === 'gen') groups.sort((x, y) => x[0].localeCompare(y[0], undefined, { numeric: true }))

  const move = (id, to) => {
    setPicked(null)
    save(teams.map((t, i) => {
      const members = t.members.filter(m => m !== id), fx = (t.fixed ?? []).filter(m => m !== id)
      if (i === to) return { ...t, members: [...members, id], fixed: [...fx, id] }
      return { ...t, members, fixed: fx, captain: t.captain === id ? null : t.captain }
    }))
  }
  const unplace = id => { setPicked(null); save(teams.map(t => ({ ...t, members: t.members.filter(m => m !== id), fixed: (t.fixed ?? []).filter(m => m !== id), captain: t.captain === id ? null : t.captain }))) }
  const suggest = () => {
    const pinned = {}
    teams.forEach((t, i) => { if (t.captain) pinned[t.captain] = i; (t.fixed ?? []).forEach(id => { if (t.members.includes(id)) pinned[id] = i }) })
    const made = makeTeams(players, links, teams.length, seed, pinned); setSeed(seed + 1)
    save(teams.map((t, i) => ({ ...t, members: made[i].members, captain: t.captain ?? made[i].captain })))
  }
  const unlockAll = () => save(teams.map(t => ({ ...t, fixed: [] })))
  const drop = to => e => { e.preventDefault(); setOver(null); const id = e.dataTransfer.getData('text/plain'); if (!id) return; if (to == null) unplace(id); else move(id, to) }
  const zone = to => ({
    onDragOver: e => { e.preventDefault(); setOver(to ?? 'loose') },
    onDragLeave: () => setOver(null),
    onDrop: drop(to),
    onClick: () => { if (!picked) return; if (to == null) unplace(picked); else move(picked, to) },
  })
  const Chip = ({ p, showTeam, inZone }) => {
    const at = teamAt(p.id)
    const t = teams[at]
    return (
      <button type="button" draggable className={`pchip${picked === p.id ? ' picked' : ''}${fixed.has(p.id) ? ' fixed' : ''}`}
        onDragStart={e => { e.dataTransfer.setData('text/plain', p.id); e.dataTransfer.effectAllowed = 'move' }}
        onClick={e => { e.stopPropagation(); if (picked && picked !== p.id && inZone !== undefined) { if (inZone == null) unplace(picked); else move(picked, inZone); return } setPicked(picked === p.id ? null : p.id) }}
        title={fixed.has(p.id) ? 'Placed by hand: stays put when you suggest again' : 'Drag onto a team, or tap then tap a team'}>
        {showTeam && <span className="pchip-dot" style={{ background: at >= 0 ? t.colour ?? TEAM_COLOURS[at] : 'transparent', borderColor: at >= 0 ? 'transparent' : '#c9b9a0' }} />}
        {t?.captain === p.id && '⭐ '}{p.name}
        {age(p) != null && <small>{age(p)}</small>}
        {tagOf(p) && <span className="pchip-bonus" title={BONUS_LABEL[tagOf(p)]}>{BADGE[tagOf(p)]}</span>}
        {age(p) == null && <span className="pchip-noage" title="No age entered">age?</span>}
        {p.noPhone && <span title="No phone">📵</span>}
        {fixed.has(p.id) && <span className="pchip-pin" title="Placed by hand">📌</span>}
      </button>
    )
  }
  const loose = sorted.filter(p => teamAt(p.id) < 0)
  return (
    <>
      <div className="paper">
        <Titled as="h3" how="teamPeople">Who's on each team</Titled>
        <div className="row">
          <button className="btn" onClick={suggest} disabled={live.length < 2}>{teams.some(t => t.members.some(m => m !== t.captain)) ? '✨ Suggest again' : '✨ Suggest teams'}</button>
          {fixed.size > 0 && <button className="btn ghost small" onClick={unlockAll}>Let Suggest move the {fixed.size} 📌 too</button>}
          {picked && <span className="pick-hint">Moving <strong>{byId.get(picked)?.name}</strong>: tap a team <button className="btn ghost small" onClick={() => setPicked(null)}>Cancel</button></span>}
        </div>
      </div>
      <div className="people-board">
        <div className="paper people-pool">
          <div className="pool-tools">
            <label>Group by <select value={groupBy} onChange={e => setGroupBy(e.target.value)}>{GROUPS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
            <label>Sort by <select value={sortBy} onChange={e => setSortBy(e.target.value)}><option value="old">Oldest first</option><option value="young">Youngest first</option><option value="name">Name</option></select></label>
          </div>
          {groups.map(([g, ps]) => (
            <div key={g} className="pool-group">
              <div className="pool-head">{g} <span>{ps.length}</span></div>
              <div className="chips">{ps.map(p => <Chip key={p.id} p={p} showTeam />)}</div>
            </div>
          ))}
          <div {...zone(null)} className={`loose-zone${over === 'loose' ? ' over' : ''}${picked ? ' can' : ''}`}>
            <strong>Not on a team yet ({loose.length})</strong>
            <div className="chips">{loose.map(p => <Chip key={p.id} p={p} inZone={null} />)}</div>
            {!loose.length && <span className="small muted">Drop someone here to take them off their team.</span>}
          </div>
        </div>
        <div className="team-zones">
          {teams.map((t, i) => {
            const ms = t.members.map(id => byId.get(id)).filter(Boolean).sort(order)
            const reg = ms.filter(p => !bonusKind(p)), bon = ms.filter(p => bonusKind(p))
            return (
              <div key={t.id} {...zone(i)} className={`paper team-zone${over === i ? ' over' : ''}${picked ? ' can' : ''}`} style={{ borderTopColor: t.colour ?? TEAM_COLOURS[i] }}>
                <div className="team-zone-head"><strong>{teamLabel(t, i)}</strong><span className="small muted">{reg.length} {reg.length === 1 ? "player" : "players"}{bon.length > 0 && ` + ${bon.length} ✨`} · 📱 {ms.filter(p => !p.noPhone).length}</span></div>
                <div className="chips">{[...reg, ...bon].map(p => <Chip key={p.id} p={p} inZone={i} />)}</div>
                {!ms.length && <span className="small muted">Drop people here</span>}
              </div>
            )
          })}
        </div>
      </div>
    </>
  )
}

function StartNight({ data }) {
  const { game, live } = data
  const nav = useNavigate()
  const [confirmStart, setConfirmStart] = useState(false)
  const { questions: deckSize, noCaptain: missing, empty, loose, ready } = readiness(data)
  async function start() {
    if (live && !confirmStart) { setConfirmStart(true); return }
    await startOver(data)
    nav(`/gm/${game.code}`)
  }
  return (
    <div className="paper">
      <h2>Start game night</h2>
      <p>On the night, open the village map on the computer and press <strong>Start a new game</strong> at the train station. It walks the host through everything, and the teams you made here are kept.</p>
      <div className="row"><button type="button" className="btn gold" onClick={() => nav(`/village/${game.code}`)}>Go to the village map</button></div>
      <details style={{ marginTop: 14 }}><summary>Start the old way, with roll call and captains</summary>
      <p>{deckSize} questions are ready from what the family sent in and their profiles.</p>
      {missing > 0 && <p className="warn-line">{missing} {missing === 1 ? 'team has' : 'teams have'} no captain yet.</p>}
      {empty > 0 && <p className="warn-line">{empty} {empty === 1 ? 'team has' : 'teams have'} nobody on it yet.</p>}
      {loose.length > 0 && <p className="warn-line">Coming, but not on a team yet: {loose.map(p => p.name).join(', ')}.</p>}
      <div className="row">
        <button className="btn" onClick={start} disabled={!ready}>{live ? (confirmStart ? 'Yes, restart from the beginning' : 'Restart game night') : 'Start game night'}</button>
        {live && <a className="btn" href={`#/gm/${game.code}`}>Back to the game master panel</a>}
      </div>
      <p className="small muted">The TV is at <strong>#/tv/{game.code}</strong> and phones join by scanning the code on the TV.</p>
      </details>
    </div>
  )
}
