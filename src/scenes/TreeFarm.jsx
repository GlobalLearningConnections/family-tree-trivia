import { Stage, Prompt, Crew, Fit } from './Stage.jsx'

// The Perfect Tree: the four names hang on the four painted trees. On the reveal the trees
// light up and each name glides to its own tree, with the first one on the tallest.
const BARE = [[29.3, 63], [42.3, 58], [56, 51], [73, 41]] // where a name hangs, smallest tree first
const LIT = [[24.5, 63], [40.2, 58], [57.2, 51], [77, 41]]
export default function TreeFarm({ q, reveal, clock, after, crew }) {
  const answer = q.answer
  return (
    <Stage q={q} stop="trim" paintings={[['trim-2', true], ['trim-3', reveal]]} hosted after={after}>
      <Prompt q={q} clock={clock} max={0.034} className="plank" />
      {q.options.map((o, i) => {
        const rank = answer.indexOf(o.id), n = answer.length
        const [x, y] = reveal ? LIT[n - 1 - rank] : BARE[i]
        return (
          <div key={o.id} className={`tree-name ${reveal ? 'placed' : ''}`} style={{ left: `${x}%`, top: `${y}%`, '--i': reveal ? rank : i, '--col': ['#FF1FA8', '#FFB23A', '#22D3F5', '#2EE08A'][i % 4] }}>
            {reveal && <b>{rank + 1}</b>}
            <Fit max={0.027} lit>{o.label}</Fit>
          </div>
        )
      })}
      <Crew {...crew} />
    </Stage>
  )
}
