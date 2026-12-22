import { useEffect, useRef } from 'react'
import { mouthOf } from '../lib/mouth.js'

const BASE = import.meta.env.BASE_URL

// A painted character on the TV: Pip or the host of a stop. The whole painting has a closed
// mouth, and the open mouths are small see-through pictures laid on top, so only the mouth
// ever changes. It follows whatever that character is really saying (lib/mouth.js).
export default function Character({ who, art, label, className }) {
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
  return (
    <div ref={el} className={className} role="img" aria-label={label}>
      <img src={`${BASE}art/${art}-closed.png`} alt="" />
      <img className="mouth half" src={`${BASE}art/${art}-half.png`} alt="" />
      <img className="mouth open" src={`${BASE}art/${art}-open.png`} alt="" />
    </div>
  )
}
