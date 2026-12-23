// The painted phone screen every question sits on: a painting with its character on top, a
// snowy edge, and cranberry red below. Used by the question pages and the family QR code.
import { useEffect, useRef } from 'react'
import { watching } from '../lib/watch.js'
import '../ask.css'

const ART = `${import.meta.env.BASE_URL}art/`
const BULBS = ['pink', 'amber', 'blue', 'green']

export default function AskScreen({ scene, who, name, look = '', top, kicker, title, children, actions }) {
  const h = useRef(null)
  // A new question starts at the top, and is read out by screen readers.
  useEffect(() => { window.scrollTo(0, 0); if (!watching) h.current?.focus({ preventScroll: true }) }, [])
  return (
    <div className="ask-page">
      <main className={`ask ${look}`}>
        <div className="ask-scene">
          <img className="ask-painting" src={`${ART}${scene ? `ask/${scene}` : 'village-phone'}.jpg`} alt="" />
          {who && (typeof who === 'string' ? <img className="ask-who" src={`${ART}ask/${who}.webp`} alt={name} /> : who)}
          <svg className="ask-snow" aria-hidden="true" viewBox="0 0 390 46" preserveAspectRatio="none">
            <path d="M0 22C40 4 78 6 118 18S196 34 238 20S330 0 390 16V46H0Z" fill="#cfd8f2" />
            <path d="M0 27C40 10 78 12 118 23S196 39 238 26S330 7 390 22V46H0Z" fill="#fffaf0" />
            <path d="M0 40C50 28 90 32 130 38S220 46 262 38S340 28 390 36V47H0Z" fill="#7d1523" />
          </svg>
          {top && <div className="ask-top">{top}</div>}
        </div>
        <div className="ask-body">
          {kicker && <p className="ask-label">{kicker}</p>}
          <h1 ref={h} tabIndex={-1}>{title}</h1>
          {children}
        </div>
        {actions && <div className="ask-actions">{actions}</div>}
      </main>
    </div>
  )
}

export function Back({ onClick }) {
  return (
    <button type="button" className="ask-back" aria-label="Back" onClick={onClick}>
      <svg aria-hidden="true" width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M16 5L8 13L16 21" /></svg>
    </button>
  )
}

// One bulb for each question. It lights when that question has an answer.
export function Lights({ lit, at }) {
  const n = lit.filter(Boolean).length
  return (
    <div className="ask-lights" style={{ maxWidth: Math.max(2, lit.length) * 38 }} role="img" aria-label={`${at ? `Question ${at} of ${lit.length}. ` : ''}${n} of ${lit.length} answered`}>
      <svg aria-hidden="true" viewBox="0 0 260 40" preserveAspectRatio="none"><path d="M0 4 Q130 42 260 4" fill="none" stroke="#16382A" strokeWidth="5" /></svg>
      {lit.map((on, i) => {
        const x = (i + 0.5) / lit.length
        return <img key={i} src={`${ART}bulbs/${BULBS[i % 4]}.png`} alt="" className={on ? 'on' : ''} style={{ left: `${x * 100}%`, top: 4 + 76 * x * (1 - x) - 3 }} />
      })}
    </div>
  )
}

export const Row = ({ children, note, photos = [], ...rest }) => (
  <button type="button" className="ask-row" {...rest}>
    <span>{children}{note && <small>{note}</small>}</span>
    {photos.map(src => <img key={src} src={src} alt="" />)}
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M6 3L13 9L6 15" /></svg>
  </button>
)
