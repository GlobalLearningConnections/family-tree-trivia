import { useEffect, useState } from 'react'
import { duckFor } from '../lib/voice.js'
import { UNLOCK_MS } from '../lib/finale.js'
import './icecastle.css'

// The North Pole castle, locked inside a castle of ice until the Golden Key is won
// (isFrozen in lib/night.js). The ice lies exactly over the castle in its painting, and over
// the smaller one on the village map.
const BASE = import.meta.env.BASE_URL
const ICE = `${BASE}art/ice/castle.webp`, LOCK = `${BASE}art/ice/lock.webp`
export const ICE_ART = [ICE, LOCK]
export const ICE_SIGN = 'Opens with the Golden Key'

// `on-painting` puts it over art/stops/northpole-1.jpg. Anywhere else, say where with `style`.
export default function IceCastle({ className = '', style, children }) {
  return (
    <span className={`ice-castle ${className}`} style={style} aria-hidden="true">
      <img className="ice" src={ICE} alt="" draggable={false} />
      {children}
      <span className="ice-lock"><img className="shackle" src={LOCK} alt="" draggable={false} /><img className="body" src={LOCK} alt="" draggable={false} /></span>
    </span>
  )
}

// Cracks run out from the lock, on a 100 x 68 picture of the ice.
const CRACKS = ['M51 52 46 41 48 33 41 24 43 14', 'M51 52 58 42 56 32 62 24 60 12', 'M50 53 39 49 33 40 25 38 19 27', 'M52 53 63 50 69 41 77 40 83 27', 'M49 55 36 57 28 53 14 55', 'M53 55 66 57 75 53 88 55', 'M51 50 52 36 50 26 52 8', 'M33 40 34 30 29 20', 'M69 41 70 31 75 22']
// Pieces of ice: where each starts, how far it flies, how big it is (all in % of the ice), its turn.
const SHARDS = Array.from({ length: 22 }, (_, i) => {
  const a = i * 2.4, r = 14 + (i * 37) % 30
  return { left: `${50 + Math.cos(a) * r}%`, top: `${46 + Math.sin(a) * r * .8}%`, '--x': Math.round(Math.cos(a) * (12 + (i * 13) % 12)), '--y': 16 + (i * 7) % 16, '--s': 2 + (i * 5) % 4, '--r': `${(i % 2 ? 1 : -1) * (120 + (i * 53) % 200)}deg`, '--d': `${(i * 29) % 350}ms` }
})

// The key flies to the lock and turns, the lock falls, and the ice cracks and melts away.
// A TV that's refreshed part way through carries on from there.
export function Thaw({ t, children }) {
  const [from] = useState(t)
  useEffect(() => {
    if (from > UNLOCK_MS) return
    const timer = setTimeout(() => {
      const crack = new Audio(`${BASE}sound/ice-breaks.mp3`)
      crack.volume = 0.7
      duckFor(crack)
      crack.play().catch(() => {})
    }, UNLOCK_MS - from)
    return () => clearTimeout(timer)
  }, [from])
  return (
    <div className="thaw" style={{ '--from': `${-Math.round(from)}ms` }} aria-hidden="true">
      <IceCastle className="on-painting">
        <svg className="cracks" viewBox="0 0 100 68" preserveAspectRatio="none">{CRACKS.map((d, i) => <path key={d} d={d} pathLength="1" style={{ '--i': i }} />)}</svg>
      </IceCastle>
      <i className="thaw-flash" />
      <span className="ice-shards">{SHARDS.map((s, i) => <i key={i} style={s} />)}</span>
      {children}
    </div>
  )
}
