import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { bellAt, lineAt, wordsOf, wordTimes } from '../lib/singTime.js'

// Sing-along lyrics in time with the music. The words of the line being sung light
// up one by one while a jingle bell hops from word to word. The team's line stays up
// (big, with "Your turn!") unless the game master chose to hide it for a harder game.
const COLOURS = ['#E0157F', '#D9780F', '#1584C4', '#1E9E55']

function Bell() {
  return (
    <svg className="k-bell" viewBox="0 0 40 44" aria-hidden="true">
      <defs><radialGradient id="kbg" cx="35%" cy="35%" r="70%"><stop offset="0" stopColor="#FFF6C8" /><stop offset=".45" stopColor="#F5C542" /><stop offset="1" stopColor="#A86E0B" /></radialGradient></defs>
      <rect x="17" y="1" width="6" height="7" rx="3" fill="none" stroke="#A86E0B" strokeWidth="2.5" />
      <circle cx="20" cy="25" r="17" fill="url(#kbg)" stroke="#7A4E06" strokeWidth="1.5" />
      <path d="M8 27 Q20 31 32 27" stroke="#5B3A05" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <circle cx="20" cy="34" r="2.6" fill="#5B3A05" />
    </svg>
  )
}

// The bell and the words are moved straight on the page at every screen refresh, not
// through React, so they stay smooth and on time however busy the rest of the TV is.
function Line({ lines, k, getPos, cls, colour }) {
  const box = useRef(null), bell = useRef(null)
  const ws = wordsOf(lines[k])
  useLayoutEffect(() => {
    const ts = wordTimes(lines, k), els = [...box.current.querySelectorAll('.k-word')]
    let id, lit = null
    const spot = i => ({ x: els[i].offsetLeft + els[i].offsetWidth / 2, y: els[i].offsetTop })
    const draw = () => {
      id = requestAnimationFrame(draw)
      const pos = getPos()
      if (pos == null || !els.length) return
      const { w, from, to, f } = bellAt(ts, pos)
      if (w !== lit) { lit = w; els.forEach((el, i) => { el.className = `k-word${i < w ? ' sung' : i === w ? ' on' : ''}` }) }
      const b = spot(to), a = from < 0 ? b : spot(from)
      const up = from === to ? 0 : Math.sin(Math.PI * (from < 0 ? 0.5 + f / 2 : f)) * els[to].offsetHeight * 0.3
      bell.current.style.transform = `translate3d(${a.x + (b.x - a.x) * f}px, ${a.y + (b.y - a.y) * f - up}px, 0)`
      bell.current.style.opacity = from < 0 ? Math.min(1, f * 3) : 1
    }
    draw()
    return () => cancelAnimationFrame(id)
  }, [lines, k, getPos])
  return (
    <div ref={box} className={`k-line ${cls}`} style={{ '--k-col': colour }}>
      <span ref={bell} className="k-bell-wrap" style={{ opacity: 0 }}><Bell /></span>
      {ws.map((x, i) => <span key={i} className="k-word">{x}</span>)}
    </div>
  )
}

export default function Karaoke({ rec, getPos, answer = false, big = false, hide = false }) {
  const { lines, sing } = rec
  // Only a new line redraws this; the words and the bell move by themselves (Line).
  const [k, setK] = useState(-1)
  useEffect(() => {
    if (answer) return
    let id
    const look = () => { id = requestAnimationFrame(look); const p = getPos(); setK(p == null ? -1 : lineAt(lines, p)) }
    look()
    return () => cancelAnimationFrame(id)
  }, [lines, getPos, answer])
  if (answer) return (
    <div className={`karaoke${big ? ' big' : ''}`}>
      {lines[sing - 1] && <div className="k-line past">{lines[sing - 1].text}</div>}
      <div className="k-line answer">{lines[sing].text}</div>
    </div>
  )
  const turn = k >= sing
  const col = COLOURS[Math.max(0, k) % COLOURS.length]
  if (turn && hide) return <div className={`karaoke${big ? ' big' : ''}`}><div className="k-line turn">🎤 Your turn!</div></div>
  return (
    <div className={`karaoke sing-along${big ? ' big' : ''}`}>
      {k - 1 >= 0 && k !== sing && <div className="k-line past">{lines[k - 1].text}</div>}
      {turn && k === sing && <div className="k-turn-tag">🎤 Your turn, sing it!</div>}
      {k >= 0 ? <Line key={k} lines={lines} k={k} getPos={getPos} cls={k === sing ? 'now team' : 'now'} colour={col} /> : <div className="k-line soon">♪ ♪ ♪</div>}
      {k + 1 < lines.length && k + 1 <= sing && (hide && k + 1 === sing
        ? <div className="k-line next mystery-next">♪ ? ? ? ♪</div>
        : <div className={`k-line next${k + 1 === sing ? ' team-next' : ''}`}>{k + 1 === sing ? '🎤 ' : ''}{lines[k + 1].text}</div>)}
    </div>
  )
}
