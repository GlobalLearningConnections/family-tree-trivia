import { useRef } from 'react'
import { useFit } from '../lib/useFit.js'
import { teamArt } from '../lib/challenges.js'
import { Lit } from '../components/Captions.jsx'
import Safely from '../components/Safely.jsx'
import Entrance, { useEntrance } from './Entrance.jsx'
import './scenes.css'

// The parts every scene is made of. A scene is a painting with the question built into it.
// The painting always fills the screen, and everything placed on it is measured in % of the
// painting (or --u, a hundredth of its width), so a prop stays on the thing it belongs to.
const picture = name => `${import.meta.env.BASE_URL}art/stops/${name}.jpg`

// `paintings` are laid on top of each other: [name, showing]. One melts into the next.
export function Stage({ q, stop, paintings, hosted, className = '', children, after }) {
  return (
    <div className={`scene-set fits set-${stop} ${hosted ? 'hosted' : ''} ${className}`}>
      <img className="stage-sides" src={picture(paintings.find(([, on]) => on)[0])} alt="" />
      <div className="stage">
        <div className="stage-paint">{paintings.map(([name, on]) => <img key={name} src={picture(name)} alt="" style={{ opacity: on ? 1 : 0 }} />)}</div>
        {children}
        {q.remembering && <p className="in-memory">✦ In loving memory of {q.remembering.join(' and ')} ✦</p>}
      </div>
      {after}
    </div>
  )
}

// Words that fill the prop they're written on, as big as they'll go. `lit`: they light up while
// they're being read out.
export function Fit({ max = 0.045, className = '', children, deps = [], lit, as: Tag = 'div' }) {
  const ref = useRef(null)
  useFit(ref, max, [typeof children === 'string' ? children : '', ...deps])
  return <Tag ref={ref} className={`fit ${className}`}>{lit ? <Lit text={children} /> : children}</Tag>
}

// The question itself, on whatever the scene writes it on.
export function Prompt({ q, clock, max, text = q.prompt, className = '' }) {
  return (
    <div className={`prompt-prop ${className}`} style={className === 'plank' ? { backgroundImage: `url(${import.meta.env.BASE_URL}art/set/snowy-plank.webp)` } : undefined}>
      <Fit as="h2" max={max} lit>{text}</Fit>
      {clock}
    </div>
  )
}

// The names to choose from, lettered like the phones.
export function Names({ q, reveal, className = '', children }) {
  return (
    <div className={`names ${className} n${q.options.length}`}>
      {q.options.map((o, i) => {
        const right = reveal && o.id === q.answer
        return (
          <div key={o.id} className={`name-prop ${right ? 'right' : reveal ? 'wrong' : ''}`} style={{ '--i': i }}>
            <span className="letter-seal">{String.fromCharCode(65 + i)}</span>
            <Fit max={0.027} className="name-words">{o.label}</Fit>
            {children}
          </div>
        )
      })}
    </div>
  )
}

// Every team is an ornament with its mascot inside. It's dark until they have an answer,
// lights up when they lock in, and shows what they won.
export function Crew({ teams, answers, points, reveal, game }) {
  const n = teams.length, many = n > 5
  return (
    <div className={`crew ${many ? 'many' : ''}`} style={{ '--n': n }}>
      {teams.map((t, i) => {
        const a = answers[t.id], locked = !!a?.locked, has = a?.value !== undefined && a?.value !== ''
        const name = t.name.replace(/^The /, ''), long = name.length > 18
        const p = points?.[t.id] ?? 0
        return (
          <div key={t.id} className={`crew-one ${locked ? 'locked' : has ? 'thinking' : ''} ${reveal ? 'told' : ''} ${reveal && p > 0 ? 'won' : ''}`} style={{ '--team': t.colour, '--i': i }}
            role="img" aria-label={`${t.name}: ${reveal ? (p > 0 ? 'got it' : 'not this time') : locked ? 'locked in' : has ? 'thinking' : 'no answer yet'}`}>
            <div className="ball">
              <i className="ball-cap" />
              <img src={teamArt(t, game)} alt="" />
              <i className="ball-shine" />
              {locked && !reveal && <b className="ball-badge">✓</b>}
              {reveal && p !== 0 && <b className={`ball-badge ${p > 0 ? '' : 'lost'}`}>{p > 0 ? '★' : '✗'}</b>}
            </div>
            <span className={`crew-name ${long ? 'wordy' : ''}`} style={{ '--long': long ? Math.ceil(name.length * 0.62) : name.length }}>{name}</span>
          </div>
        )
      })}
    </div>
  )
}

// Rolling up to a stop: the painting of the outside, its name, then through its
// doors (Entrance.jsx) into the set, while its character explains the round.
export function Arrive({ stop, set, note }) {
  const opens = useEntrance(stop.id)
  return (
    <div className={`scene-set set-${stop.id} arrive ${opens ? 'opens' : ''}`}>
      <div className="stage"><div className="stage-paint"><img src={picture(set)} alt="" /></div></div>
      <div className="stage arrive-outside"><img src={picture(`${stop.id}-1`)} alt="" /></div>
      {opens && <Safely instead={null}><Entrance id={stop.id} /></Safely>}
      <div className="arrive-title"><span>Next stop: {stop.place}</span><strong>{stop.name}</strong></div>
      <p className="arrive-rules">{stop.what}{note}</p>
    </div>
  )
}
