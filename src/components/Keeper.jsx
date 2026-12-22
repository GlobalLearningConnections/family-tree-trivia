// A stop's own character on the village map, doing their thing in their own spot.
// Everything moves in silence. Point at them or tap them for their name.
import { KEEPERS, MAP_W, MAP_H } from '../lib/villageMap.js'

const V = 2 // go up by one when a picture in art/map is replaced, or browsers keep the old one
const pct = (n, of) => `${(n / of) * 100}%`
const at = (delay, more) => ({ animationDelay: `${delay}s`, ...more })
const Spark = ({ x, y, r, d }) => (
  <path className="fx-spark" style={at(d)} fill="#fff6cf"
    d={`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}`} />
)

// Drawn on top of each character, measured on their full drawing. Nothing shows while still.
const FX = {
  // Maestro Figgy: notes float up out of his song
  carols: [[330, 0, '#fff0b8'], [400, 1.3, '#ffc94a'], [350, 2.6, '#ff9ecb']].map(([x, d, c]) => (
    <g key={d} transform={`translate(${x} 150)`}>
      <g className="fx-note" style={at(d)} fill={c} stroke="#5a2408" strokeWidth="7" paintOrder="stroke">
        <path d="M22 60V-46Q34-14 62-6Q50-26 34-36V60Z" /><ellipse cx="8" cy="62" rx="27" ry="19" transform="rotate(-20 8 62)" />
      </g>
    </g>
  )),
  // Barnaby: his bell rings out
  tales: <g fill="none" stroke="#ffe08a" strokeWidth="11" strokeLinecap="round">
    {[0, 1, 2].map(i => <path key={i} className="fx-ring" style={at(i * 0.18)}
      d={`M${10 - i * 34} ${95 + i * 12}Q${-22 - i * 34} 40 ${12 - i * 34} ${-10 - i * 12}M${132 + i * 34} ${95 + i * 12}Q${164 + i * 34} 40 ${130 + i * 34} ${-10 - i * 12}`} />)}
  </g>,
  // Miss Peppermint Puff: sweets hop out of her jar
  jar: <>
    {[['#e3263f', 0, -150], ['#2e9e4f', 1.1, -90], ['#e3263f', 2.2, -200]].map(([c, d, dx]) => (
      <g key={d} transform="translate(100 235)">
        <g className="fx-sweet" style={at(d, { '--dx': `${dx}px` })}>
          <circle r="34" fill="#fff8ee" stroke="#5a1626" strokeWidth="6" />
          <path d="M0 0Q4-20-10-30A31 31 0 0 1 14-28Q18-10 0 0Q20 0 29 11A31 31 0 0 1 12 29Q0 20 0 0Q-14 14-27 14A31 31 0 0 1-29-10Q-14-12 0 0" fill={c} />
        </g>
      </g>
    ))}
    <Spark x={60} y={225} r={34} d={0.6} /><Spark x={170} y={210} r={26} d={2} />
  </>,
  // Monsieur Flashbulb: one soft flash, then a long wait
  portraits: <>
    <radialGradient id="fx-flash"><stop offset="0" stopColor="#fff" /><stop offset=".25" stopColor="#fff6d8" stopOpacity=".85" /><stop offset="1" stopColor="#ffe9a8" stopOpacity="0" /></radialGradient>
    <circle className="fx-flash" cx="415" cy="65" r="330" fill="url(#fx-flash)" />
  </>,
  // Professor Flurry: his snow globe glitters and a few flakes escape
  globe: <>
    <Spark x={365} y={90} r={40} d={0} /><Spark x={500} y={120} r={48} d={1} /><Spark x={440} y={50} r={34} d={2} />
    {[[400, 0], [450, 1.2], [490, 2.3]].map(([x, d]) => <circle key={x} className="fx-flake" style={at(d)} cx={x} cy="120" r="13" fill="#fff" />)}
  </>,
  // Pip: the crew list writes itself
  express: <g fill="none" stroke="#7a3b1c" strokeWidth="13" strokeLinecap="round">
    {[0, 1, 2, 3].map(i => <path key={i} className="fx-ink" pathLength="1" style={at(i * 0.7)}
      d={`M${290 + i * 3} ${450 + i * 72}q28-24 56 0t56 0t${i % 2 ? 40 : 60} 0`} />)}
  </g>,
}

export default function Keeper({ stop, i }) {
  const { name, feet: [x, y], tall, art, sings, stand } = KEEPERS[stop.id]
  const src = `${import.meta.env.BASE_URL}art/map/${stop.id}`
  return (
    <button type="button" className={`vmap-keeper ${stop.id}`} aria-label={`${name}, at ${stop.name}`}
      style={{ left: pct(x, MAP_W), top: pct(y - tall, MAP_H), height: pct(tall, MAP_H), aspectRatio: art.join('/'), '--t': `${3.4 + (i % 3) * 0.5}s`, '--d': `${i * -0.9}s` }}>
      {stand
        ? <img className="vmap-stand" src={`${src}-stand.webp`} alt="" draggable={false}
          style={{ height: pct(stand[1], tall), aspectRatio: `${stand[0]}/${stand[1]}`, top: pct(tall - stand[2], tall) }} />
        : <img className="vmap-shade" src={`${src}.webp?v=${V}`} alt="" draggable={false} />}
      <span className="vmap-body">
        <img src={`${src}.webp?v=${V}`} alt="" draggable={false} />
        {sings && <img className="vmap-sing" src={`${src}-sing.webp?v=${V}`} alt="" draggable={false} />}
        <svg viewBox={`0 0 ${art.join(' ')}`} aria-hidden="true">{FX[stop.id]}</svg>
      </span>
      <span className="vmap-name" aria-hidden="true">{name}</span>
    </button>
  )
}
