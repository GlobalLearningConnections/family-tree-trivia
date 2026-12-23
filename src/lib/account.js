// The game master's login and the groups (villages) saved to it. It has its own database
// client, so the game itself never depends on anybody being logged in: the TV, phones and
// invite links keep using store-remote.js exactly as before. Logging in just puts the keys
// of the account's villages on this device. Family members log in here too: they join a
// family with its password and pick their name (ftt_family_*, ftt_my_* in the database).
import { useEffect, useSyncExternalStore } from 'react'
import { createClient } from '@supabase/supabase-js'
import { loginEmail } from './loginName.js'
import { hostKey, setHostKey, rememberGame, hostedGames, forgetGame, gmRole } from './keys.js'

export const canLogIn = !!import.meta.env.VITE_SUPABASE_URL
const STORE = 'ftt:login'
let client
const sb = () => (client ??= createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_KEY, {
  auth: { storageKey: STORE, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
}))

// status: 'loading' until we know who's here, then 'in' or 'out'.
const stored = () => { try { return !!localStorage.getItem(STORE) } catch { return false } }
let state = { status: canLogIn && stored() ? 'loading' : 'out', who: '', groups: [], families: [] }
const listeners = new Set()
const set = patch => { state = { ...state, ...patch }; listeners.forEach(f => f()) }
const subscribe = fn => { listeners.add(fn); return () => listeners.delete(fn) }

// The database as the person logged in.
export async function asMe(name, args) {
  const { data, error } = await sb().rpc(name, args)
  if (error) throw error
  return data
}
const callMe = user => user.user_metadata?.name || user.email
const ME = code => 'ftt:me:' + code

// The families this person plays in, and who they are in each. The play page on this
// phone then knows them too.
async function loadFamilies() {
  const families = await asMe('ftt_my_families')
  try { for (const f of families) if (f.player && !localStorage.getItem(ME(f.code))) localStorage.setItem(ME(f.code), f.player) } catch { /* private mode */ }
  return families
}
const loadAll = async () => { const [groups, families] = await Promise.all([loadGroups(), loadFamilies()]); return { groups, families } }

async function loadGroups() {
  const data = await asMe('ftt_my_villages')
  const known = new Set(hostedGames().map(g => g.code))
  for (const g of [...data].reverse()) {
    if (hostKey(g.code) !== g.key) setHostKey(g.code, g.key)
    if (!known.has(g.code)) rememberGame(g)
  }
  return data.map(({ code, family, date, people }) => ({ code, family, date, people }))
}

let started
function start() {
  if (!canLogIn || !stored()) return
  started ??= (async () => {
    try {
      const { data } = await sb().auth.getSession()
      if (!data.session) return set({ status: 'out' })
      set({ who: callMe(data.session.user) })
      set({ status: 'in', ...await loadAll() })
    } catch (e) {
      // No internet: the villages already on this device still open.
      console.warn('Could not load your groups', e)
      started = null
      set({ status: 'out', groups: [], families: [] })
    }
  })()
}

export function useAccount() {
  useEffect(start, [])
  return useSyncExternalStore(subscribe, () => state)
}

const WORDS = {
  email: 'Type your name, at least two letters. An email works too.',
  password: 'Pick a longer password: at least 8 characters.',
  exists: 'Somebody already uses that. If it’s you, choose “Log in”. If not, use your full name or add a number, like Holly 7.',
  busy: 'Too many new logins right now. Try again in an hour.',
  wrong: 'That name and password don’t match. Try again.',
  famWrong: 'That’s not the family password. Check it and try again.',
  wait: 'Too many wrong guesses. Wait 15 minutes, then try again.',
  gone: 'That one isn’t there any more. Go back and look again.',
  taken: 'Somebody has already picked that name. If it’s yours, ask your game master to undo it.',
  picked: 'You’ve already picked a name in this family. Ask your game master to undo it first.',
  famShort: 'Pick a family password with 6 to 60 letters or numbers.',
  server: 'That didn’t go through. Check your internet and try again.',
}
export const fail = why => { throw new Error(WORDS[why] ?? WORDS.server) }

export async function signUp(who, password) {
  const email = await loginEmail(who)
  if (!email) fail('email')
  const { data, error } = await sb().functions.invoke('signup', { body: { email, password, name: who.includes('@') ? '' : who.trim() } })
  if (error) fail('server')
  if (data.error) fail(data.error)
  return logIn(who, password)
}

export async function logIn(who, password) {
  const email = await loginEmail(who)
  if (!email) fail('email')
  const { data, error } = await sb().auth.signInWithPassword({ email, password })
  if (error) fail(error.code === 'invalid_credentials' ? 'wrong' : 'server')
  try { set({ status: 'in', who: callMe(data.user), ...await loadAll() }) } catch { fail('server') }
}

// Villages this device runs that aren't in the account yet. A second game master's phone
// isn't asked: that village belongs to somebody else.
export const onlyHere = groups => hostedGames().filter(g => gmRole(g.code) === 'main' && !groups.some(x => x.code === g.code))

export async function saveToAccount(codes) {
  for (const code of codes) {
    if (!await asMe('ftt_claim', { p_code: code, p_key: hostKey(code) }).catch(() => false)) fail('server')
  }
  set({ groups: await loadGroups() })
}

// The group opened last is the one that opens next time.
export async function openedGroup(code) {
  if (state.status !== 'in' || state.groups[0]?.code === code || !state.groups.some(g => g.code === code)) return
  set({ groups: [state.groups.find(g => g.code === code), ...state.groups.filter(g => g.code !== code)] })
  const { error } = await sb().rpc('ftt_opened', { p_code: code })
  if (error) console.warn('Could not remember the group', error)
}

export async function logOut() {
  const unsent = k => { try { return !!localStorage.getItem('ftt:outbox:' + k) } catch { return false } }
  const waiting = state.groups.some(g => unsent('host:' + g.code)) || state.families.some(f => unsent('invite:my:' + f.code))
  if (waiting) throw new Error('Your last changes are still saving. Try again in a few seconds.')
  await sb().auth.signOut({ scope: 'local' })
  for (const g of state.groups) forgetGame(g.code)
  try { for (const f of state.families) localStorage.removeItem(ME(f.code)) } catch { /* private mode */ }
  // A fresh page, so nothing from the account is left on screen.
  location.replace(location.pathname + '#/')
  location.reload()
}

// ---- Family members ----
const ask = async (name, args) => { try { return await asMe(name, args) } catch (e) { console.warn(e); return fail('server') } }

// By last name or game code: [{ ref, family }]. Names stay hidden until the password.
export const findFamily = text => ask('ftt_family_find', { p_text: text })
export async function joinFamily(ref, password) {
  const r = await ask('ftt_family_join', { p_ref: ref, p_pass: password })
  if (r.error) fail(r.error === 'wrong' ? 'famWrong' : r.error)
  set({ families: await loadFamilies().catch(() => fail('server')) })
  return r.code
}
export const familyPeople = code => ask('ftt_family_people', { p_code: code })
export async function pickMe(code, playerId) {
  const r = await ask('ftt_family_pick', { p_code: code, p_player: playerId })
  if (r !== 'ok') fail(r)
  try { localStorage.setItem(ME(code), playerId) } catch { /* private mode */ }
  set({ families: await loadFamilies().catch(() => fail('server')) })
}
// The address of this person's own page, used where an invite link's token would be.
export const myPage = code => `/me/my:${code}`

// ---- The family password (game masters, with or without a login) ----
export const familyAdmin = code => ask('ftt_family_admin', { p_code: code, p_key: hostKey(code) })
export async function setFamilyPassword(code, password) {
  const n = password.replace(/\s+/g, '').length
  if (n < 6 || n > 60) fail('famShort')
  if (!await ask('ftt_family_set', { p_code: code, p_key: hostKey(code), p_pass: password })) fail('server')
}
export async function undoPick(code, user) {
  if (!await ask('ftt_family_free', { p_code: code, p_key: hostKey(code), p_user: user })) fail('server')
}
