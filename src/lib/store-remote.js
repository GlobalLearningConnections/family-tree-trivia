// Online store: the village lives in the Supabase database, so the TV, every phone and
// every invite link see the same thing. Changes show on this screen straight away and
// are saved a moment later; other screens hear about them through a Realtime ping.
import { createClient } from '@supabase/supabase-js'
import { defaultStops } from './challenges.js'
import { ops, liveOps, uid, newPlayer, newSub, freshLive, sameScreen } from './ops.js'
import { now, syncClock } from './clock.js'
import { hostKey, setHostKey, rememberGame } from './keys.js'
import { teamOf } from './teams.js'
import { asMe } from './account.js'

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

export async function rpc(name, args) {
  const t0 = Date.now()
  const { data, error } = await sb().rpc(name, args)
  if (error) throw error
  if (data && typeof data === 'object' && 'now' in data) syncClock(data.now, t0, Date.now())
  return data
}
// The page a person fills in, opened by an invite link's token or, for somebody logged in,
// by "my:CODE", or for a name picked with the family QR code, by "qr:KEY". All reach the
// same database functions.
const page = (token, invite, mine, args) => (token.startsWith('my:') ? asMe(mine, { p_code: token.slice(3), ...args })
  : token.startsWith('qr:') ? rpc(mine.replace('ftt_my_', 'ftt_scan_'), { p_scan: token.slice(3), ...args })
  : rpc(invite, { p_token: token, ...args }))
const loadPage = token => page(token, 'ftt_by_token', 'ftt_my_page')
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

export function openLine(code, id, hear, ready) {
  const ch = sb().channel(`ftt:${code}:${id}`, { config: { broadcast: { self: false } } })
  let on = false
  ch.on('broadcast', { event: 'line' }, ({ payload }) => hear(payload)).subscribe(s => { on = s === 'SUBSCRIBED'; if (on) ready() })
  return {
    send: m => { if (on) ch.send({ type: 'broadcast', event: 'line', payload: m }).catch(() => {}) },
    close: () => { on = false; sb().removeChannel(ch) },
  }
}

// ---- Games (TV, phones, game masters) ----
const games = new Map() // code -> { server, pending: [fn], live: [fn] }
// Changes not yet saved are kept on this device until the database has them, so a
// refresh, a closed tab or a dropped connection never loses typing.
const OUT = 'ftt:outbox:'
const readOut = k => { try { return JSON.parse(localStorage.getItem(OUT + k) || '[]') } catch { return [] } }
function writeOut(k, list) {
  try {
    if (list.length) localStorage.setItem(OUT + k, JSON.stringify(list))
    else localStorage.removeItem(OUT + k)
  } catch { /* private mode */ }
}
const applyHost = (r, doc) => ops[r.op](...r.args)(doc)

const state = code => {
  if (!games.has(code)) {
    const pending = readOut('host:' + code)
    games.set(code, { server: undefined, pending, live: [] })
    if (pending.length) setTimeout(() => flush(code), 0)
  }
  return games.get(code)
}
const myId = code => { try { return localStorage.getItem('ftt:me:' + code) } catch { return null } }

function view(code) {
  const st = games.get(code)
  if (!st?.server) return st?.server
  const doc = clone(st.server.doc)
  for (const r of st.pending) applyHost(r, doc)
  const live = clone(st.server.live)
  if (live) for (const f of st.live) f(live)
  return { ...doc, live, say: st.server.say ?? null }
}

async function fetchGame(code) {
  const st = state(code)
  const team = teamOf(st.server?.doc?.teams, myId(code))?.id ?? null
  const key = hostKey(code)
  const r = await rpc('ftt_load', { p_code: code, p_key: key, p_team: team })
  channel(code)
  return r && { ...r, askedWith: key }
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
  // Fetched before this device had the key (somebody just logged in): get the full village.
  if (st.server === undefined || (st.server && !st.server.host && hostKey(code))) await refresh(code)
  return view(code) ?? null
}
export const peek = code => view(code.toUpperCase())
export function keyState(code) {
  const s = games.get(code)?.server
  if (s === undefined) return 'offline'
  if (s?.host) return 'ok'
  return s && s.askedWith !== hostKey(code) ? 'loading' : 'wrong'
}

// Keep every open screen fresh even if a ping is missed.
if (typeof window !== 'undefined') {
  setInterval(() => {
    if (document.hidden) return
    for (const code of games.keys()) refreshSoon(code, 0)
    for (const t of invites.keys()) refreshSoon('t:' + t, 0)
  }, 8000)
  // Leaving the page or switching apps: save anything still waiting, right away.
  const saveNow = () => {
    for (const [code, st] of games) if (st.pending.length) { clearTimeout(flushTimers.get(code)); flush(code) }
    for (const t of invites.keys()) { clearTimeout(sendTimers.get(t)); sendInvite(t) }
  }
  window.addEventListener('pagehide', saveNow)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) saveNow()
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
function hostChange(code, op, ...args) {
  const st = state(code)
  st.pending.push({ op, args })
  writeOut('host:' + code, st.pending)
  notify()
  clearTimeout(flushTimers.get(code))
  flushTimers.set(code, setTimeout(() => flush(code), 400))
}
// What the "Saved" badge shows for a village or an invite.
export function saveState(key) {
  const st = key.startsWith('t:') ? invites.get(key.slice(2)) : games.get(key)
  if (!st) return 'saved'
  if (st.failed) return 'offline'
  return st.pending?.length || st.out?.length || st.flushing || st.sending ? 'saving' : 'saved'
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
      for (const r of batch) applyHost(r, doc)
      const v = await rpc('ftt_save', { p_code: code, p_key: hostKey(code), p_doc: doc, p_version: r.version })
      if (v != null) {
        st.pending = st.pending.slice(batch.length)
        writeOut('host:' + code, st.pending)
        st.server = { ...r, doc, version: v }
        st.failed = false
        ping(code)
      }
    }
  } catch (e) {
    st.failed = true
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

export const updateGame = async (code, patch) => hostChange(code, 'updateGame', patch)
export async function savePlayer(code, p) {
  const full = p.id ? p : newPlayer(p)
  hostChange(code, 'savePlayer', full)
  return full
}
// Fills in part of someone's profile and leaves the rest of it as it is.
export const saveProfile = async (code, id, patch) => hostChange(code, 'profile', id, patch)
export const removePlayer = async (code, id) => hostChange(code, 'removePlayer', id)
export const addLink = async (code, l) => hostChange(code, 'addLink', { id: uid(8), ...l })
export const removeLink = async (code, id) => hostChange(code, 'removeLink', id)
export const saveSub = async (code, sub) => hostChange(code, 'saveSub', sub.id ? sub : newSub(sub, now()), now())
export const removeSub = async (code, id) => hostChange(code, 'removeSub', id)
export const setTeams = async (code, teams) => hostChange(code, 'setTeams', teams)
export async function saveDeck(code, deck) {
  hostChange(code, 'setDeck', deck)
  await flushNow(code)
}
export async function swapQuestion(code, id, fresh) {
  hostChange(code, 'swapQuestion', id, fresh)
  await flushNow(code)
}
export async function planRound(code, stop, from, to) {
  hostChange(code, 'planRound', stop, from, to)
  await flushNow(code)
}
export async function startNight(code, deck, extra = {}) {
  hostChange(code, 'setDeck', deck)
  await flushNow(code)
  await rpc('ftt_live_set', { p_code: code, p_key: hostKey(code), p_patch: { ...freshLive(now()), ...extra }, p_reset: true })
  ping(code)
  await refresh(code)
}
export async function isRunning(code) {
  const r = await fetchGame(code)
  if (!r?.host) throw new Error('Not a game master for ' + code)
  state(code).server = r
  notify()
  return !!r.live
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
export const moveLive = (code, from, patch) => liveChange(code, l => { if (sameScreen(l, from)) Object.assign(l, patch) },
  () => rpc('ftt_live_if', { p_code: code, p_key: hostKey(code), p_step: from.step, p_stage: from.stage, p_patch: patch }))
export const answer = (code, qid, teamId, value, extra = {}) => liveChange(code, liveOps.answer(qid, teamId, value, extra, now()),
  () => rpc('ftt_answer', { p_code: code, p_qid: qid, p_team: teamId, p_value: value ?? null, p_extra: JSON.parse(JSON.stringify(extra)) }))
export const vote = (code, qid, playerId, optionId) => liveChange(code, liveOps.vote(qid, playerId, optionId),
  () => rpc('ftt_vote', { p_code: code, p_qid: qid, p_player: playerId, p_option: optionId }))
export const placeBet = (code, teamId, n) => liveChange(code, liveOps.bet(teamId, n),
  () => rpc('ftt_bet', { p_code: code, p_team: teamId, p_n: Math.round(Number(n) || 0) }))
export const board = (code, teamId, patch) => liveChange(code, liveOps.board(teamId, patch, now()),
  () => rpc('ftt_board', { p_code: code, p_team: teamId, p_photo: patch.photo ?? null, p_name: patch.name ?? null, p_aboard: !!patch.aboard, p_mascot: patch.mascot ?? null }))
export const claim = (code, ticket) => rpc('ftt_host_claim', { p_code: code, p_ticket: ticket })
export const join = (code, playerId, here = true) => liveChange(code, liveOps.join(playerId, here, now()),
  () => rpc('ftt_join', { p_code: code, p_player: playerId, p_here: here }))
export const teamPick = (code, teamId, stop) => liveChange(code, liveOps.teamPick(teamId, stop, now()),
  () => rpc('ftt_pick', { p_code: code, p_team: teamId, p_stop: stop }))
export const adjustScore = (code, team, points, reason) => liveChange(code, liveOps.adjust({ team, points, reason, at: now() }),
  () => rpc('ftt_adjust', { p_code: code, p_key: hostKey(code), p_entry: { team, points, reason } }))

// Father Christmas's sound board: tell the TV what to say. Kept apart from `live`, so it
// works before the game starts.
export async function say(code, line) {
  try {
    const ok = await rpc('ftt_say', { p_code: code, p_key: hostKey(code), p_say: line })
    if (ok) ping(code)
    return !!ok
  } catch (e) { console.warn(e); return false }
}
async function joe(body) {
  try {
    const { data, error } = await sb().functions.invoke('joe', { body })
    return error ? { error: 'server' } : data
  } catch { return { error: 'server' } }
}
// Record a new line in his voice: { url } or { error }. A line he's said before is free.
// `saved` only looks for a recording that's already there, so it never costs anything.
export const recordJoe = (code, text, saved = false) => joe({ code, key: hostKey(code), text, saved })
// The same for a character: `who` is their key in hostVoice.js.
export const recordCast = (code, who, text, saved = false) => joe({ code, key: hostKey(code), who, text, saved })
export const joeStatus = code => joe({ code, key: hostKey(code), status: true })

// ---- Invite links ----
// Each invite keeps an outbox of changes: profile edits and facts. Repeated edits to
// the same thing merge into one, and each is removed only once the database has it.
const invites = new Map() // token -> { server, out: [record] }
function inviteState(token) {
  if (!invites.has(token)) {
    const out = readOut('invite:' + token)
    invites.set(token, { server: undefined, out })
    if (out.length) setTimeout(() => sendInvite(token), 0)
  }
  return invites.get(token)
}
function applyInvite(r, d) {
  if (r.op === 'profile') ops.profile(r.pid, r.patch)(d)
  else if (r.op === 'sub') ops.saveSub(r.sub, r.at)(d)
  else if (r.op === 'removeSub') ops.removeSub(r.id)(d)
}
function inviteView(token) {
  const st = invites.get(token)
  if (!st?.server) return st?.server
  const d = clone(st.server)
  for (const r of st.out) applyInvite(r, d)
  const me = d.players.find(p => p.id === d.me.id)
  return { ...d, me: { ...d.me, ...me } }
}
async function refreshInvite(token) {
  const st = inviteState(token)
  try {
    st.server = await loadPage(token)
    if (st.server) channel(st.server.game.code)
  } catch (e) { console.warn('Could not refresh', e) }
  notify()
}
export async function loadByToken(token) {
  if (inviteState(token).server === undefined) await refreshInvite(token)
  return inviteView(token) ?? null
}
export const peekInvite = token => inviteView(token)

const sendTimers = new Map()
function inviteChange(token, rec) {
  const st = inviteState(token)
  const same = st.out.find(r => r.op === rec.op && (
    (rec.op === 'profile' && r.pid === rec.pid) || (rec.op === 'sub' && r.sub.id === rec.sub.id)))
  if (same && rec.op === 'profile') same.patch = { ...same.patch, ...rec.patch, profile: { ...same.patch.profile, ...(rec.patch.profile ?? {}) } }
  else if (same && rec.op === 'sub') same.sub = { ...same.sub, ...rec.sub }
  else {
    if (rec.op === 'removeSub') st.out = st.out.filter(r => !(r.op === 'sub' && r.sub.id === rec.id && !r.sent))
    st.out.push(rec)
  }
  writeOut('invite:' + token, st.out)
  notify()
  clearTimeout(sendTimers.get(token))
  sendTimers.set(token, setTimeout(() => sendInvite(token), 600))
}
async function sendInvite(token) {
  const st = inviteState(token)
  if (st.sending) return (st.again = true)
  st.sending = true
  notify()
  try {
    while (st.out.length) {
      const r = st.out[0]
      const before = JSON.stringify(r)
      if (r.op === 'profile') await page(token, 'ftt_me_profile', 'ftt_my_profile', { p_player: r.pid, p_patch: r.patch })
      else if (r.op === 'sub') await page(token, 'ftt_me_sub', 'ftt_my_sub', { p_sub: r.sub })
      else if (r.op === 'removeSub') await page(token, 'ftt_me_remove_sub', 'ftt_my_remove_sub', { p_id: r.id })
      r.sent = true
      if (JSON.stringify({ ...r, sent: undefined }) === before) st.out = st.out.filter(x => x !== r)
      else { delete r.sent; break } // edited while sending: send the newer version next
      writeOut('invite:' + token, st.out)
    }
    st.failed = false
    try { st.server = await loadPage(token) } catch { /* keep */ }
    if (st.server) ping(st.server.game.code)
  } catch (e) {
    st.failed = true
    console.warn('Save failed, trying again soon', e)
    setTimeout(() => sendInvite(token), 3000)
  } finally {
    st.sending = false
    notify()
    if (st.again || st.out.length) { st.again = false; if (!st.failed) sendInvite(token) }
  }
}

export const meProfile = (token, playerId, patch) => inviteChange(token, { op: 'profile', pid: playerId, patch })
export const meSub = (token, sub) => inviteChange(token, { op: 'sub', sub: sub.id ? sub : { ...sub, id: uid(12) }, at: now() })
export const meRemoveSub = (token, id) => inviteChange(token, { op: 'removeSub', id })

export async function uploadPhoto(code, dataUrl) {
  const blob = await (await fetch(dataUrl)).blob()
  const path = `${code}/${uid(16)}.jpg`
  const { error } = await sb().storage.from('photos').upload(path, blob, { contentType: 'image/jpeg', upsert: false })
  if (error) throw error
  return sb().storage.from('photos').getPublicUrl(path).data.publicUrl
}
