// Online store: the village lives in the Supabase database, so the TV, every phone and
// every invite link see the same thing. Changes show on this screen straight away and
// are saved a moment later; other screens hear about them through a Realtime ping.
import { createClient } from '@supabase/supabase-js'
import { defaultStops } from './challenges.js'
import { ops, liveOps, uid, newPlayer, newSub, freshLive } from './ops.js'
import { now, syncClock } from './clock.js'
import { hostKey, setHostKey, rememberGame } from './keys.js'
import { teamOf } from './teams.js'

let client
const sb = () => (client ??= createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
}))

const listeners = new Set()
const notify = () => listeners.forEach(f => f())
export function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

async function rpc(name, args) {
  const t0 = Date.now()
  const { data, error } = await sb().rpc(name, args)
  if (error) throw error
  if (data && typeof data === 'object' && 'now' in data) syncClock(data.now, t0, Date.now())
  return data
}
const clone = x => (x == null ? x : structuredClone(x))

// ---- Realtime pings between screens ----
const channels = new Map()
function channel(code) {
  if (!channels.has(code)) {
    const ch = sb().channel('ftt:' + code, { config: { broadcast: { self: false } } })
    ch.on('broadcast', { event: 'changed' }, () => refreshSoon(code)).subscribe()
    channels.set(code, ch)
  }
  return channels.get(code)
}
const ping = code => channel(code).send({ type: 'broadcast', event: 'changed', payload: {} }).catch(() => {})

// ---- Games (TV, phones, game masters) ----
const games = new Map() // code -> { server, pending: [fn], live: [fn] }
const state = code => {
  if (!games.has(code)) games.set(code, { server: undefined, pending: [], live: [] })
  return games.get(code)
}
const myId = code => { try { return localStorage.getItem('ftt:me:' + code) } catch { return null } }

function view(code) {
  const st = games.get(code)
  if (!st?.server) return st?.server
  const doc = clone(st.server.doc)
  for (const f of st.pending) f(doc)
  const live = clone(st.server.live)
  if (live) for (const f of st.live) f(live)
  return { ...doc, live }
}

async function fetchGame(code) {
  const st = state(code)
  const team = teamOf(st.server?.doc?.teams, myId(code))?.id ?? null
  const r = await rpc('ftt_load', { p_code: code, p_key: hostKey(code), p_team: team })
  channel(code)
  return r
}

async function refresh(code) {
  const st = state(code)
  try {
    st.server = await fetchGame(code)
    if (st.server?.host) rememberGame(st.server.doc.game)
  } catch (e) { console.warn('Could not refresh', e) }
  notify()
}
const timers = new Map()
function refreshSoon(code, ms = 120) {
  clearTimeout(timers.get(code))
  timers.set(code, setTimeout(() => (code.startsWith('t:') ? refreshInvite(code.slice(2)) : refresh(code)), ms))
}

export async function loadGame(code) {
  code = code.toUpperCase()
  const st = state(code)
  if (st.server === undefined) await refresh(code)
  return view(code) ?? null
}
export const peek = code => view(code.toUpperCase())

// Keep every open screen fresh even if a ping is missed.
if (typeof window !== 'undefined') {
  setInterval(() => {
    if (document.hidden) return
    for (const code of games.keys()) refreshSoon(code, 0)
    for (const t of invites.keys()) refreshSoon('t:' + t, 0)
  }, 8000)
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { for (const code of games.keys()) refreshSoon(code, 0); for (const t of invites.keys()) refreshSoon('t:' + t, 0) }
  })
}

export async function createGame({ family, date }) {
  for (let i = 0; i < 8; i++) {
    const code = uid(5).toUpperCase(), key = uid(20)
    const game = { code, family, date, createdAt: now(), settings: { stops: defaultStops(), seconds: 30, numberSeconds: 60, bet: true, factsPerPerson: 3, deadline: '' } }
    if (await rpc('ftt_create', { p_code: code, p_key: key, p_doc: { game, players: [], links: [], subs: [] } })) {
      setHostKey(code, key)
      rememberGame(game)
      return { code, hostKey: key }
    }
  }
  throw new Error('Could not make a village code. Try again.')
}

// Game master changes to the setup: shown at once, saved half a second later.
// If someone else saved in between, load theirs and apply ours on top.
const flushTimers = new Map()
function hostChange(code, fn) {
  state(code).pending.push(fn)
  notify()
  clearTimeout(flushTimers.get(code))
  flushTimers.set(code, setTimeout(() => flush(code), 500))
}
async function flush(code) {
  const st = state(code)
  if (st.flushing) return (st.again = true)
  st.flushing = true
  try {
    for (let tries = 0; tries < 6 && st.pending.length; tries++) {
      const batch = st.pending.slice()
      const r = await rpc('ftt_load', { p_code: code, p_key: hostKey(code), p_team: null })
      if (!r?.host) throw new Error('Not a game master for ' + code)
      const doc = r.doc
      for (const f of batch) f(doc)
      const v = await rpc('ftt_save', { p_code: code, p_key: hostKey(code), p_doc: doc, p_version: r.version })
      if (v != null) {
        st.pending = st.pending.slice(batch.length)
        st.server = { ...r, doc, version: v }
        ping(code)
      }
    }
  } catch (e) {
    console.warn('Save failed, trying again soon', e)
    setTimeout(() => flush(code), 3000)
  } finally {
    st.flushing = false
    notify()
    if (st.again) { st.again = false; flush(code) }
  }
}
async function flushNow(code) {
  clearTimeout(flushTimers.get(code))
  await flush(code)
  while (state(code).flushing || state(code).pending.length) await new Promise(r => setTimeout(r, 200))
}

export const updateGame = async (code, patch) => hostChange(code, ops.updateGame(patch))
export async function savePlayer(code, p) {
  const full = p.id ? p : newPlayer(p)
  hostChange(code, ops.savePlayer(full))
  return full
}
export const removePlayer = async (code, id) => hostChange(code, ops.removePlayer(id))
export const addLink = async (code, l) => hostChange(code, ops.addLink({ id: uid(8), ...l }))
export const removeLink = async (code, id) => hostChange(code, ops.removeLink(id))
export const saveSub = async (code, sub) => hostChange(code, ops.saveSub(sub.id ? sub : newSub(sub, now())))
export const removeSub = async (code, id) => hostChange(code, ops.removeSub(id))
export const setTeams = async (code, teams) => hostChange(code, ops.setTeams(teams))
export async function startNight(code, deck) {
  hostChange(code, ops.setDeck(deck))
  await flushNow(code)
  await rpc('ftt_live_set', { p_code: code, p_key: hostKey(code), p_patch: freshLive(now()), p_reset: true })
  ping(code)
  await refresh(code)
}

// Game night: show the change here at once, send it, then reload what the database kept.
async function liveChange(code, fn, send) {
  const st = state(code)
  st.live.push(fn)
  notify()
  let ok = false
  try { ok = await send() } catch (e) { console.warn(e) }
  try { st.server = await fetchGame(code) } catch { /* keep what we have */ }
  st.live = st.live.filter(f => f !== fn)
  notify()
  ping(code)
  return ok
}
export const setLive = (code, patch) => liveChange(code, liveOps.patch(patch),
  () => rpc('ftt_live_set', { p_code: code, p_key: hostKey(code), p_patch: patch, p_reset: false }))
export const answer = (code, qid, teamId, value, extra = {}) => liveChange(code, liveOps.answer(qid, teamId, value, extra, now()),
  () => rpc('ftt_answer', { p_code: code, p_qid: qid, p_team: teamId, p_value: value ?? null, p_extra: JSON.parse(JSON.stringify(extra)) }))
export const vote = (code, qid, playerId, optionId) => liveChange(code, liveOps.vote(qid, playerId, optionId),
  () => rpc('ftt_vote', { p_code: code, p_qid: qid, p_player: playerId, p_option: optionId }))
export const placeBet = (code, teamId, n) => liveChange(code, liveOps.bet(teamId, n),
  () => rpc('ftt_bet', { p_code: code, p_team: teamId, p_n: Math.round(Number(n) || 0) }))
export const adjustScore = (code, team, points, reason) => liveChange(code, liveOps.adjust({ team, points, reason, at: now() }),
  () => rpc('ftt_adjust', { p_code: code, p_key: hostKey(code), p_entry: { team, points, reason } }))

// ---- Invite links ----
const invites = new Map() // token -> { server, pending: [fn] }
function inviteView(token) {
  const st = invites.get(token)
  if (!st?.server) return st?.server
  const d = clone(st.server)
  for (const f of st.pending) f(d)
  const me = d.players.find(p => p.id === d.me.id)
  return { ...d, me: { ...d.me, ...me } }
}
async function refreshInvite(token) {
  const st = invites.get(token) ?? { pending: [] }
  invites.set(token, st)
  try {
    st.server = await rpc('ftt_by_token', { p_token: token })
    if (st.server) channel(st.server.game.code)
  } catch (e) { console.warn('Could not refresh', e) }
  notify()
}
export async function loadByToken(token) {
  if (invites.get(token)?.server === undefined) await refreshInvite(token)
  return inviteView(token) ?? null
}
export const peekInvite = token => inviteView(token)

async function inviteChange(token, fn, send) {
  const st = invites.get(token)
  st.pending.push(fn)
  notify()
  try { await send() } catch (e) { console.warn(e) }
  try { st.server = await rpc('ftt_by_token', { p_token: token }) } catch { /* keep */ }
  st.pending = st.pending.filter(f => f !== fn)
  notify()
  if (st.server) ping(st.server.game.code)
}

// Typing in a profile box saves once the typing pauses.
const profileWaits = new Map()
export function meProfile(token, playerId, patch) {
  const st = invites.get(token)
  const k = token + playerId
  const w = profileWaits.get(k) ?? { patch: {}, fns: [] }
  w.patch = { ...w.patch, ...patch, profile: { ...w.patch.profile, ...(patch.profile ?? {}) } }
  const fn = ops.profile(playerId, patch)
  w.fns.push(fn)
  st.pending.push(fn)
  notify()
  clearTimeout(w.timer)
  w.timer = setTimeout(() => {
    profileWaits.delete(k)
    inviteChange(token, () => {}, () => rpc('ftt_me_profile', { p_token: token, p_player: playerId, p_patch: w.patch }))
      .then(() => { st.pending = st.pending.filter(f => !w.fns.includes(f)); notify() })
  }, 700)
  profileWaits.set(k, w)
}
export const meSub = (token, sub) => inviteChange(token, ops.saveSub(sub.id ? sub : newSub(sub, now())),
  () => rpc('ftt_me_sub', { p_token: token, p_sub: sub }))
export const meRemoveSub = (token, id) => inviteChange(token, ops.removeSub(id),
  () => rpc('ftt_me_remove_sub', { p_token: token, p_id: id }))

export async function uploadPhoto(code, dataUrl) {
  const blob = await (await fetch(dataUrl)).blob()
  const path = `${code}/${uid(16)}.jpg`
  const { error } = await sb().storage.from('photos').upload(path, blob, { contentType: 'image/jpeg', upsert: false })
  if (error) throw error
  return sb().storage.from('photos').getPublicUrl(path).data.publicUrl
}

export const myGames = () => []
