// Plays a round preview by itself at the pace of the real night: the teams think,
// tap and lock in, and the game master's phone presses its own buttons. It reads how long
// the screen has been up from the game clock, so pausing or speeding that up just works.
import { answer, vote, setLive, placeBet, board, previewLive } from './store.js'
import { ARRIVE_MS } from './sweetShop.js'
import { trainArrives, insideAt, readyAt } from './arrival.js'
import { goTo } from './night.js'
import { now } from './clock.js'
import { storyTimes } from './crier.js'
import { helloMs } from './reading.js'
import { SCROLLS, VERDICT_MS, isIn, nextLabel } from './finale.js'
import { awardsOf, awardsMs } from './awards.js'
import { answerFor, voteFor, ourTeamOf, theOthers } from './preview.js'

// Shortest time each screen stays up. It also waits for whoever is talking to finish.
const SHOW = { lobby: 9000, boarding: 24000, intro: 53000, stop: 7000, reveal: 7000, train: 9000, mailbox: 9000, verdict: VERDICT_MS + 4000, key: 13000, gates: 19000, northpole: 14000 }
// Some browsers never notice a voice has finished, so an answer doesn't wait long for one.
const longestWait = step => (step.type === 'reveal' ? 8000 : 40000)
// Two teams board seven seconds apart. A big family's teams come quicker.
export const boardGap = teams => Math.min(7000, 42000 / teams)
export const showFor = (step, q, teams) => step.type === 'rollcall' ? 2500 + teams * 8000 + 1500
  : step.type === 'boarding' ? Math.max(SHOW.boarding, 10000 + teams * boardGap(teams))
  : step.type === 'stop' && step.stop === 'jar' ? ARRIVE_MS + 1500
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
  // Everyone listens to the character's hello first.
  const h = helloMs(q), k = Math.min(1, (q.seconds * 1000 - h - 1500) / p.reveal)
  return { them: p.them.map(x => h + x * k), us: p.us.map(x => h + x * k), reveal: h + p.reveal * k }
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
const liveNow = previewLive

// What the button on a team's phone says at the mailbox.
export const DROP = 'Drop our scroll in the mailbox'

// One look at the round, a few times a second. `once(name, fn)` does something a single
// time per screen. Returns 'ready' when the train is in and the round can begin, and 'done'
// when the last screen has had its time.
export function runTick({ data, steps, step, q, i, end, quiet, once, gm, phone }) {
  const code = data.game.code, me = data.game.preview.me
  const us = ourTeamOf(data), them = theOthers(data)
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
    const rolls = trainArrives(data.game) && (data.live.arriving || step.type === 'stop')
    if (step.type === 'boarding') boardTeams(data, t, once)
    if (step.type === 'stop' && step.stop === 'snowball') {
      const open = rolls ? insideAt('snowball') : 5000
      if (t > open + 2000) them.forEach((x, k) => once('bet ' + x.id, () => placeBet(code, x.id, 1 + ((k + 1) % 3))))
      if (t > open + 4000) once('bet us', () => tap(phone, x => x === '3') || placeBet(code, us.id, 3))
    }
    // Everyone waits on the platform, or just inside, until somebody says they're ready.
    if (rolls && (data.live.arriving || step.stop === data.game.preview.stop)) {
      const at = readyAt(step.stop ?? 'express')
      return t > at && (quiet || t > at + 6000) ? 'ready' : undefined
    }
    // Every team drops its scroll. The phone on show looks through its own first.
    if (step.grand && step.type === 'mailbox') {
      them.forEach((x, k) => { if (t > 5000 + k * 1500) once('drop ' + x.id, () => vote(code, SCROLLS, x.members[0], 'in')) })
      // The phone on show taps every ornament on its scroll, then drops it.
      const doc = phone?.contentDocument, more = doc?.querySelector('.mem-seal:not(.on)')
      if (t > 6500) once('look', () => doc?.querySelector('[aria-label="Next page"]')?.click())
      const n = Math.floor((t - 8000) / 1400)
      if (n >= 0 && more) once('add ' + n, () => tap(phone, (x, b) => b.matches('.mem-seal:not(.on)')))
      if (t > 10000 && !more && !isIn(data.live, us)) once('drop us', () => tap(phone, x => x === DROP) || vote(code, SCROLLS, me, 'in'))
      if (t > 60000) once('drop us anyway', () => vote(code, SCROLLS, me, 'in'))
      if (t < 17000 || !isIn(data.live, us)) return
    }
    const singNext = q?.kind === 'sing' && steps[i + 1]?.type === 'q'
    const need = rolls ? readyAt(step.stop) + 1500 : step.type === 'awards' ? awardsMs(awardsOf(data)) + 6000 : showFor(step, q, data.teams.length)
    if (t < need || (!singNext && !quiet && t < need + longestWait(step))) return
    if (i >= end) return 'done'
    return void next(nextLabel(step))
  }

  if (q.kind === 'sing') return singing({ data, q, t, once, press, next, phone })

  const p = pace(q), n = data.deck.indexOf(q)
  const ans = data.live.answers[q.id] ?? {}
  if (q.kind === 'poll') {
    data.players.filter(x => x.id !== me).forEach((x, k, all) => {
      if (t > p.them[0] + (k * (p.them[1] - p.them[0])) / all.length) once('vote ' + x.id, () => vote(code, q.id, x.id, voteFor(q, k)))
    })
    if (t > p.us[0] && !data.live.votes[q.id]?.[me]) once('my vote', () => tap(phone, x => x === q.options[0].label) || vote(code, q.id, me, q.options[0].id))
  } else {
    const clue = q.kind === 'clues' ? { clue: Math.min(q.clues.length - 1, Math.floor(p.them[1] / (q.seconds * 1000 / q.clues.length))) } : {}
    // The other teams lock in one after another, all before the answer comes up.
    const gap = Math.min(900, Math.max(0, p.reveal - p.them[1] - 500) / them.length)
    them.forEach((x, k) => {
      const a = ans[x.id], late = k * gap
      if (t > p.them[0] + late && !a) once('pick ' + x.id, () => answer(code, q.id, x.id, answerFor(q, (n + k) % 3 !== 2), clue))
      if (t > p.them[1] + late && a && !a.locked) once('lock ' + x.id, () => answer(code, q.id, x.id, a.value, { locked: true, ...clue }))
    })
    ourTeam({ code, q, t, p, a: ans[us.id], me, team: us, us: answerFor(q, n % 3 !== 1), once, phone })
  }
  if (t > p.reveal) next('Reveal the answer')
}

// The phone on show answers for the team, unless the question is about its owner: then a
// teammate does.
function ourTeam({ code, q, t, p, a, me, team, us, once, phone }) {
  const by = team.members.find(m => m !== me) ?? me
  const direct = extra => answer(code, q.id, team.id, us, { by, ...(q.kind === 'clues' ? { clue: 1 } : {}), ...extra })
  if (t > p.us[0] && !a) {
    if (q.about?.includes(me)) once('us', () => direct())
    else if (q.kind === 'order') us.forEach((id, k) => {
      const label = q.options.find(o => o.id === id).label
      if (t > p.us[0] + k * 1100) once('tap ' + id, () => tap(phone, x => x === label))
    })
    else if (q.kind === 'number') once('us', () => type(phone, us) || direct())
    else once('us', () => { const o = q.options.findIndex(x => x.id === us); return tap(phone, x => x === `${String.fromCharCode(65 + o)} ${q.options[o].label}`) || direct() })
  }
  if (t > p.us[1] && !a?.locked) {
    if (!a) return void once('us late', () => direct({ locked: true }))
    once('us lock', () => tap(phone, x => x === 'Lock in for the team') || answer(code, q.id, team.id, a.value, { locked: true, by, clue: a.clue }))
  }
}

function boardTeams(data, t, once) {
  const photos = data.game.preview?.photos ?? {}
  data.teams.forEach((team, k) => {
    const b = data.live.boarded?.[team.id], from = 6000 + k * boardGap(data.teams.length)
    if (t > from && !b?.name) once('name ' + team.id, () => board(data.game.code, team.id, { name: team.name }))
    if (t > from + 3500 && b?.at == null) once('photo ' + team.id, () => board(data.game.code, team.id, photos[team.id] ? { photo: photos[team.id], photoAt: now() } : { aboard: true }))
  })
}

// Carol-oke: the game master presses Play, and the TV runs the song by itself.
function singing({ data, q, t, once, press, next, phone }) {
  const code = data.game.code, live = data.live, me = data.game.preview.me
  if (live.singAt == null) {
    if (live.studioQ === q.id) { if (t > 7000 && live.playAt == null) press('▶ Play', () => { if (!liveNow(code)?.playAt) setLive(code, { playAt: now() }) }) }
    else if (t > 16000) press('⏸ Music paused: Sing!', () => { if (liveNow(code)?.singAt == null) setLive(code, { singAt: now() }) })
    return
  }
  const ts = now() - live.singAt
  const crew = data.teams.find(x => x.id === q.team)?.members ?? []
  data.players.filter(x => x.id !== me && !crew.includes(x.id)).forEach((x, k, all) => {
    if (ts > 4000 + k * Math.min(1500, 10500 / all.length)) once('stars ' + x.id, () => vote(code, q.id, x.id, voteFor(q, k)))
  })
  if (ts > 7000 && !crew.includes(me)) once('my stars', () => tap(phone, (x, b) => b.getAttribute('aria-label') === '5 stars'))
  // The TV reveals the stars by itself after a Studio song. This is for the rest.
  if (ts > (live.studioQ === q.id ? 40000 : 16000)) next('Reveal the answer')
}
