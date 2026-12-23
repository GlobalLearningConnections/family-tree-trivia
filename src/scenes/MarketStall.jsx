import { Stage, Prompt, Crew, Fit } from './Stage.jsx'

// Yule Never Believe It: three scrolls hang from the market stall, and each one unrolls as
// Barnaby reads it. The fib gets its stamp.
export default function MarketStall({ q, reveal, clock, after, crew, told }) {
  return (
    <Stage q={q} stop="tales" paintings={[['tales-3', true]]} hosted after={after}>
      <Prompt q={q} clock={clock} max={0.034} className="plank" />
      <div className="scrolls-row">
        {q.options.map((o, i) => {
          const fib = o.id === q.answer
          return (
            <div key={o.id} className={`tale-scroll ${i < told || reveal ? 'open' : ''} ${reveal ? (fib ? 'fib' : 'true') : ''}`}>
              <i className="rod" /><span className="letter-seal">{String.fromCharCode(65 + i)}</span>
              <div className="tale-paper"><Fit max={0.03} lit>{o.label}</Fit></div>
              <i className="rod low" />
              {reveal && (fib ? <span className="fib-stamp">FIB!</span> : <span className="tale-true">✓ true</span>)}
            </div>
          )
        })}
      </div>
      <Crew {...crew} />
    </Stage>
  )
}
