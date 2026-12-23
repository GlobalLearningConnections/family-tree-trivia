// Starting game night so that anybody can do it. It all happens before the first screen of
// the night, and live.opening.stage says how far it's got:
//   scan    the computer shows a code for the host's phone
//   mirror  the host's phone has the remote; the computer goes up on the TV
//   gather  Conductor Orion calls everyone in while the host sets up on their phone
//   join    the TV shows the players' code; crews take a photo and pick a mascot
//   done    the game is on
// The old way (lobby, roll call, captains) is still there for a game started without it.
import { buildDeck } from './deck.js'
import { startNight, setLive, moveLive, saveDeck, setTeams, board, now } from './store.js'
import { goTo } from './night.js'
import { uid, fingerprint, screenOf } from './ops.js'
import { playing } from './family.js'
import { isGM, makeTeams, resizeTeams, pickCaptain, bonusKind, unboarded } from './teams.js'
import { getNote, setNote } from './demoStore.js'
import { sayMs } from './pace.js'
import { ORION } from './hosts.js'

export const INTRO = 3 // the first screen after the opening: how to play
export const openingOf = data => data?.live?.opening ?? null
export const isOpening = data => !!openingOf(data) && openingOf(data).stage !== 'done'

// ---- The host's code ----
// The code works once. Only its fingerprint is saved with the game, because everybody's phone
// can read that. The computer keeps the real one to draw the QR code.
const T = code => 'ftt:ticket:' + code
export const ticketOf = code => getNote(T(code))
export const ticketLink = (code, ticket) => `${location.origin}${location.pathname}#/start/${code}/${ticket}`
const system = () => (typeof navigator !== 'undefined' && /win/i.test(navigator.platform ?? '') ? 'win' : 'mac')

// Starts tonight's game from the very beginning.
// `desk`: the computer keeps the remote, so there's no code to scan.
export async function beginOpening(data, { desk = false } = {}) {
  if (desk) return startNight(data.game.code, buildDeck(data, Date.now() % 100000), { opening: { stage: 'mirror', at: now(), night: uid(8), os: system(), desk: true } })
  const { code } = data.game, ticket = uid(24)
  setNote(T(code), ticket)
  await startNight(code, buildDeck(data, Date.now() % 100000), { opening: { stage: 'scan', at: now(), night: uid(8), pass: await fingerprint(ticket), os: system() } })
}
// The wrong phone scanned it, or it got lost: a new code, and nothing else changes.
export async function newTicket(data) {
  const { code } = data.game, ticket = uid(24)
  setNote(T(code), ticket)
  await setLive(code, { opening: { ...openingOf(data), stage: 'scan', at: now(), pass: await fingerprint(ticket) } })
}
export function setStage(data, stage) {
  const { pass: _, ...o } = openingOf(data) ?? {}
  return moveLive(data.game.code, screenOf(data.live), { opening: { ...o, stage, at: now() } })
}
// A code that makes a phone a second remote, at any time. It works once, for three minutes.
export async function alsoTicket(code) {
  const ticket = uid(24)
  return await setLive(code, { also: { pass: await fingerprint(ticket), at: now() } }) === false ? null : ticket
}

// ---- Teams ----
export const playersOf = data => playing(data.players ?? []).filter(p => !isGM(p))
export const suggestedCount = data => data.teams?.length || data.game.settings?.teamCount || Math.max(2, Math.min(12, Math.round(playersOf(data).filter(p => !bonusKind(p)).length / 4)))

// The teams for `n` teams. Ones that were already made are kept, and only people without a
// team are placed. A different number, an empty team or `shuffle` deals everyone out again,
// except captains and anyone the host placed by hand.
export function settleTeams(data, n, { shuffle = false, seed = 1 } = {}) {
  const people = playersOf(data), here = new Set(people.map(p => p.id))
  n = Math.max(1, Math.min(n, people.length))
  const old = (data.teams ?? []).map(t => ({ ...t, members: t.members.filter(id => here.has(id)) }))
  const base = resizeTeams(old, n)
  const keep = !shuffle && old.length === n && base.every(t => t.members.length)
  const pinned = {}
  base.forEach((t, i) => t.members.forEach(id => { if (keep || id === t.captain || (t.fixed ?? []).includes(id)) pinned[id] = i }))
  const made = makeTeams(people, data.links ?? [], n, seed, pinned)
  return base.map((t, i) => {
    const members = made[i]?.members ?? []
    const team = { ...t, members, fixed: (t.fixed ?? []).filter(id => members.includes(id)) }
    return { ...team, captain: members.includes(t.captain) ? t.captain : pickCaptain(team, people) }
  })
}
export const saveTeams = (code, teams) => setTeams(code, unboarded(teams))
export const moveTo = (teams, id, to) => teams.map(t => {
  const members = t.members.filter(m => m !== id), fixed = (t.fixed ?? []).filter(m => m !== id)
  if (t.id === to) return { ...t, members: [...members, id], fixed: [...fixed, id] }
  return { ...t, members, fixed, captain: t.captain === id ? null : t.captain }
})

// ---- Who's here ----
// One row per crew, for the host's phone and the TV.
export function crews(data) {
  const { teams = [], live, players } = data
  // A team everybody was moved out of doesn't hold up the train.
  return teams.filter(t => t.members.length).map(t => {
    const b = live?.boarded?.[t.id] ?? {}
    const people = t.members.map(id => players.find(p => p.id === id)).filter(Boolean).map(p => ({ id: p.id, name: p.name, noPhone: !!p.noPhone, joined: live?.joined?.[p.id] != null }))
    const state = b.at != null ? 'aboard' : b.photo ? 'mascot' : people.some(p => p.joined) ? 'photo' : 'waiting'
    return { team: t, people, state, at: b.at ?? null, photo: b.photo ?? null }
  })
}
export const aboard = data => crews(data).filter(c => c.at != null).sort((a, b) => a.at - b.at).map(c => c.team)
export const allAboard = data => crews(data).length > 0 && crews(data).every(c => c.at != null)
export const notJoined = data => crews(data).flatMap(c => c.people).filter(p => !p.joined && !p.noPhone)
export const placeOf = (data, teamId) => aboard(data).findIndex(t => t.id === teamId) + 1

// The host's last golden button. Questions are made now, from the teams as they really are.
export async function beginGame(data) {
  const { code } = data.game
  for (const c of crews(data)) if (c.at == null) await board(code, c.team.id, { aboard: true })
  const teams = data.teams.filter(t => t.members.length)
  if (teams.length < data.teams.length) await saveTeams(code, teams)
  const deck = buildDeck({ ...data, teams }, Date.now() % 100000)
  await saveDeck(code, deck)
  return goTo({ ...data, teams, deck }, INTRO, { opening: { ...openingOf(data), stage: 'done', at: now() } })
}
export const nudge = (code, team) => setLive(code, { nudge: { team, at: now() } })

// ---- What Conductor Orion says (lib/hosts.js) ----
// While the host sets up. Every line is his.
// A joke is [question, answer], with GUESS between them while his watch goes round.
const joke = key => [key, `${key}A`]
export const PATTER = [
  'gather', 'seats', joke('snowmen'), joke('rude'), joke('train'), 'quiet', 'snack', joke('vampire'), joke('elves'), joke('old'),
  'phones', joke('reindeer'), joke('ginger'), joke('tree'), joke('icicle'), joke('elfmusic'), joke('turkey'), joke('whoosh'),
]
export const GUESS = 5000
const GAP = 4500, LATER = 14000
// Which line it is after `t` ms, or null between lines. The question stays up, with `guess`,
// until its answer. The second time around he takes his time.
export function patterAt(t) {
  let at = 8000 // the big drums first
  for (let n = 0; ; n++) {
    const [say, answer] = [PATTER[n % PATTER.length]].flat()
    if (t < at) return null
    const line = (key, more) => ({ who: 'express', text: ORION[key], n: `${n}${key}`, ...more })
    let end = at + sayMs(ORION[say])
    if (t < end) return line(say)
    if (answer) {
      if (t < end + GUESS) return line(say, { guess: true })
      end += GUESS + sayMs(ORION[answer])
      if (t < end) return line(answer)
    }
    at = end + (n < PATTER.length ? GAP : LATER)
  }
}
// While the code is up he asks again every so often, until everybody's aboard.
export const REMIND_MS = 32000
