// Who's a game master on this device, and the villages they run.
const K = code => 'ftt:host:' + code
const LIST = 'ftt:hosted'

export function hostKey(code) {
  try { return localStorage.getItem(K(code)) } catch { return null }
}
export function setHostKey(code, key) {
  try { localStorage.setItem(K(code), key) } catch { /* private mode */ }
}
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

// The game master link (for a second game master) carries the key once:
// #/gm/CODE?k=KEY. Keep the key on this device and tidy the address.
export function captureHostLink() {
  if (typeof location === 'undefined') return
  const m = location.hash.match(/^#\/(host|gm|tv)\/([A-Z0-9]{5})[^?]*\?(?:.*&)?k=([a-z0-9]{16,})/)
  if (!m) return
  setHostKey(m[2], m[3])
  // "&me=1" is the main game master's own phone; any other game master link is a helper.
  setRole(m[2], /[?&]me=1(&|$)/.test(location.hash) ? 'main' : 'second')
  history.replaceState(null, '', location.pathname + location.search + location.hash.replace(/\?.*$/, ''))
}

export const gameMasterLink = (code, mine = false) => `${location.origin}${location.pathname}#/gm/${code}?k=${hostKey(code)}${mine ? '&me=1' : ''}`

// The main game master holds the remote. A helper (say, Dad) can drive only when
// the main game master allows it in Settings. The laptop that made the village counts as main.
const R = code => 'ftt:gmrole:' + code
export function setRole(code, role) { try { localStorage.setItem(R(code), role) } catch { /* private mode */ } }
export function gmRole(code) { try { return localStorage.getItem(R(code)) || 'main' } catch { return 'main' } }
export const canDrive = (code, settings) => isHost(code) && (gmRole(code) === 'main' || !!settings?.helperControls)

// Logging out: this device no longer opens the village until somebody logs in again.
export function forgetGame(code) {
  try {
    for (const k of [K(code), R(code)]) localStorage.removeItem(k)
    localStorage.setItem(LIST, JSON.stringify(JSON.parse(localStorage.getItem(LIST) || '[]').filter(g => g.code !== code)))
  } catch { /* private mode */ }
}
