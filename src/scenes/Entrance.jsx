import { useEffect, useState } from 'react'
import { ENTRANCES, entranceArt } from '../lib/entrances.js'
import { duckFor } from '../lib/voice.js'
import './entrance.css'

const BASE = import.meta.env.BASE_URL
const BELL_AT = 1900 // as the doors start to open (entrance.css)
const LATE_MS = 700 // pictures slower than this are left out, and the stop just melts into its set

// Pictures are fetched and unpacked before they're needed, so the doors never stutter or
// open with a piece missing. They're let go when the stop is over.
const loading = new Map(), ready = new Set()
export function loadEntrance(id) {
  if (!ENTRANCES[id]) return Promise.resolve(false)
  if (!loading.has(id)) loading.set(id, Promise.all(entranceArt(id).map(src => {
    const img = new Image()
    img.src = BASE + src
    return img.decode()
  })).then(() => { ready.add(id); return true }, () => { loading.delete(id); return false }))
  return loading.get(id)
}

export function useEntrance(id) {
  const [opens, setOpens] = useState(() => ready.has(id))
  useEffect(() => {
    let on = true
    const from = Date.now()
    loadEntrance(id).then(ok => { if (on && ok && Date.now() - from < LATE_MS) setOpens(true) })
    return () => { on = false }
  }, [id])
  return opens
}

// The doors swing open, the curtains draw back or the branches part, and we go through.
export default function Entrance({ id }) {
  const { opens, box, mid, bell } = ENTRANCES[id]
  useEffect(() => {
    if (!bell) return
    const timer = setTimeout(() => {
      const ring = new Audio(`${BASE}sound/shop-bell.mp3`)
      ring.volume = 0.4
      duckFor(ring)
      ring.play().catch(() => {})
    }, BELL_AT)
    return () => clearTimeout(timer)
  }, [bell])
  if (opens === 'branches') return (
    <div className="stage entrance branches" aria-hidden="true">
      {['left', 'right'].map(side => <div key={side} className={`bough ${side}`}><img src={`${BASE}art/entrances/${id}-bough.webp`} alt="" /></div>)}
    </div>
  )
  const [left, top, width, height] = box
  return (
    <div className={`stage entrance ${opens}`} style={{ '--at': `${left + width / 2}% ${top + height / 2}%` }} aria-hidden="true">
      <div className="way-in" style={{ left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` }}>
        <i className="way-glow" />
        <img className="leaf left" src={`${BASE}art/entrances/${id}-left.webp`} alt="" style={{ width: `${mid + .1}%` }} />
        <img className="leaf right" src={`${BASE}art/entrances/${id}-right.webp`} alt="" style={{ width: `${100 - mid + .1}%` }} />
      </div>
      <img className="way-wall" src={`${BASE}art/entrances/${id}-wall.webp`} alt="" />
    </div>
  )
}
