import { Stage, Prompt, Names, Crew } from './Stage.jsx'

// Light Up the Town Tree: the question is on a lit-up banner in the square. Every right
// answer lights more of the painted tree in that team's colour, and the last question of the
// round lights the whole square.
const BULBS = Array.from({ length: 8 }, (_, r) => Array.from({ length: 3 + r }, (_, k) => {
  const half = 1.3 + r * 1.42
  return [59.6 - half + (2 * half * k) / (2 + r), 27 + r * 6.6 + (k % 2) * 1.8]
})).flat()

export default function TownSquare({ q, reveal, clock, after, crew, lights, finished }) {
  // Mixed up, so a team's lights are all over the tree and not in one row.
  const at = i => (i * 17) % BULBS.length
  const lit = new Map(lights.slice(0, BULBS.length).map((c, i) => [at(i), c]))
  return (
    <Stage q={q} stop="lightup" paintings={[['lightup-2', true]]} hosted className={finished ? 'all-lit' : ''} after={after}>
      <div className="tree-lights" aria-hidden="true">
        {BULBS.map(([x, y], i) => <i key={i} className={lit.has(i) ? 'on' : ''} style={{ left: `${x}%`, top: `${y}%`, '--c': lit.get(i) ?? '#FFC94A', '--i': i }} />)}
      </div>
      <Prompt q={q} clock={clock} max={0.042} className="banner" />
      <Names q={q} reveal={reveal} className="true-false" />
      <Crew {...crew} />
    </Stage>
  )
}
