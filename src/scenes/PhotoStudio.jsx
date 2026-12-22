import { Stage, Prompt, Names, Crew } from './Stage.jsx'

// Baby, It's Cold Outside: the baby picture hangs in the big gold frame on the gallery wall.
// Babies already guessed stay up in the little frames around it.
const FRAMES = [[67.3, 10.6, 9.4, 22], [81.6, 9.4, 7, 9.6]] // x, y, width, height in % of the set
export default function PhotoStudio({ q, reveal, clock, after, crew, before }) {
  const name = q.options.find(o => o.id === q.answer)?.label
  return (
    <Stage q={q} stop="portraits" paintings={[['portraits-3', true]]} hosted after={after}>
      {FRAMES.map(([x, y, w, h], i) => before[i] && <img key={before[i].id} className="hung" src={before[i].img} alt="" style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` }} />)}
      <div className={`gold-frame ${reveal ? 'revealed' : ''}`} key={q.id}><img src={q.img} alt="" /></div>
      <Prompt q={q} clock={clock} max={0.036} className="brass" text={reveal ? `It’s ${name}!` : q.prompt} />
      <Names q={q} reveal={reveal} className="side" />
      <Crew {...crew} />
    </Stage>
  )
}
