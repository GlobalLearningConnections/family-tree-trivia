// The game master's login and the groups (villages) saved to it. It has its own database
// client, so the game itself never depends on anybody being logged in: the TV, phones and
// invite links keep using store-remote.js exactly as before. Logging in just puts the keys
// of the account's villages on this device.
import { useEffect, useSyncExternalStore } from 'react'
import { createClient } from '@supabase/supabase-js'
import { hostKey, setHostKey, rememberGame, hostedGames, forgetGame, gmRole } from './keys.js'

export const canLogIn = !!import.meta.env.VITE_SUPABASE_URL
const STORE = 'ftt:login'
let client
const sb = () => (client ??= createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_KEY, {
  auth: { storageKey: STORE, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
}))

// status: 'loading' until we know who's here, then 'in' or 'out'.
const stored = () => { try { return !!localStorage.getItem(STORE) } catch { return false } }
let state = { status: canLogIn && stored() ? 'loading' : 'out', email: '', groups: [] }
const listeners = new Set()
const set = patch => { state = { ...state, ...patch }; listeners.forEach(f => f()) }
const subscribe = fn => { listeners.add(fn); return () => listeners.delete(fn) }

async function loadGroups() {
  const { data, error } = await sb().rpc('ftt_my_villages')
  if (error) throw error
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
      set({ email: data.session.user.email })
      set({ status: 'in', groups: await loadGroups() })
    } catch (e) {
      // No internet: the villages already on this device still open.
      console.warn('Could not load your groups', e)
      started = null
      set({ status: 'out', groups: [] })
    }
  })()
}

export function useAccount() {
  useEffect(start, [])
  return useSyncExternalStore(subscribe, () => state)
}

const WORDS = {
  email: 'That email doesn’t look right. Check it and try again.',
  password: 'Pick a longer password: at least 8 characters.',
  exists: 'That email already has a login. Choose “Log in” instead.',
  busy: 'Too many new logins right now. Try again in an hour.',
  wrong: 'That email and password don’t match. Try again.',
  server: 'That didn’t go through. Check your internet and try again.',
}
const fail = why => { throw new Error(WORDS[why] ?? WORDS.server) }

export async function signUp(email, password) {
  const { data, error } = await sb().functions.invoke('signup', { body: { email: email.trim(), password } })
  if (error) fail('server')
  if (data.error) fail(data.error)
  return logIn(email, password)
}

export async function logIn(email, password) {
  const { data, error } = await sb().auth.signInWithPassword({ email: email.trim(), password })
  if (error) fail(error.code === 'invalid_credentials' ? 'wrong' : 'server')
  try { set({ status: 'in', email: data.user.email, groups: await loadGroups() }) } catch { fail('server') }
}

// Villages this device runs that aren't in the account yet. A second game master's phone
// isn't asked: that village belongs to somebody else.
export const onlyHere = groups => hostedGames().filter(g => gmRole(g.code) === 'main' && !groups.some(x => x.code === g.code))

export async function saveToAccount(codes) {
  for (const code of codes) {
    const { data, error } = await sb().rpc('ftt_claim', { p_code: code, p_key: hostKey(code) })
    if (error || !data) fail('server')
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
  const waiting = state.groups.some(g => { try { return !!localStorage.getItem('ftt:outbox:host:' + g.code) } catch { return false } })
  if (waiting) throw new Error('Your last changes are still saving. Try again in a few seconds.')
  await sb().auth.signOut({ scope: 'local' })
  for (const g of state.groups) forgetGame(g.code)
  // A fresh page, so nothing from the account is left on screen.
  location.replace(location.pathname + '#/')
  location.reload()
}
