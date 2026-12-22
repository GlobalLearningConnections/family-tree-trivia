import { useRef, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { STOPS } from '../lib/challenges.js'
import { stopPictures, stationTrack } from '../lib/stopArt.js'
import { updateGame } from '../lib/store.js'
import { TEAM_NAMES } from '../lib/challenges.js'
import { TEAM_COLOURS } from '../lib/teams.js'
import MagicTrain from './MagicTrain.jsx'

// What the family sends in for each stop, in plain words.
const ASKS = {
  letter: 'Each person sends an Unsigned Letter: a funny story or a quote only they would say.',
  tale: 'Each person sends two true things and one tall tale about themselves.',
  number: 'Each person sends a question about themselves with a number answer.',
  babyPhoto: 'Each person adds a baby photo to their profile.',
  recipe: 'Each person sends clues about themselves, from hardest to easiest.',
  memory: 'Each person sends a family photo and what it shows.',
  favourites: 'Each person fills in their favourite Christmas song, movie, food and tradition.',
}

// One stop's page: a gallery of paintings of the train rolling up, then what happens there.
export default function StopPage({ data }) {
  const { stop } = useParams()
  const { game } = data
  const i = STOPS.findIndex(s => s.id === stop)
  const s = STOPS[i]
  const pics = stopPictures(stop)
  const strip = useRef(null)
  const [at, setAt] = useState(0)
  const [cars, setCars] = useState(8)
  if (!s) return <div className="paper">That stop wasn't found. <Link to=".." relative="path">Back to Village stops</Link></div>
  const stops = game.settings.stops
  const st = stops[s.id] ?? { on: true, count: 0 }
  const set = patch => updateGame(game.code, { settings: { stops: { ...stops, [s.id]: { ...st, ...patch } } } })
  const go = n => {
    const el = strip.current
    if (!el) return
    const k = Math.max(0, Math.min(pics.length - 1, n))
    el.scrollTo({ left: k * el.clientWidth, behavior: 'smooth' })
    setAt(k)
  }
  const prev = STOPS[i - 1], next = STOPS[i + 1]
  return (
    <div className="stop-page">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <Link className="btn ghost small light" to=".." relative="path">← All stops</Link>
        <span className="row" style={{ gap: 6 }}>
          {prev && <Link className="btn ghost small light" to={`../${prev.id}`} relative="path">← {prev.name}</Link>}
          {next && <Link className="btn ghost small light" to={`../${next.id}`} relative="path">{next.name} →</Link>}
        </span>
      </div>
      <div className="gallery">
        <div className="gallery-strip" ref={strip} onScroll={e => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
          {pics.map((src, k) => (
            <div className="gallery-slide" key={src}>
              <img src={src} alt={`${s.place}, picture ${k + 1} of ${pics.length}`} />
            </div>
          ))}
        </div>
        <span className="gallery-snow" aria-hidden="true" />
        {pics.length > 1 && (
          <>
            <button type="button" className="gallery-arrow left" onClick={() => go(at - 1)} disabled={at === 0} aria-label="Previous picture">‹</button>
            <button type="button" className="gallery-arrow right" onClick={() => go(at + 1)} disabled={at === pics.length - 1} aria-label="Next picture">›</button>
            <div className="gallery-dots">{pics.map((_, k) => <button type="button" key={k} className={k === at ? 'on' : ''} onClick={() => go(k)} aria-label={`Picture ${k + 1}`} />)}</div>
          </>
        )}
        <div className="gallery-caption">
          <span className="small stop-place" style={{ color: '#FFE7A8' }}>Stop {i + 1} · {s.place}</span>
          <h2>{s.name}</h2>
        </div>
      </div>
      <div className="paper stop-about">
        {s.type && <div className="badge" style={{ marginBottom: 8 }}>{s.type}</div>}
        <p style={{ fontSize: 20 }}>{s.what}</p>
        {s.asks && ASKS[s.asks] && <p><strong>What the family sends in:</strong> {ASKS[s.asks]}</p>}
        {s.asks === null && <p><strong>What the family sends in:</strong> nothing. The game makes these questions from ages, profiles and favourites.</p>}
        {s.defaultCount ? (
          <div className="row stop-line-ctl" style={{ marginTop: 8 }}>
            <label className="toggle"><input type="checkbox" checked={st.on} onChange={e => set({ on: e.target.checked })} /> Include this stop tonight</label>
            <label className="toggle">Questions <input style={{ width: 70 }} type="number" min="1" max="15" value={st.count} disabled={!st.on} onChange={e => set({ count: e.target.value })} /></label>
          </div>
        ) : <p className="small muted">Always part of the story.</p>}
      </div>
      {s.id === 'express' && (() => {
        const real = data.teams?.length ? data.teams : null
        const shown = real ?? Array.from({ length: cars }, (_, k) => ({ id: 's' + k, name: TEAM_NAMES[k % TEAM_NAMES.length], colour: TEAM_COLOURS[k % TEAM_COLOURS.length] }))
        return (
          <div className="paper train-preview">
            <div className="row" style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
              <h3 style={{ margin: 0 }}>Your magical train</h3>
              {real
                ? <span className="small muted">{real.length} cars, one for each team</span>
                : <label className="toggle">Teams <input type="range" min="4" max="10" value={cars} onChange={e => setCars(Number(e.target.value))} aria-label="Number of teams" /> <strong>{cars}</strong></label>}
            </div>
            <p className="small muted">One car per team. After every round the train reshuffles: the leading team rides right behind the engine as the Conductor, and last place rides at the back as the Caboose.{real ? '' : ' These are example team names until you make teams.'}</p>
            <div className="station-scene" style={{ backgroundImage: `url(${stationTrack()})` }}>
              <span className="gallery-snow" aria-hidden="true" />
              <div className="station-train"><MagicTrain key={shown.length} teams={shown} rails={false} game={data.game} /></div>
            </div>
          </div>
        )
      })()}
    </div>
  )
}
