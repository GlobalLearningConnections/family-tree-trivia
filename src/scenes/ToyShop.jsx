import { Stage, Prompt, Names, Crew } from './Stage.jsx'

// Snow Globe Memories: the photo is inside the big painted globe in the toy shop window,
// behind snow that thins out stage by stage. The names are wooden toy tags.
export default function ToyShop({ q, reveal, clock, after, crew, picture }) {
  return (
    <Stage q={q} stop="globe" paintings={[['globe-3', true]]} hosted after={after}>
      <div className="toy-globe">{picture}</div>
      <Prompt q={q} clock={clock} max={0.034} className="ribbon" text={reveal ? `It’s ${q.options.find(o => o.id === q.answer)?.label}!` : q.prompt} />
      <Names q={q} reveal={reveal} className="side" />
      <Crew {...crew} />
    </Stage>
  )
}
