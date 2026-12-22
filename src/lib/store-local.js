// Browser-only store: everything lives in this browser, with tabs kept in sync.
// Used for tests and when no online database is set up.
import { defaultStops } from './challenges.js'
import { ops, liveOps, uid, newPlayer, newSub, freshLive } from './ops.js'
import { now } from './clock.js'

const KEY = 'ftt:games'
const chan = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('ftt') : null
const listeners = new Set()

function readAll() {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}') } catch { return {} }
}
function writeAll(all) {
  localStorage.setItem(KEY, JSON.stringify(all))
  chan?.postMessage('changed')
  listeners.forEach(f => f())
}
function mutate(code, fn) {
  const all = readAll()
  const g = all[code]
  if (!g) throw new Error('No game with that code')
  fn(g)
  writeAll(all)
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

export const loadGame = async code => readAll()[code] ?? null
// A whole game at once (round previews). Old previews are cleared out as new ones arrive.
export function putGame(doc) {
  const all = readAll()
  for (const [c, g] of Object.entries(all)) if (/^PV/.test(c) && now() - (g.game.createdAt ?? 0) > 6 * 3600e3) delete all[c]
  all[doc.game.code] = doc
  writeAll(all)
}

export const updateGame = async (code, patch) => mutate(code, ops.updateGame(patch))
export async function savePlayer(code, p) {
  const full = p.id ? p : newPlayer(p)
  mutate(code, ops.savePlayer(full))
  return full
}
export const removePlayer = async (code, id) => mutate(code, ops.removePlayer(id))
export const addLink = async (code, l) => mutate(code, ops.addLink({ id: uid(8), ...l }))
export const removeLink = async (code, id) => mutate(code, ops.removeLink(id))
export const saveSub = async (code, sub) => mutate(code, ops.saveSub(sub.id ? sub : newSub(sub, now()), now()))
export const removeSub = async (code, id) => mutate(code, ops.removeSub(id))
export const setTeams = async (code, teams) => mutate(code, ops.setTeams(teams))
export const startNight = async (code, deck) => mutate(code, g => { g.deck = deck; g.live = freshLive(now()) })
export const isRunning = async code => !!readAll()[code]?.live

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
export const answer = async (code, qid, teamId, value, extra = {}) => mutateLive(code, liveOps.answer(qid, teamId, value, extra, now()))
export const vote = async (code, qid, playerId, optionId) => mutateLive(code, liveOps.vote(qid, playerId, optionId))
export const placeBet = async (code, teamId, n) => mutateLive(code, liveOps.bet(teamId, n))
export const board = async (code, teamId, patch) => mutateLive(code, liveOps.board(teamId, patch, now()))
export const adjustScore = async (code, team, points, reason) => mutateLive(code, liveOps.adjust({ team, points, reason, at: now() }))

export const saveState = () => 'saved'
