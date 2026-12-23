// Where the run-throughs on the stop pages keep their games. A browser only gives a site a
// few megabytes that last, and a few demos with crew photos used to fill all of it. So a
// demo lives in the memory of the page it plays on, shared with the TV and phones in its
// frames, and is gone when that page closes. It works however full the browser is.
const DEMO = /^PV[A-Z0-9]{4}$/ // villages have 5-character codes, demos have 6
export const isDemo = code => DEMO.test(code ?? '')

// The outermost page of ours. The frames inside a demo all share its memory.
function home() {
  if (typeof window === 'undefined') return globalThis
  let w = window
  try { while (w.parent !== w && w.parent.location.origin === w.location.origin) w = w.parent } catch { /* inside somebody else's page */ }
  return w
}
const box = () => (home().fttDemos ??= { games: {}, keys: {} })

// Something every frame of a demo can use together.
export const demoShared = (name, make) => (box()[name] ??= make())

// Kept as text, so nobody can change a game without saving it.
export const readDemo = code => { const s = box().games[code]; return s ? JSON.parse(s) : null }
export function writeDemo(code, doc) { box().games[code] = JSON.stringify(doc) }
export function addDemo(code, doc) {
  const { games } = box()
  for (const old of Object.keys(games).slice(0, -3)) delete games[old]
  writeDemo(code, doc)
}

// Small notes this device keeps about a village, such as its game master key ("ftt:host:ABCDE").
// A demo's notes stay with the demo.
const demoKey = k => isDemo(k.split(':').pop())
export function getNote(k) {
  if (demoKey(k)) return box().keys[k] ?? null
  try { return localStorage.getItem(k) ?? box().keys[k] ?? null } catch { return box().keys[k] ?? null }
}
export function setNote(k, v) {
  if (demoKey(k)) { box().keys[k] = v; return }
  // A browser that won't save anything still remembers it until the page closes.
  try { localStorage.setItem(k, v); delete box().keys[k] } catch { box().keys[k] = v }
}
export function removeNote(k) {
  delete box().keys[k]
  if (demoKey(k)) return
  try { localStorage.removeItem(k) } catch { /* private mode */ }
}

// Demos made before they moved into memory are still filling some browsers. Clear those out,
// and nothing else: villages, game master keys, logins and anything unsaved all stay.
export function sweepOldDemos(store) {
  const all = JSON.parse(store.getItem('ftt:games') || '{}')
  const kept = Object.fromEntries(Object.entries(all).filter(([code]) => !isDemo(code)))
  if (Object.keys(kept).length < Object.keys(all).length) {
    if (Object.keys(kept).length) store.setItem('ftt:games', JSON.stringify(kept))
    else store.removeItem('ftt:games')
  }
  const keys = Array.from({ length: store.length }, (_, i) => store.key(i))
  for (const k of keys) if (/^ftt:(host|gmrole|me):/.test(k) && demoKey(k)) store.removeItem(k)
}
if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') try { sweepOldDemos(localStorage) } catch { /* private mode */ }
