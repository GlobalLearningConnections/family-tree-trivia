// Father Christmas sweeps in on a gust of sparkling snow whenever he has something to tell
// everybody. Everything else on the TV goes, so there's only him, reading from his book in
// front of the painting the game is in. Then the snow takes him away again. lib/father3d.js
// says when, and which clip fits what he's saying. If the clips aren't here or this computer
// can't play them, the painted one does it.
//
// For a scene of his own: `stays` keeps him here until it's false or this is taken off the page,
// `side` stands him at the left, and `children` go beside him, in front of the painting.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { fatherNow, clipOf, WAIT, clipAddress, packFather, BOOK, TALK, SANTA_TALK, TURNS_AT } from '../lib/father3d.js'
import { clipFile } from '../lib/orion3d.js'
import { screenFor, flatScreenFor } from './Orion3d.jsx'
import Character from './Character.jsx'
import { startGust } from './gust.js'
import { titlePicture, ontoCorners } from './bookTitle.js'
import './father.css'

const LEAVES_MS = 1100 // the snow taking him away (father.css)
const MIX = 240 // ms to blend from one clip into the next
const LONG = 7 // seconds: for a line at least this long, the picture moves in close as he reads

export default function FatherChristmas({ scene, santa = false, busy = false, stays = false, side = false, family, children }) {
  const [visit, setVisit] = useState(null) // { id, scene, santa, going }
  const latest = useRef()
  useEffect(() => { latest.current = { scene, santa, busy, stays } })
  useEffect(() => {
    packFather()
    let here = false, timer = null
    const id = setInterval(() => {
      const is = !!fatherNow(latest.current)
      if (is === here) return
      here = is
      clearTimeout(timer)
      if (here) { const { scene, santa } = latest.current; setVisit({ id: Date.now(), scene, santa }) }
      else { setVisit(v => v && { ...v, going: true }); timer = setTimeout(() => setVisit(null), LEAVES_MS) }
    }, 50)
    return () => { clearInterval(id); clearTimeout(timer) }
  }, [])
  return visit && <Visit key={visit.id} {...visit} stays={stays} side={side} family={family}>{children}</Visit>
}

let flat = false // no WebGL here

function Visit({ scene, santa, going, stays, side, family, children }) {
  const staying = useRef(stays)
  useEffect(() => { staying.current = stays }, [stays])
  const box = useRef(null), figure = useRef(null), deep = useRef(null), plain = useRef(null), snow = useRef(null), title = useRef(null)
  const gust = useRef(null)
  useEffect(() => {
    gust.current = startGust(snow.current)
    return () => gust.current.stop()
  }, [])
  // Set here and never in className: writing that again would wipe on, flat and reads, and he'd
  // flash painted or disappear.
  useLayoutEffect(() => { box.current.classList.toggle('going', !!going); box.current.classList.toggle('aside', side) }, [going, side])
  useEffect(() => { if (going) gust.current.blow() }, [going])
  useEffect(() => {
    const el = box.current, [w, h] = BOOK.size
    const size = c => { c.height = flat ? 540 : h; c.width = Math.round(c.height * w / h) }
    let screen = null
    if (!flat) { size(deep.current); try { screen = screenFor(deep.current) } catch (e) { console.warn('Father Christmas 3D', e) } }
    if (!screen) { flat = true; size(plain.current); screen = flatScreenFor(plain.current) }
    el.classList.toggle('flat', flat)
    const lost = () => { flat = true; size(plain.current); screen = flatScreenFor(plain.current); el.classList.add('flat') }
    deep.current.addEventListener('webglcontextlost', lost)

    let name, id, turned = false, gone = false, now = null, from = null, mixAt = 0 // `now` is the clip on screen, `from` the one he's leaving
    const videos = new Map()
    const videoOf = n => {
      if (!videos.has(n)) {
        const file = clipFile(clipAddress(n))
        if (!file) return null
        const v = document.createElement('video')
        Object.assign(v, { muted: true, playsInline: true, preload: 'auto', loop: [TALK, SANTA_TALK, WAIT].includes(n), src: URL.createObjectURL(file) })
        v.onerror = () => { v.broken = true }
        videos.set(n, v)
      }
      return videos.get(n)
    }
    titlePicture(title.current, family)
    const look = ms => {
      if (gone) return
      id = requestAnimationFrame(look)
      const said = fatherNow({ stays: staying.current })
      // Once he's finished, the clip he's in runs on while the snow takes him.
      if (said) {
        const n = clipOf(said.src, santa)
        if (n !== name) { name = n; el.classList.toggle('reads', el.classList.contains('reads') || (BOOK.clips[n]?.seconds >= LONG && n !== 'northpole' && !staying.current)) }
      }
      if (!figure.current) return
      // A clip that isn't here yet leaves him as he is, or talking in general.
      let is = name
      if (is && (!videoOf(is) || videoOf(is).broken)) is = [santa ? SANTA_TALK : TALK].find(n => videoOf(n) && !videoOf(n).broken) ?? is
      const v = is && videoOf(is)
      if (!v || v.broken) { now = from = null; el.classList.remove('on'); return }
      if (said?.seconds != null || is === WAIT) {
        if (v.paused && !v.ended) v.play().catch(() => {})
        // A clip made for the line keeps his mouth with his voice.
        if (!v.loop && !v.ended && !v.seeking && said?.seconds != null) {
          const off = v.currentTime - said.seconds
          if (Math.abs(off) > 0.4) v.currentTime = Math.min(said.seconds, (v.duration || said.seconds) - 0.05)
          else v.playbackRate = Math.abs(off) > 0.06 ? (off > 0 ? 0.9 : 1.1) : 1
        }
        if (is === 'northpole' && !turned && said?.seconds > TURNS_AT - 0.45) { turned = true; gust.current?.swirl() }
      } else if (said && !v.paused) v.pause()
      // The clip on screen stays there until the next one has a picture to show.
      if (v !== now?.v && v.readyState >= 2 && !v.seeking) { from?.v.pause(); from = now; now = { v, is }; mixAt = ms }
      if (!now || now.v.readyState < 2) return
      const mix = from ? Math.min(1, (ms - mixAt) / MIX) : 1
      if (mix === 1 && from) { from.v.pause(); from = null; now.v.shown = -1 }
      const frameOf = c => Math.floor(c.v.currentTime * 24 + 0.01)
      const frame = frameOf(now)
      if (!from && frame === now.v.shown && el.classList.contains('on')) return
      now.v.shown = frame
      try {
        if (from) screen.load(0, from.v)
        screen.load(1, now.v)
        screen.draw(mix)
      } catch (e) {
        if (flat) { now.v.broken = true; console.warn('Father Christmas 3D', e) } else lost()
        return
      }
      const cornersOf = c => { const at = BOOK.clips[c.is].corners, i = Math.min(frameOf(c), at.length / 8 - 1) * 8; return at.slice(i, i + 8) }
      const k = figure.current.offsetWidth / w, was = from && cornersOf(from)
      const at = cornersOf(now).map((x, i) => (was ? was[i] + (x - was[i]) * mix : x) / 4 * k)
      title.current.style.transform = ontoCorners(title.current.width, title.current.height, at)
      el.classList.add('on')
    }
    id = requestAnimationFrame(look)
    const canvas = deep.current
    return () => {
      gone = true
      cancelAnimationFrame(id)
      canvas.removeEventListener('webglcontextlost', lost)
      for (const v of videos.values()) { v.pause(); URL.revokeObjectURL(v.src); v.removeAttribute('src'); v.load() }
    }
  }, [santa, family])
  return (
    <div className="father-visit" ref={box} role="img" aria-label={`${santa ? 'Santa' : 'Father Christmas'} reads from his book`}>
      <img className="father-scene" src={scene} alt="" />
      <div className="father-close">
        <div className="father-figure" ref={figure} style={{ aspectRatio: BOOK.size.join('/') }}>
          <Character who="father" art={santa ? 'father/santa' : 'father/wizard'} className="father-paint" label="" />
          <canvas className="deep" ref={deep} aria-hidden="true" />
          <canvas className="plain" ref={plain} aria-hidden="true" />
          <canvas className="father-title" ref={title} aria-hidden="true" />
        </div>
      </div>
      {children && <div className="father-beside">{children}</div>}
      <canvas className="father-snow" ref={snow} aria-hidden="true" />
    </div>
  )
}
