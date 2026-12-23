// How to play, as a story: Conductor Orion tells it at the station, the picture behind him
// changes with it, and each line comes up big with its words lighting up as they're said.
// When it's over the train waits for the host to press Next.
import { memo, useEffect, useRef, useState } from 'react'
import Character from '../components/Character.jsx'
import Orion3d from '../components/Orion3d.jsx'
import { HOSTS } from '../lib/hosts.js'
import { playLine, hushHost, speaker } from '../lib/hostVoice.js'
import { STORY, STORY_ENDS, LINES, storyAt } from '../lib/story.js'
import { watching } from '../lib/watch.js'
import './storytime.css'

const art = name => `${import.meta.env.BASE_URL}art/${name}.jpg`
const PLACES = { station: 'stops/express-2', village: 'village', path: 'stops/express-1', train: 'stops/express-3', mailbox: 'stops/mailbox-1' }
const FOG_ENDS = LINES.findLastIndex(l => l.picture === 'fog') + 2 // it has rolled away by then
const placeOf = picture => (PLACES[picture] ? picture : { fog: 'village', key: 'mailbox', end: 'train' }[picture] ?? 'path')
const LEAD = 4200 // ms before he begins, so he has time to walk on
const TALE = { who: 'express', src: STORY, lines: LINES, ends: STORY_ENDS, lead: LEAD }
const EARLY = 0.05 // seconds a word lights ahead of the voice, so it's never behind

export default function StoryTime({ t, voice }) {
  const { k, said, telling } = useStory(t, voice)
  return <Picture k={k} said={said} telling={telling} />
}

// Drawn again only when a word lights up.
const Picture = memo(function Picture({ k, said, telling }) {
  const line = LINES[k], picture = k < 0 ? 'station' : line?.picture ?? 'end', place = placeOf(picture)
  return (
    <div className={`scene-set storytime is-${picture}`}>
      {Object.entries(PLACES).map(([id, src]) => <div key={id} className={`stage story-place${id === place ? ' on' : ''}`}><img src={art(src)} alt="" /></div>)}
      {k < FOG_ENDS && <div className="story-fog" aria-hidden="true"><i /><i /><i /></div>}
      <div className="story-shade" />
      <div className="story-prop" key={PROP[picture]}>{PROPS[PROP[picture]]?.(picture)}</div>
      <div className="story-orion"><Orion3d walksIn story={telling}><Character who="express" art="orion/orion" className="host-char orion" label={HOSTS.express.name} /></Orion3d></div>
      {line ? (
        <p key={k} className="story-line" style={{ '--len': line.text.length }}>{line.words.map((w, i) => <span key={i} className={i < said - 1 ? 'said' : i === said - 1 ? 'said on' : ''}>{w} </span>)}</p>
      ) : k > 0 && <p className="story-line story-end"><span className="said">All aboard!</span></p>}
    </div>
  )
})

// Which line and word he's at. The captions follow the recording itself, checked on every
// frame. If it can't be heard (the narrator is off, or the sound board cut in) they carry on
// at the same pace. The host's computer can show this beside the real TV, whose voice is the
// one you hear, so that copy follows the TV's.
export function useStory(t, voice, { who, src, lines, ends, lead, keepsTime } = TALE) {
  // A story on the clock is joined where it's got to, by a screen that opens in the middle.
  const [missed] = useState(keepsTime && t > lead + 1500)
  const last = useRef(null), clock = useRef(t - performance.now())
  const [at, setAt] = useState(() => storyAt(null))
  // Where he is right now, for the moving Orion.
  const [telling] = useState(() => () => { const l = last.current; return l && { who, src, seconds: l.s + (clock.current + performance.now() - l.at) / 1000 } })
  useEffect(() => { clock.current = t - performance.now() }, [t])
  useEffect(() => {
    const start = voice && !missed ? setTimeout(() => playLine(who, 'story', src), Math.max(0, lead - t)) : null
    const tv = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('ftt:story')
    let heard = null
    if (tv && watching) tv.onmessage = e => { if (e.data.src === src) heard = { s: e.data.s, at: e.data.at - performance.timeOrigin } }
    // On a timer, because a window with something on top of it stops drawing.
    const sending = tv && !watching && setInterval(() => { const s = speaker(); if (s?.src === src) tv.postMessage({ src, s: s.seconds, at: performance.timeOrigin + performance.now() }) }, 400)
    let id
    const look = () => {
      id = requestAnimationFrame(look)
      const mine = speaker(), ms = performance.now(), at = clock.current + ms
      const now = heard ? { src, seconds: heard.s + (ms - heard.at) / 1000 } : mine
      if (now?.src === src) last.current = { s: now.seconds, at }
      else if (!last.current && at > (voice && !missed ? lead + 6500 : lead)) last.current = { s: missed ? (at - lead) / 1000 : 0, at }
      const l = last.current
      if (!l) return
      const next = storyAt(l.s + (at - l.at) / 1000 + EARLY, lines, ends)
      setAt(o => (o.k === next.k && o.said === next.said ? o : next))
    }
    look()
    return () => { clearTimeout(start); cancelAnimationFrame(id); clearInterval(sending); tv?.close(); hushHost() }
  }, [voice])
  return { ...at, telling }
}

// The thing he's talking about, floating beside him.
const PROP = { scroll: 'scroll', phone: 'phone', lock: 'phone', locked: 'phone', hush: 'phone', key: 'key' }
const PROPS = {
  scroll: () => (
    <svg viewBox="0 0 300 330" aria-hidden="true">
      <path d="M40 40h220v250H40z" fill="#FFF1CF" /><path d="M40 40h220v250H40z" fill="none" stroke="#C99A3C" strokeWidth="3" />
      {[28, 278].map(y => <g key={y}><rect x="18" y={y} width="264" height="24" rx="12" fill="#A3242F" /><circle cx="16" cy={y + 12} r="14" fill="#FFC94A" /><circle cx="284" cy={y + 12} r="14" fill="#FFC94A" /></g>)}
      {[90, 130, 170, 210, 250].map((y, i) => <path key={y} className="story-ink" style={{ '--i': i }} pathLength="1" d={`M66 ${y}q14 -13 28 0t28 0t28 0t28 0t28 0${i % 2 ? '' : 't28 0'}`} />)}
    </svg>
  ),
  phone: picture => (
    <svg className={`is-${picture}`} viewBox="0 0 220 400" aria-hidden="true">
      <rect x="6" y="6" width="208" height="388" rx="34" fill="#1c1030" stroke="#FFC94A" strokeWidth="5" />
      <rect className="screen" x="20" y="22" width="180" height="356" rx="22" />
      <g className="awake">
        {[60, 118, 176].map((y, i) => <g key={y}><rect x="36" y={y} width="148" height="44" rx="14" fill={i === 1 ? '#FFC94A' : '#FFF6E0'} /><circle cx="58" cy={y + 22} r="11" fill="#B0123F" /><rect x="80" y={y + 17} width={[84, 66, 76][i]} height="10" rx="5" fill="#2A1A33" opacity=".55" /></g>)}
        <g className="lock-in"><rect x="36" y="268" width="148" height="62" rx="31" fill="#B0123F" /><g transform="translate(110 296)"><path className="shackle" d="M-13 -4v-11a13 13 0 0 1 26 0v11" fill="none" stroke="#FFE9A8" strokeWidth="6" /><rect x="-19" y="-5" width="38" height="27" rx="6" fill="#FFC94A" /><circle cx="0" cy="8" r="4.5" fill="#7a1a24" /></g></g>
      </g>
      <g className="asleep"><path d="M126 130a62 62 0 1 0 38 88a52 52 0 0 1 -38 -88z" fill="#FFE9A8" /><g fill="#FFE9A8" fontFamily="'Berkshire Swash', serif"><text x="138" y="124" fontSize="40">z</text><text x="162" y="92" fontSize="28">z</text></g></g>
    </svg>
  ),
  key: () => (
    <svg viewBox="0 0 200 90" aria-hidden="true">
      <defs><linearGradient id="story-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFF3B8" /><stop offset=".45" stopColor="#FFC94A" /><stop offset="1" stopColor="#A86A12" /></linearGradient></defs>
      <g fill="none" stroke="url(#story-gold)" strokeWidth="9"><circle cx="34" cy="28" r="15" /><circle cx="20" cy="52" r="13" /><circle cx="48" cy="56" r="13" /></g>
      <g fill="url(#story-gold)" stroke="#8A560E"><rect x="56" y="38" width="128" height="10" rx="4" /><rect x="62" y="33" width="8" height="20" rx="3" /><path d="M150 46h9v22h-9zM166 46h12v28h-12v-8h5v-6h-5z" /></g>
      <circle cx="34" cy="28" r="5" fill="#FF4F8B" />
    </svg>
  ),
}
