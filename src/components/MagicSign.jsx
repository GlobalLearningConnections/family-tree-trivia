import { useEffect, useLayoutEffect, useRef } from 'react'

// A sign that belongs to the scene and turns into the question: every letter of what was
// written on it lifts off, swirls and lands as a letter of the question. Any stop can use
// it: give it what the sign says before (`before`), the question, and its own look in CSS.
//   turned  the question is showing (a sign that starts turned doesn't play the trick)
//   answer  shown under the question when it isn't null
export default function MagicSign({ before, kicker, text, answer = null, turned, className = '', children }) {
  const box = useRef(null), words = useRef(null), old = useRef(null)
  const was = useRef(turned)

  // The biggest letters that fit the sign, however long the question is.
  useLayoutEffect(() => {
    const fit = () => {
      const el = words.current
      if (!el) return
      let lo = 14, hi = window.innerWidth * 0.056
      for (let i = 0; i < 9; i++) {
        const mid = (lo + hi) / 2
        el.style.fontSize = `${mid}px`
        if (el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1) lo = mid
        else hi = mid
      }
      el.style.fontSize = `${lo}px`
    }
    fit()
    document.fonts?.ready.then(fit)
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [text, kicker])

  useEffect(() => {
    if (!turned || was.current) return
    was.current = true
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) fly(box.current, old.current, words.current)
  }, [turned])

  return (
    <div className={`magic-sign ${turned ? 'turned' : ''} ${answer != null ? 'answered' : ''} ${className}`}>
      <div className="ms-board" ref={box}>
        <div className="ms-before" ref={old} aria-hidden={turned}>{before}</div>
        <h2 className="ms-words" ref={words} aria-label={`${kicker ? `${kicker} ` : ''}${text}`}>
          {kicker && <span className="ms-kicker" aria-hidden="true"><Letters text={kicker} /></span>}
          <span className="ms-text" aria-hidden="true"><Letters text={text} /></span>
        </h2>
        {answer != null && <p className="ms-answer">{answer}</p>}
      </div>
      {children}
    </div>
  )
}

// Text as separate letters that can fly, still wrapping between words.
export function Letters({ text }) {
  return String(text).split(/\s+/).filter(Boolean).map((w, i) => (
    <span key={i}>{i > 0 && ' '}<span className="ms-word">{Array.from(w).map((c, j) => <span key={j} className="ms-l">{c}</span>)}</span></span>
  ))
}

const LAND = 1300 // how long one letter is in the air
const SPREAD = 900 // from the first letter lifting off to the last
function fly(box, from, to) {
  const k = box.getBoundingClientRect().width / box.offsetWidth || 1 // the camera may be zooming
  const mid = el => { const r = el.getBoundingClientRect(); return { x: (r.left + r.width / 2) / k, y: (r.top + r.height / 2) / k, h: r.height / k } }
  const a = [...from.querySelectorAll('.ms-l')], b = [...to.querySelectorAll('.ms-l')]
  if (!a.length || !b.length) return
  const start = a.map(mid), end = b.map(mid)
  b.forEach((el, i) => {
    const s = start[Math.floor((i * a.length) / b.length)], e = end[i]
    const dx = s.x - e.x, dy = s.y - e.y, size = s.h / e.h, spin = ((i * 47) % 80) - 40
    const lift = -e.h * (0.6 + ((i * 29) % 10) / 9)
    el.animate([
      { transform: `translate(${dx}px, ${dy}px) scale(${size})`, opacity: 0, color: '#FFE9A8', easing: 'ease-out' },
      { transform: `translate(${dx * 0.9}px, ${dy * 0.9 + lift * 0.5}px) scale(${size * 1.15}) rotate(${spin / 2}deg)`, opacity: 1, color: '#FFE9A8', offset: 0.2, easing: 'ease-in-out' },
      { transform: `translate(${dx * 0.3}px, ${dy * 0.3 + lift}px) scale(1.25) rotate(${spin}deg)`, opacity: 1, color: '#FFD04A', offset: 0.65, easing: 'ease-in' },
      { transform: 'none', opacity: 1, color: '#FFF1C4', offset: 0.93 },
      { transform: 'none', opacity: 1 },
    ], { duration: LAND, delay: (i / b.length) * SPREAD, fill: 'backwards' })
  })
  a.forEach((el, i) => el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-30%) scale(1.3)' }], { duration: 320, delay: (i / a.length) * SPREAD, fill: 'both' }))
  for (const el of from.querySelectorAll('.ms-dots')) el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill: 'both' })
}
