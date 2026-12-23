import { useEffect, useRef } from 'react'
import { mouthOf } from '../lib/mouth.js'

const BASE = import.meta.env.BASE_URL

// Shows on `el` which way this character's mouth is right now (lib/mouth.js).
function useMouth(who) {
  const el = useRef(null)
  useEffect(() => {
    const { dataset } = el.current
    const id = setInterval(() => {
      const m = mouthOf(who)
      if (m == null) delete dataset.mouth
      else dataset.mouth = m
    }, 40)
    return () => clearInterval(id)
  }, [who])
  return el
}
const Mouth = ({ art }) => <>
  <img className="mouth half" src={`${BASE}art/${art}-half.png`} alt="" />
  <img className="mouth open" src={`${BASE}art/${art}-open.png`} alt="" />
</>

// A painted character on the TV. The whole painting has a closed mouth, and the open mouths
// are small see-through pictures laid on top, so only the mouth ever changes. It follows
// whatever that character is really saying.
export default function Character({ who, art, label, className }) {
  const el = useMouth(who)
  return (
    <div ref={el} className={className} role="img" aria-label={label}>
      <img src={`${BASE}art/${art}-closed.png`} alt="" />
      <Mouth art={art} />
    </div>
  )
}

// Two characters in one painting, each with their own mouth. pair: [who, art] for each.
export function Pair({ art, pair, label, className }) {
  return (
    <div className={className} role="img" aria-label={label}>
      <img src={`${BASE}art/${art}-closed.png`} alt="" />
      {pair.map(([who, mouth]) => <OneOfTwo key={who} who={who} art={mouth} />)}
    </div>
  )
}
function OneOfTwo({ who, art }) {
  const el = useMouth(who)
  return <div ref={el}><Mouth art={art} /></div>
}
