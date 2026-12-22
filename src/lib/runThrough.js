// Plays a round preview by itself at the pace of the real night: the pretend teams think,
// tap and lock in, and the game master's phone presses its own buttons. It reads how long
// the screen has been up from the game clock, so pausing or speeding that up just works.
import { answer, vote, setLive, placeBet, board } from './store.js'
import { goTo } from './night.js'
import { now } from './clock.js'
import { storyTimes } from './crier.js'
import { answerFor, voteFor } from './preview.js'

const ME = 'p7' // Max, whose phone is on show, plays for t1

// Shortest time each screen stays up. It also waits for whoever is talking to finish.
const SHOW = { lobby: 9000, boarding: 24000, intro: 12000, stop: 7000, reveal: 7000, train: 9000, mailbox: 9000, key: 7000, northpole: 9000, awards: 14000 }
// Some browsers never notice a voice has finished, so an answer doesn't wait long for one.
const longestWait = step => (step.type === 'reveal' ? 8000 : 40000)
export const showFor = (step, q, teams) => step.type === 'rollcall' ? 2500 + teams * 8000 + 1500
  : step.type === 'reveal' && q?.kind === 'sing' ? 14500 : step.type === 'reveal' && q?.stop === 'lightup' ? 5000 : SHOW[step.type] ?? 8000

// Nobody answers until Barnaby has read all three stories.
const afterStories = end => ({ them: [end + 2500, end + 4500], us: [end + 4000, end + 7000], reveal: end + 9500 })

// When each team picks and locks in, and when the answer is revealed, in ms.
export function pace(q) {
  const p = q.stop === 'lightup' ? { them: [6500, 7500], us: [7500, 9200], reveal: 11000 }
    : q.seconds <= 10 ? { them: [3000, 4000], us: [4500, 6200], reveal: 8000 }
    : q.stop === 'tales' ? afterStories(storyTimes(q).end)
    : q.kind === 'clues' ? { them: [31500, 33000], us: [13000, 16000], reveal: 36000 }
    : q.kind === 'order' ? { them: [12000, 14000], us: [9000, 15500], reveal: 19000 }
    : q.kind === 'number' ? { them: [12000, 15000], us: [14000, 18000], reveal: 22000 }
    : q.kind === 'poll' ? { them: [6000, 14000], us: [9000, 9000], reveal: 18000 }
    : { them: [9000, 11000], us: [12000, 15000], reveal: 18000 }
  // Shorter question times in Settings squeeze everything to fit.
  const k = Math.min(1, (q.seconds * 1000 - 1500) / p.reveal)
  return { them: p.them.map(x => x * k), us: p.us.map(x => x * k), reveal: p.reveal * k }
}

// Presses a real button in one of the frames, with a fingertip so it's easy to follow.
export function tap(frame, match) {
  const win = frame?.contentWindow, doc = frame?.contentDocument
  const b = doc && [...doc.querySelectorAll('button')].find(x => !x.disabled && match(x.textContent.trim(), x))
  if (!b) return false
  let r = b.getBoundingClientRect()
  if (r.top < 0 || r.bottom > win.innerHeight) { win.scrollBy(0, r.top - win.innerHeight / 2); r = b.getBoundingClientRect() }
  finger(doc, r)
  setTimeout(() => b.click(), 280)
  return true
}
function finger(doc, r) {
  const d = doc.createElement('div')
  d.className = 'pv-finger'
  d.style.left = `${r.left + r.width / 2}px`; d.style.top = `${r.top + r.height / 2}px`
  doc.body.append(d)
  setTimeout(() => d.remove(), 900)
}
function type(frame, value) {
  const el = frame?.contentDocument?.querySelector('input[aria-label="Your number"]')
  if (!el || el.disabled) return false
  finger(frame.contentDocument, el.getBoundingClientRect())
  Object.getOwnPropertyDescriptor(frame.contentWindow.HTMLInputElement.prototype, 'value').set.call(el, String(value))
  el.dispatchEvent(new frame.contentWindow.Event('input', { bubbles: true }))
  return true
}

// The very latest state, for checks made a moment after a tap.
const liveNow = code => { try { return JSON.parse(localStorage.getItem('ftt:games'))[code].live } catch { return null } }

// One look at the round, a few times a second. `once(name, fn)` does something a single
// time per screen. Returns 'done' when the last screen has had its time.
export function runTick({ data, steps, step, q, i, end, quiet, once, gm, phone }) {
  const code = data.game.code
  const t = now() - data.live.at
  const press = (label, fallback) => once('press ' + label, () => {
    if (!tap(gm, x => x === label)) return fallback()
    // If the tap didn't land, do it directly.
    setTimeout(fallback, 1500)
  })
  const next = label => press(label, () => { if (stillHere()) goTo(data, i + 1) })
  const at = data.live.at
  const stillHere = () => { const l = liveNow(code); return l?.step === i && l?.at === at }

  if (step.type !== 'q') {
    if (step.type === 'boarding') boardTeams(data, t, once)
    if (step.type === 'stop' && step.stop === 'snowball') {
      if (t > 7000) once('bet them', () => placeBet(code, 't2', 2))
      if (t > 9000) once('bet us', () => tap(phone, x => x === '3') || placeBet(code, 't1', 3))
    }
    const singNext = q?.kind === 'sing' && steps[i + 1]?.type === 'q'
    const need = showFor(step, q, data.teams.length) + (step.stop === 'snowball' && step.type === 'stop' ? 5000 : 0)
    if (t < need || (!singNext && !quiet && t < need + longestWait(step))) return
    if (i >= end) return 'done'
    return void next('Next')
  }

  if (q.kind === 'sing') return singing({ data, q, t, once, press, next, phone })

  const p = pace(q), n = data.deck.indexOf(q)
  const ans = data.live.answers[q.id] ?? {}
  if (q.kind === 'poll') {
    data.players.filter(x => x.id !== ME).forEach((x, k) => {
      if (t > p.them[0] + (k * (p.them[1] - p.them[0])) / 7) once('vote ' + x.id, () => vote(code, q.id, x.id, voteFor(q, k)))
    })
    if (t > p.us[0] && !data.live.votes[q.id]?.[ME]) once('my vote', () => tap(phone, x => x === q.options[0].label) || vote(code, q.id, ME, q.options[0].id))
  } else {
    const us = answerFor(q, n % 3 !== 1), them = answerFor(q, n % 3 !== 2)
    const clue = q.kind === 'clues' ? { clue: Math.min(q.clues.length - 1, Math.floor(p.them[1] / (q.seconds * 1000 / q.clues.length))) } : {}
    if (t > p.them[0] && !ans.t2) once('them', () => answer(code, q.id, 't2', them, clue))
    if (t > p.them[1] && ans.t2 && !ans.t2.locked) once('them lock', () => answer(code, q.id, 't2', ans.t2.value, { locked: true, ...clue }))
    ourTeam({ code, q, t, p, a: ans.t1, us, once, phone })
  }
  if (t > p.reveal) next('Reveal the answer')
}

// Max's phone answers for the team, unless the question is about Max: then a teammate does.
function ourTeam({ code, q, t, p, a, us, once, phone }) {
  const direct = extra => answer(code, q.id, 't1', us, { by: 'p4', ...(q.kind === 'clues' ? { clue: 1 } : {}), ...extra })
  if (t > p.us[0] && !a) {
    if (q.about?.includes(ME)) once('us', () => direct())
    else if (q.kind === 'order') us.forEach((id, k) => {
      const label = q.options.find(o => o.id === id).label
      if (t > p.us[0] + k * 1100) once('tap ' + id, () => tap(phone, x => x === label))
    })
    else if (q.kind === 'number') once('us', () => type(phone, us) || direct())
    else once('us', () => { const o = q.options.findIndex(x => x.id === us); return tap(phone, x => x === `${String.fromCharCode(65 + o)} ${q.options[o].label}`) || direct() })
  }
  if (t > p.us[1] && !a?.locked) {
    if (!a) return void once('us late', () => direct({ locked: true }))
    once('us lock', () => tap(phone, x => x === 'Lock in for the team') || answer(code, q.id, 't1', a.value, { locked: true, by: 'p4', clue: a.clue }))
  }
}

function boardTeams(data, t, once) {
  const photos = data.game.preview?.photos ?? {}
  data.teams.forEach((team, k) => {
    const b = data.live.boarded?.[team.id], from = 6000 + k * 7000
    if (t > from && !b?.name) once('name ' + team.id, () => board(data.game.code, team.id, { name: team.name }))
    if (t > from + 3500 && b?.at == null) once('photo ' + team.id, () => board(data.game.code, team.id, photos[team.id] ? { photo: photos[team.id], photoAt: now() } : { aboard: true }))
  })
}

// Carol-oke: the game master presses Play, and the TV runs the song by itself.
function singing({ data, q, t, once, press, next, phone }) {
  const code = data.game.code, live = data.live
  if (live.singAt == null) {
    if (live.studioQ === q.id) { if (t > 7000 && live.playAt == null) press('▶ Play', () => { if (!liveNow(code)?.playAt) setLive(code, { playAt: now() }) }) }
    else if (t > 16000) press('⏸ Music paused: Sing!', () => { if (liveNow(code)?.singAt == null) setLive(code, { singAt: now() }) })
    return
  }
  const ts = now() - live.singAt
  const crew = data.teams.find(x => x.id === q.team)?.members ?? []
  data.players.filter(x => x.id !== ME && !crew.includes(x.id)).forEach((x, k) => {
    if (ts > 4000 + k * 1500) once('stars ' + x.id, () => vote(code, q.id, x.id, voteFor(q, k)))
  })
  if (ts > 7000 && !crew.includes(ME)) once('my stars', () => tap(phone, (x, b) => b.getAttribute('aria-label') === '5 stars'))
  // The TV reveals the stars by itself after a Studio song. This is for the rest.
  if (ts > (live.studioQ === q.id ? 40000 : 16000)) next('Reveal the answer')
}
