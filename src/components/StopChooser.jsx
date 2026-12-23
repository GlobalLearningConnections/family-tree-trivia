// The host's side of the village map. The winning team picks on their own phones and the TV
// keeps the time (lib/chooseStop.js), so the host only has to watch. They can nudge the team,
// give them longer, or pick for them by tapping a building.
import { STOPS } from '../lib/challenges.js'
import { choiceAt, chooseStop, pickStop, mapClock, moreTime } from '../lib/chooseStop.js'
import { nudge } from '../lib/opening.js'
import { nudgedNow } from './Nudge.jsx'
import { pieceOf, darkArt } from '../lib/villageMap.js'
import './chooser.css'

const WHY = {
  boarded: 'They were first on the train.',
  first: 'They go first.',
  won: 'They won that round.',
  tie: 'It was a tie, so it goes to the tied team furthest back on the train.',
  nobody: 'Nobody scored, so it goes to the team at the back of the train.',
}

export default function StopChooser({ data, now }) {
  const { choices, picked, chooser, final, done } = choiceAt(data)
  const clock = mapClock(data, now)
  const stops = ids => STOPS.filter(s => ids.includes(s.id))
  const go = STOPS.find(s => s.id === picked)
  const nudged = !!chooser && nudgedNow(data, chooser.team.id, now)
  return (
    <div className="chooser">
      {final ? <p>Every other building is dark. Only the Midnight Snowball is left.</p>
        : choices.length === 1 ? <p>Only one building still has its lights on.</p>
        : <p><strong className="chooser-who">{go ? `Next stop: ${go.name}` : `${chooser.team.name} are choosing${clock.open ? `: ${clock.left}` : ''}`}</strong> {WHY[chooser.why]} {go ? 'The train leaves by itself.' : 'They pick on their phones. Tap a building to pick for them.'}</p>}
      {clock.open && <div className="row chooser-help">
        {!go && <button type="button" className="btn" disabled={nudged} onClick={() => nudge(data.game.code, chooser.team.id)}>{nudged ? 'Nudged!' : 'Nudge them'}</button>}
        <button type="button" className="btn ghost" onClick={() => moreTime(data)}>10 more seconds</button>
      </div>}
      <div className="chooser-grid">
        {stops(choices).map(s => (
          <button key={s.id} type="button" aria-pressed={picked === s.id} onClick={() => pickStop(data, s.id)}>
            <i style={pieceOf(s.id)} /><strong>{s.name}</strong><span>{s.place}</span>
          </button>
        ))}
      </div>
      {!final && done.length > 0 && <div className="chooser-done" aria-label="Already played">{stops(done).map(s => <span key={s.id}><img src={darkArt(s.id)} alt="" />{s.name}</span>)}</div>}
      {/* If the TV ever stops keeping time, this still moves the night along. */}
      {go && <button type="button" className="btn gold chooser-go" onClick={() => chooseStop(data, picked)}>Go there now</button>}
    </div>
  )
}
