import { useLit } from '../lib/captions.js'
import { Stage, Prompt, Names, Crew, Fit } from './Stage.jsx'

// Unsigned Letters: a letter unfolds over the Post Office counter and its words write
// themselves. The names are envelopes, and the letter signs itself at the end.
export default function PostOffice({ q, reveal, clock, after, crew }) {
  const { words, lit } = useLit(q.quote)
  return (
    <Stage q={q} stop="letters" paintings={[['letters-3', true]]} hosted after={after}>
      <div className="mail-letter" key={q.id}>
        <Prompt q={q} clock={clock} max={0.032} />
        <Fit max={0.044} className="mail-words" deps={[q.id]}>{words.map((w, i) => <span key={i} className={lit && i >= lit.from && i < lit.to ? 'read' : ''} style={{ '--at': `${1.5 + Math.min(4, words.length * 0.16) * (i / words.length)}s` }}>{w} </span>)}</Fit>
        <p className={`mail-signed ${reveal ? 'on' : ''}`}>{reveal ? `Love, ${q.options.find(o => o.id === q.answer)?.label}` : 'Love, ?'}</p>
      </div>
      <Names q={q} reveal={reveal} className="envelopes" />
      <Crew {...crew} />
    </Stage>
  )
}
