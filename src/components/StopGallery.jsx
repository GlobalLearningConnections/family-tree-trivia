import { useEffect, useRef, useState } from 'react'

const EVERY = 5000 // how long each picture stays

// A stop's pictures, turning by themselves like a carousel. Round and round: after the last
// picture comes a copy of the first, and then it jumps back without anybody noticing.
export default function StopGallery({ pics, place, children }) {
  const n = pics.length
  const [at, setAt] = useState(0) // 0 to n, where n is the copy of the first
  const [jump, setJump] = useState(false)
  const [playing, setPlaying] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [hover, setHover] = useState(false)
  const from = useRef(null)
  const shown = at % n
  const next = () => setAt(a => Math.min(n, a + 1))
  const prev = () => {
    if (at > 0) return setAt(at - 1)
    setJump(true); setAt(n)
    requestAnimationFrame(() => requestAnimationFrame(() => { setJump(false); setAt(n - 1) }))
  }
  useEffect(() => {
    if (!playing || hover || n < 2) return
    const t = setTimeout(next, EVERY)
    return () => clearTimeout(t)
  }, [at, playing, hover, n]) // eslint-disable-line react-hooks/exhaustive-deps
  // On the copy: once it has slid in, carry on from the real first picture.
  useEffect(() => {
    if (at !== n || jump) return
    const t = setTimeout(() => { setJump(true); setAt(0); requestAnimationFrame(() => requestAnimationFrame(() => setJump(false))) }, 950)
    return () => clearTimeout(t)
  }, [at, n, jump])
  const swipe = e => {
    const dx = e.changedTouches[0].clientX - (from.current ?? 0)
    if (Math.abs(dx) > 40) (dx < 0 ? next : prev)()
  }
  return (
    <div className="gallery" role="group" aria-roledescription="carousel" aria-label={`Pictures of ${place}`}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      onTouchStart={e => { from.current = e.touches[0].clientX }} onTouchEnd={swipe}>
      <div className={`gallery-strip ${jump ? 'jump' : ''}`} style={{ transform: `translateX(${at * -100}%)` }}>
        {[...pics, pics[0]].map((src, k) => (
          <div className="gallery-slide" key={k} aria-hidden={k !== at}>
            <img src={src} alt={`${place}, picture ${(k % n) + 1} of ${n}`} />
          </div>
        ))}
      </div>
      <span className="gallery-snow" aria-hidden="true" />
      {children}
      {n > 1 && <>
        <button type="button" className="gallery-arrow left" onClick={prev} aria-label="Previous picture">‹</button>
        <button type="button" className="gallery-arrow right" onClick={next} aria-label="Next picture">›</button>
        <div className="gallery-dots">
          {pics.map((_, k) => <button type="button" key={k} className={k === shown ? 'on' : ''} onClick={() => setAt(k)} aria-label={`Picture ${k + 1}`} />)}
          <button type="button" className="gallery-hold" onClick={() => setPlaying(!playing)} aria-label={playing ? 'Stop the pictures turning' : 'Let the pictures turn'}>{playing ? '❚❚' : '▶'}</button>
        </div>
      </>}
    </div>
  )
}
