import { useEffect } from 'react'
import { Said } from '../components/Captions.jsx'
import Character from '../components/Character.jsx'
import { hostSay, hushHost } from '../lib/hostVoice.js'
import { WADDLE_MS } from '../lib/goose.js'
import './goose.css'

// Silly Goose waddles in over the stop's painting when somebody has shouted out the answer.
export default function Goose({ line }) {
  useEffect(() => {
    hushHost()
    const t = setTimeout(() => hostSay('goose', line, 'now'), WADDLE_MS)
    return () => { clearTimeout(t); hushHost() }
  }, [line])
  return (
    <div className="goose-scene">
      <div className="goose-feathers" aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ left: `${(i * 37 + 5) % 100}%`, animationDelay: `${(i * 0.47) % 3}s`, animationDuration: `${4 + (i % 4)}s`, scale: String(0.7 + (i % 3) * 0.25) }} />)}</div>
      <div className="goose-words">
        <p className="goose-bubble"><Said text={line} /></p>
        <p className="goose-tag">No points for that one</p>
      </div>
      <div className="goose-walk"><Character who="goose" art="goose/goose" className="host-char goose" label="Silly Goose" /></div>
    </div>
  )
}
