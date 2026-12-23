// The host's computer can use a player's phone with the mouse (pages/Desk.jsx). What counts is
// saved with the game, so both see it anyway. This is for everything before that: what's half
// typed or half picked, and who's tapping. Each player has a line of their own, and a phone
// only talks on it while somebody at the computer has that phone up.
import { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react'
import { openLine, now } from './store.js'
import { isDemo } from './demoStore.js'
import { watching } from './watch.js'

const HELLO = 8000, GONE = 20000, TAPPING = 4000
const drafts = new Map() // "player|night|what" -> { v, at }
const hooks = new Set()
const changed = () => hooks.forEach(f => f())
let tell = () => {}

// Whichever was typed last wins, wherever it was typed.
export function merge(into, theirs) {
  let any = false
  for (const [k, d] of Object.entries(theirs ?? {})) if (!into.has(k) || into.get(k).at < d.at) { into.set(k, d); any = true }
  return any
}

export const PhoneOf = createContext('')
// Like useState, but the same on the player's phone and on the computer that's helping.
export function useShared(what, first) {
  const k = `${useContext(PhoneOf)}|${what}`
  const [start] = useState(first)
  const d = useSyncExternalStore(f => { hooks.add(f); return () => hooks.delete(f) }, () => drafts.get(k))
  const set = v => { const next = { v, at: now() }; drafts.set(k, next); changed(); tell({ [k]: next }) }
  return [d ? d.v : start, set]
}

// Keeps the line open. Gives back { here, tapping } about the other side: for the computer
// that's the player's own phone, for the phone it's the host.
export function usePhoneLine(code, id) {
  const [other, setOther] = useState({ here: false, tapping: false })
  useEffect(() => {
    if (!code || !id || isDemo(code)) return
    let seen = -Infinity, tapped = -Infinity, sent = -Infinity
    const t = () => performance.now()
    const look = () => setOther(o => {
      const n = { here: t() - seen < GONE, tapping: t() - tapped < TAPPING }
      return n.here === o.here && n.tapping === o.tapping ? o : n
    })
    const mine = () => Object.fromEntries([...drafts].filter(([k]) => k.startsWith(id + '|')))
    const line = openLine(code, id, m => {
      if (m.host === watching) return // another screen on this same side
      seen = t()
      if (m.tap) tapped = t()
      if (merge(drafts, m.d)) changed()
      if (m.hello) line.send({ host: watching, d: mine() })
      look()
    }, () => { if (watching) line.send({ host: true, hello: true, d: mine() }) })
    const say = m => { if (watching || t() - seen < GONE) line.send({ host: watching, ...m }) }
    const mineToTell = d => say({ d, tap: true })
    tell = mineToTell
    const tap = () => { if (t() - sent > 1500) { sent = t(); say({ tap: true }) } }
    const every = setInterval(look, 1000)
    const hello = watching && setInterval(() => line.send({ host: true, hello: true, d: mine() }), HELLO)
    window.addEventListener('pointerdown', tap, true)
    window.addEventListener('keydown', tap, true)
    return () => {
      clearInterval(every); clearInterval(hello)
      window.removeEventListener('pointerdown', tap, true)
      window.removeEventListener('keydown', tap, true)
      if (tell === mineToTell) tell = () => {}
      line.close()
      setOther({ here: false, tapping: false })
    }
  }, [code, id])
  return other
}
