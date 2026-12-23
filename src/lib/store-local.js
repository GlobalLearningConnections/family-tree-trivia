// Browser-only store: everything lives in this browser, with tabs kept in sync.
// Used for tests and when no online database is set up.
import { defaultStops } from './challenges.js'
import { ops, liveOps, uid, newPlayer, newSub, freshLive, nameTaken, fingerprint, sameScreen, ALSO_MS } from './ops.js'
import { hostKey } from './keys.js'
import { now } from './clock.js'
import { isDemo, readDemo, writeDemo, addDemo } from './demoStore.js'

const KEY = 'ftt:games'
const chan = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('ftt') : null
const listeners = new Set()

function readAll() {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}') } catch { return {} }
}
function writeAll(all) {
  localStorage.setItem(KEY, JSON.stringify(all))
  changed()
}
function changed() {
  chan?.postMessage('changed')
  listeners.forEach(f => f())
}
const read = code => (isDemo(code) ? readDemo(code) : readAll()[code]) ?? null
function mutate(code, fn) {
  if (isDemo(code)) {
    const g = readDemo(code)
    if (!g) throw new Error('No game with that code')
    fn(g)
    writeDemo(code, g)
    return changed()
  }
  const all = readAll()
  const g = all[code]
  if (!g) throw new Error('No game with that code')
  fn(g)
  writeAll(all)
}
export function openLine(code, id, hear, ready) {
  if (typeof BroadcastChannel === 'undefined') return { send() {}, close() {} }
  const ch = new BroadcastChannel(`ftt:${code}:${id}`)
  ch.onmessage = e => hear(e.data)
  let on = true
  queueMicrotask(() => on && ready())
  return { send: m => { if (on) ch.postMessage(m) }, close: () => { on = false; ch.onmessage = null; ch.close() } }
}
const mutateLive = (code, fn) => mutate(code, g => { if (g.live) fn(g.live) })

if (chan) chan.onmessage = () => listeners.forEach(f => f())
if (typeof window !== 'undefined') window.addEventListener('storage', e => e.key === KEY && listeners.forEach(f => f()))

export function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export async function createGame({ family, date }) {
  const all = readAll()
  let code
  do code = uid(5).toUpperCase(); while (all[code])
  const hostKey = uid(16)
  all[code] = {
    game: { code, family, date, createdAt: now(), settings: { stops: defaultStops(), seconds: 30, numberSeconds: 60, bet: true, factsPerPerson: 3, deadline: '' } },
    players: [], links: [], subs: [],
  }
  writeAll(all)
  return { code, hostKey }
}

export const loadGame = async code => read(code)
export const has = code => !!read(code)
// How the live game stands this very moment.
export const liveNow = code => read(code)?.live ?? null
// A whole game at once (round previews).
export function putGame(doc) { addDemo(doc.game.code, doc); changed() }

export const updateGame = async (code, patch) => mutate(code, ops.updateGame(patch))
export async function savePlayer(code, p) {
  const full = p.id ? p : newPlayer(p)
  mutate(code, ops.savePlayer(full))
  return full
}
export const saveProfile = async (code, id, patch) => mutate(code, ops.profile(id, patch))
export const removePlayer = async (code, id) => mutate(code, ops.removePlayer(id))
export const addLink = async (code, l) => mutate(code, ops.addLink({ id: uid(8), ...l }))
export const removeLink = async (code, id) => mutate(code, ops.removeLink(id))
export const saveSub = async (code, sub) => mutate(code, ops.saveSub(sub.id ? sub : newSub(sub, now()), now()))
export const removeSub = async (code, id) => mutate(code, ops.removeSub(id))
export const setTeams = async (code, teams) => mutate(code, ops.setTeams(teams))
export const startNight = async (code, deck, extra = {}) => mutate(code, g => { g.deck = deck; g.live = { ...freshLive(now()), ...extra } })
export const saveDeck = async (code, deck) => mutate(code, ops.setDeck(deck))
export const swapQuestion = async (code, id, fresh) => mutate(code, ops.swapQuestion(id, fresh))
export const planRound = async (code, stop, from, to) => mutate(code, ops.planRound(stop, from, to))
export const isRunning = async code => !!read(code)?.live

// Invite links: everything a player's link may see.
export async function loadByToken(token) {
  for (const g of Object.values(readAll())) {
    const me = g.players.find(p => p.token === token)
    if (me) return { ...g, me }
  }
  return null
}
const codeOf = token => Object.values(readAll()).find(g => g.players.some(p => p.token === token))?.game.code
export const meProfile = async (token, playerId, patch) => mutate(codeOf(token), ops.profile(playerId, patch))
export const meSub = async (token, sub) => mutate(codeOf(token), ops.saveSub(sub.id ? sub : newSub(sub, now()), now()))
export const meRemoveSub = async (token, id) => mutate(codeOf(token), ops.removeSub(id))
export const uploadPhoto = async (code, dataUrl) => dataUrl

// Father Christmas's sound board. No server here, so typed lines use the browser's voice.
export const say = async (code, line) => { mutate(code, g => { g.say = { ...line, at: now() } }); return true }
export const recordJoe = async () => ({ error: 'preview' })
export const recordCast = async () => ({ error: 'preview' })
export const joeStatus = async () => ({ error: 'preview' })

// Game night
export const setLive = async (code, patch) => mutateLive(code, liveOps.patch(patch))
export const moveLive = async (code, from, patch) => {
  if (!sameScreen(read(code)?.live, from)) return false
  await setLive(code, patch)
  return true
}
export const answer = async (code, qid, teamId, value, extra = {}) => mutateLive(code, liveOps.answer(qid, teamId, value, extra, now()))
export const vote = async (code, qid, playerId, optionId) => mutateLive(code, liveOps.vote(qid, playerId, optionId))
export const placeBet = async (code, teamId, n) => mutateLive(code, liveOps.bet(teamId, n))
export const board = async (code, teamId, patch) => {
  if (nameTaken(read(code)?.live, teamId, patch)) return false
  mutateLive(code, liveOps.board(teamId, patch, now()))
  return true
}
export async function claim(code, ticket) {
  const pass = await fingerprint(ticket), also = read(code)?.live?.also
  if (also?.pass === pass && also.at > now() - ALSO_MS) {
    mutateLive(code, liveOps.claimAlso())
    return read(code).hostKey ?? hostKey(code)
  }
  if (read(code)?.live?.opening?.pass !== pass) return null
  mutateLive(code, liveOps.claim(now()))
  return read(code).hostKey ?? hostKey(code)
}
export const join = async (code, playerId, here = true) => mutateLive(code, liveOps.join(playerId, here, now()))
export const teamPick = async (code, teamId, stop) => mutateLive(code, liveOps.teamPick(teamId, stop, now()))
export const adjustScore = async (code, team, points, reason) => mutateLive(code, liveOps.adjust({ team, points, reason, at: now() }))

export const saveState = () => 'saved'
