// Who's a game master on this device, and the villages they run.
import { getNote, setNote, removeNote } from './demoStore.js'

const K = code => 'ftt:host:' + code
const LIST = 'ftt:hosted'

export const hostKey = code => getNote(K(code))
export const setHostKey = (code, key) => setNote(K(code), key)
export const isHost = code => !!hostKey(code)

export function rememberGame(game) {
  try {
    const list = JSON.parse(localStorage.getItem(LIST) || '[]').filter(g => g.code !== game.code)
    list.unshift({ code: game.code, family: game.family, date: game.date })
    localStorage.setItem(LIST, JSON.stringify(list.slice(0, 20)))
  } catch { /* private mode */ }
}
export function hostedGames() {
  try { return JSON.parse(localStorage.getItem(LIST) || '[]').filter(g => isHost(g.code)) } catch { return [] }
}

// A game master link carries the key: #/gm/CODE?me=KEY is the main game master's own phone,
// ?k=KEY is a helper. (Links sent before Dec 23 say ?k=KEY&me=1 for the main one.) Each has
// only one "?" part, so an app that cuts a link at "&" can't turn the remote into a helper's.
export function readHostLink(hash) {
  let h = hash
  try { h = decodeURIComponent(hash) } catch { /* use it as it came */ }
  const m = h.match(/^#\/(host|gm|tv)\/([a-z0-9]{5})(?![a-z0-9])[^?]*\?(.*)$/i)
  if (!m) return null
  const q = new URLSearchParams(m[3]), me = q.get('me') ?? '', k = q.get('k') ?? ''
  const key = [me, k].map(x => x.match(/^[a-z0-9]{16,}/)?.[0]).find(Boolean)
  return key ? { page: m[1].toLowerCase(), code: m[2].toUpperCase(), key, role: me ? 'main' : 'second' } : null
}

export const onPhone = () => typeof matchMedia !== 'undefined' && matchMedia('(hover: none) and (pointer: coarse)').matches

// Keeps the key from the link on this device. The address is then tidied, except on a phone's
// remote: there it has to survive "Open in Safari", the home screen and a private tab.
export function captureHostLink() {
  if (typeof location === 'undefined') return
  const l = readHostLink(location.hash)
  if (!l) return
  // A helper's link opened on the main game master's own device doesn't take the remote away.
  const keep = l.role === 'second' && hostKey(l.code) === l.key && gmRole(l.code) === 'main'
  setHostKey(l.code, l.key)
  if (!keep) setRole(l.code, l.role)
  const tidy = l.page === 'gm' && onPhone() ? `#/gm/${l.code}?${l.role === 'main' ? 'me' : 'k'}=${l.key}` : location.hash.replace(/(\?|%3F).*$/i, '')
  history.replaceState(history.state, '', location.pathname + location.search + tidy)
}

export const gameMasterLink = (code, mine = false) => `${location.origin}${location.pathname}#/gm/${code}?${mine ? 'me' : 'k'}=${hostKey(code)}`

// The main game master holds the remote. A helper (say, Dad) can drive only when
// the main game master allows it in Settings. The laptop that made the village counts as main.
const R = code => 'ftt:gmrole:' + code
export const setRole = (code, role) => setNote(R(code), role)
export const gmRole = code => getNote(R(code)) || 'main'
export const canDrive = (code, settings) => isHost(code) && (gmRole(code) === 'main' || !!settings?.helperControls)

// Logging out: this device no longer opens the village until somebody logs in again.
export function forgetGame(code) {
  for (const k of [K(code), R(code)]) removeNote(k)
  try {
    localStorage.setItem(LIST, JSON.stringify(JSON.parse(localStorage.getItem(LIST) || '[]').filter(g => g.code !== code)))
  } catch { /* private mode */ }
}
