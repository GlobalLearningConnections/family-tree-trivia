// Data store. Today this keeps everything in the browser (good for building and testing,
// with tabs kept in sync). The Supabase version will offer the same functions.
import { defaultStops } from './challenges.js'

const KEY = 'ftt:games'
const chan = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('ftt') : null
const listeners = new Set()

const uid = (n = 10) => {
  const a = 'abcdefghjkmnpqrstuvwxyz23456789'
  let s = ''
  const r = crypto.getRandomValues(new Uint8Array(n))
  for (const x of r) s += a[x % a.length]
  return s
}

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
  const out = fn(g)
  writeAll(all)
  return out
}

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
    game: {
      code, family, date, hostKey, createdAt: Date.now(),
      settings: { stops: defaultStops(), seconds: 30, numberSeconds: 60, bet: true, factsPerPerson: 3, deadline: '' },
    },
    players: [], links: [], subs: [],
  }
  writeAll(all)
  try { localStorage.setItem('ftt:host:' + code, hostKey) } catch { /* ignore */ }
  return { code, hostKey }
}

export async function loadGame(code) {
  return readAll()[code] ?? null
}

export async function updateGame(code, patch) {
  return mutate(code, g => { g.game = { ...g.game, ...patch, settings: { ...g.game.settings, ...(patch.settings ?? {}) } } })
}

export async function savePlayer(code, p) {
  return mutate(code, g => {
    if (p.id) {
      const i = g.players.findIndex(x => x.id === p.id)
      g.players[i] = { ...g.players[i], ...p }
      return g.players[i]
    }
    const np = { id: uid(8), token: uid(14), name: '', age: '', birthday: '', phone: '', email: '', profile: {}, ...p }
    g.players.push(np)
    return np
  })
}

export async function removePlayer(code, id) {
  return mutate(code, g => {
    g.players = g.players.filter(p => p.id !== id)
    g.links = g.links.filter(l => l.a !== id && l.b !== id)
    g.subs = g.subs.filter(s => s.about !== id)
  })
}

export async function addLink(code, l) {
  return mutate(code, g => {
    if (l.a === l.b) return
    const same = x => x.type === l.type && ((x.a === l.a && x.b === l.b) || (l.type !== 'parent' && x.a === l.b && x.b === l.a))
    if (!g.links.some(same)) g.links.push({ id: uid(8), ...l })
  })
}

export async function removeLink(code, id) {
  return mutate(code, g => { g.links = g.links.filter(l => l.id !== id) })
}

// Everything a player's invite link may see: their game, themselves and the people list.
export async function loadByToken(token) {
  const all = readAll()
  for (const g of Object.values(all)) {
    const me = g.players.find(p => p.token === token)
    if (me) return { ...g, me }
  }
  return null
}

export async function saveProfile(code, playerId, patch) {
  return mutate(code, g => {
    const p = g.players.find(x => x.id === playerId)
    Object.assign(p, patch, { profile: { ...p.profile, ...(patch.profile ?? {}) } })
  })
}

// A submission is something a player sends in for a challenge.
// kind: letter | tale | number | recipe | memory.  about: the player it's about.
export async function saveSub(code, sub) {
  return mutate(code, g => {
    if (sub.id) {
      const i = g.subs.findIndex(s => s.id === sub.id)
      g.subs[i] = { ...g.subs[i], ...sub }
    } else g.subs.push({ id: uid(8), at: Date.now(), status: 'new', ...sub })
  })
}

export async function removeSub(code, id) {
  return mutate(code, g => { g.subs = g.subs.filter(s => s.id !== id) })
}

export function isHost(code) {
  try { return !!localStorage.getItem('ftt:host:' + code) } catch { return false }
}

export function myGames() {
  const all = readAll()
  return Object.keys(all).filter(isHost).map(c => all[c].game)
}

// ---- Game night ----
export async function setTeams(code, teams) {
  return mutate(code, g => { g.teams = teams })
}

export async function startNight(code, deck) {
  return mutate(code, g => {
    g.deck = deck
    g.live = { step: 0, at: Date.now(), endsAt: null, answers: {}, votes: {}, revealed: {}, bets: {}, adjust: [], history: [] }
  })
}

export async function setLive(code, patch) {
  return mutate(code, g => { g.live = { ...g.live, ...patch } })
}

// A team's answer. Locked answers can't change.
export async function answer(code, qid, teamId, value, extra = {}) {
  return mutate(code, g => {
    const a = (g.live.answers[qid] ??= {})
    if (a[teamId]?.locked) return
    a[teamId] = { ...a[teamId], value, at: Date.now(), ...extra }
  })
}

export async function vote(code, qid, playerId, optionId) {
  return mutate(code, g => { (g.live.votes[qid] ??= {})[playerId] = optionId })
}

export async function placeBet(code, teamId, n) {
  return mutate(code, g => { g.live.bets[teamId] = n })
}

export async function adjustScore(code, team, points, reason) {
  return mutate(code, g => { g.live.adjust.push({ team, points, reason, at: Date.now() }) })
}
