import { useEffect, useRef } from 'react'
import { mouthOf } from '../lib/mouth.js'
import { usePuppet } from '../lib/puppets.js'
import './puppet.css'

const BASE = import.meta.env.BASE_URL

// Shows on `el` which way this character's mouth is right now (lib/mouth.js).
function useMouth(who) {
  const el = useRef(null)
  useEffect(() => {
    const { dataset } = el.current
    const id = setInterval(() => {
      const m = mouthOf(who)
      if (m == null) delete dataset.mouth
      else dataset.mouth = m
    }, 40)
    return () => clearInterval(id)
  }, [who])
  return el
}
const Mouth = ({ art }) => <>
  <img className="mouth half" src={`${BASE}art/${art}-half.png`} alt="" />
  <img className="mouth open" src={`${BASE}art/${art}-open.png`} alt="" />
</>

// A painted character on the TV. The whole painting has a closed mouth, and the open mouths
// are small see-through pictures laid on top, so only the mouth ever changes. It follows
// whatever that character is really saying.
export default function Character({ who, art, label, className }) {
  const el = useMouth(who)
  const puppet = usePuppet(art)
  return (
    <div ref={el} className={className} role="img" aria-label={label}>
      {puppet ? <Puppet {...puppet} /> : <>
        <img src={`${BASE}art/${art}-closed.png`} alt="" />
        <Mouth art={art} />
      </>}
    </div>
  )
}

// Two characters in one painting, each with their own mouth. pair: [who, art] for each.
export function Pair({ art, pair, label, className }) {
  const puppet = usePuppet(art)
  if (puppet) return <div className={className} role="img" aria-label={label}><Puppet {...puppet} /></div>
  return (
    <div className={className} role="img" aria-label={label}>
      <img src={`${BASE}art/${art}-closed.png`} alt="" />
      {pair.map(([who, mouth]) => <OneOfTwo key={who} who={who} art={mouth} />)}
    </div>
  )
}
function OneOfTwo({ who, art }) {
  const el = useMouth(who)
  return <div ref={el}><Mouth art={art} /></div>
}

// The same character facing the front, cut into parts that move by themselves: they blink,
// glance round the room, nod, tilt their head and wave (puppet.css). Shown once every part
// has loaded; until then, and if one is missing, it's the painting above.
const box = ([left, top, width, height]) => ({ left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` })
function Puppet({ name, src, parts, faces, turn }) {
  return (
    <div className={`puppet of-${name}`} style={{ '--late': `${turn * -2.7}s`, '--round': `${13 + (turn % 4)}s`, '--blink': `${4.3 + (turn % 5) * 0.4}s` }}>
      {parts.map(p => {
        const face = faces.find(f => f.part === p.id)
        const Part = p.who || face?.who ? Speaking : 'div'
        if (!p.at) return <img key={p.id} src={src(p.id)} style={box(p.box)} alt="" />
        return (
          <Part key={p.id} {...(Part === Speaking && { who: p.who ?? face.who })} className={face ? 'p-head' : 'p-limb'} style={{ transformOrigin: `${p.at[0]}% ${p.at[1]}%`, '--sway': `${p.sway ?? 0}deg` }}>
            <div className={face ? 'p-nod' : 'p-wave'} style={{ transformOrigin: `${p.at[0]}% ${p.at[1]}%` }}>
              {face && <Eyes face={face} src={src} />}
              <img src={src(p.id)} style={box(p.box)} alt="" />
              {face && ['lids', 'half', 'open'].map(k => <img key={k} className={k === 'lids' ? 'p-lids' : `mouth ${k}`} src={src(k, face.who)} style={box(face[k])} alt="" />)}
            </div>
          </Part>
        )
      })}
    </div>
  )
}
const Eyes = ({ face, src }) => <>
  <img src={src('white', face.who)} style={box(face.white)} alt="" />
  <img className="p-iris" src={src('iris', face.who)} style={{ ...box(face.iris), '--look': `${(face.look / face.iris[2]) * 100}%` }} alt="" />
</>
// One of two characters in the same picture.
function Speaking({ who, ...rest }) {
  return <div ref={useMouth(who)} {...rest} />
}
