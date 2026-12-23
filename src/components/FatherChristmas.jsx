// Father Christmas sweeps in on a gust of sparkling snow whenever he has something to tell
// everybody. Everything else on the TV goes, so there's only him, reading from his book in
// front of the painting the game is in. Then the snow takes him away again. lib/father3d.js
// says when, and which clip fits what he's saying. If the clips aren't here or this computer
// can't play them, the painted one does it.
//
// For a scene of his own: `stays` keeps him here until it's false or this is taken off the page,
// `side` stands him at the left, and `children` go beside him, in front of the painting.
import { useEffect, useRef, useState } from 'react'
import { fatherNow, clipOf, WAIT, clipAddress, packFather, BOOK, TALK, SANTA_TALK, TURNS_AT } from '../lib/father3d.js'
import { clipFile } from '../lib/orion3d.js'
import { screenFor, flatScreenFor } from './Orion3d.jsx'
import Character from './Character.jsx'
import { startGust } from './gust.js'
import { titlePicture, ontoCorners } from './bookTitle.js'
import './father.css'

const LEAVES_MS = 1100 // the snow taking him away (father.css)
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

    let name, id, turned = false, gone = false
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
    const look = () => {
      if (gone) return
      id = requestAnimationFrame(look)
      const now = fatherNow({ stays: staying.current })
      // Once he's finished, the clip he's in runs on while the snow takes him.
      if (now) {
        const n = clipOf(now.src, santa)
        if (n !== name) { videos.get(name)?.pause(); name = n; el.classList.toggle('reads', el.classList.contains('reads') || (BOOK.clips[n]?.seconds >= LONG && n !== 'northpole' && !staying.current)) }
      }
      if (!figure.current) return
      const v = name && videoOf(name)
      if (!v || v.broken) { el.classList.remove('on'); return }
      if (now?.seconds != null || name === WAIT) {
        if (v.paused && !v.ended) v.play().catch(() => {})
        // A clip made for the line keeps his mouth with his voice.
        if (!v.loop && !v.ended && !v.seeking) {
          const off = v.currentTime - now.seconds
          if (Math.abs(off) > 0.4) v.currentTime = now.seconds
          else v.playbackRate = Math.abs(off) > 0.06 ? (off > 0 ? 0.9 : 1.1) : 1
        }
        if (name === 'northpole' && !turned && now.seconds > TURNS_AT - 0.45) { turned = true; gust.current?.swirl() }
      } else if (now && !v.paused) v.pause()
      if (v.readyState < 2) return
      const frame = Math.floor(v.currentTime * 24 + 0.01)
      if (frame === v.shown && el.classList.contains('on')) return
      v.shown = frame
      try {
        screen.load(1, v)
        screen.draw(1)
      } catch (e) {
        if (flat) { v.broken = true; console.warn('Father Christmas 3D', e) } else lost()
        return
      }
      const at = BOOK.clips[name]?.corners, i = Math.min(frame, at.length / 8 - 1) * 8
      const f = figure.current, k = f.offsetWidth / w
      title.current.style.transform = ontoCorners(title.current.width, title.current.height, at.slice(i, i + 8).map(x => x / 4 * k))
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
    <div className={`father-visit${going ? ' going' : ''}${side ? ' aside' : ''}`} ref={box} role="img" aria-label={`${santa ? 'Santa' : 'Father Christmas'} reads from his book`}>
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
