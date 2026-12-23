import { Stage, Prompt, Names, Crew } from './Stage.jsx'
import MagicGlobe from './MagicGlobe.jsx'

// Snow Globe Memories: the photo is inside the big painted globe in the toy shop window,
// seen through a clear patch that grows as the snow settles. The question and the names, on wooden toy tags,
// are down the left, so nothing covers the globe or its carved base.
export default function ToyShop({ q, reveal, clock, after, crew, clue }) {
  return (
    <Stage q={q} stop="globe" paintings={[['globe-3', true]]} hosted after={after}>
      <MagicGlobe key={q.id} img={q.img} stage={reveal ? 4 : Math.max(0, clue)} />
      <Prompt q={q} clock={clock} max={0.034} className="ribbon" text={reveal ? `It’s ${q.options.find(o => o.id === q.answer)?.label}!` : q.prompt} />
      <Names q={q} reveal={reveal} className="side" />
      <Crew {...crew} />
    </Stage>
  )
}
