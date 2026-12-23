import { useEffect, useRef, useState } from 'react'
import { followVoices, useCaption, useLit, useSaid, pieces } from '../lib/captions.js'
import './captions.css'

const HOLD_MS = 700 // a finished line stays this long, so it doesn't blink between two recordings
const wordClass = (i, said) => (i < said - 1 ? 'said' : i === said - 1 ? 'said on' : '')

// What the character is saying, a few words at a time, lighting up as they're said. `side`
// keeps it above the character, for a question; otherwise it runs along the bottom.
export default function Captions({ side, hides }) {
  useEffect(() => followVoices(), [])
  const now = useCaption()
  const [held, setHeld] = useState(null)
  const last = useRef(null)
  const fits = now && !now.shown && !hides?.(now) ? now : null
  if (fits) last.current = fits
  const quiet = !now
  useEffect(() => {
    if (!quiet || !last.current) return
    setHeld(last.current)
    last.current = null
    const t = setTimeout(() => setHeld(null), HOLD_MS)
    return () => clearTimeout(t)
  }, [quiet])
  const c = fits ?? (quiet ? held ?? last.current : null)
  if (!c) return null
  const said = fits ? c.said : c.words.length
  const list = pieces(c.words, side ? 40 : 46)
  const k = Math.max(0, list.findLastIndex(p => p.from < said)), piece = list[k]
  return (
    <div className={`caption ${side ? 'side' : 'wide'}`} aria-live="off">
      <p key={`${c.id}|${k}`}>{piece.words.map((w, i) => <span key={i} className={wordClass(piece.from + i, said)}>{w} </span>)}</p>
    </div>
  )
}

// Words written on the set. While they're read out they light up where they are.
export function Lit({ text }) {
  const { words, lit } = useLit(text)
  return <span className="lit">{words.map((w, i) => <span key={i} className={lit && i >= lit.from && i < lit.to ? 'read' : ''}>{w}{i < words.length - 1 && ' '}</span>)}</span>
}
// A line that's on the screen because it's being said.
export function Said({ text }) {
  const { words, said } = useSaid(text)
  return words.map((w, i) => <span key={i} className={wordClass(i, said)}>{w} </span>)
}
