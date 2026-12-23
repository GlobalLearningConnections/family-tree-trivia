// The host's side of the village map: tap the building the team calls out, then Go.
import { STOPS } from '../lib/challenges.js'
import { choiceAt, chooseStop, pickStop } from '../lib/chooseStop.js'
import { pieceOf, darkArt } from '../lib/villageMap.js'
import './chooser.css'

const WHY = {
  boarded: 'They were first on the train.',
  first: 'They go first.',
  won: 'They won that round.',
  tie: 'It was a tie, so it goes to the tied team furthest back on the train.',
  nobody: 'Nobody scored, so it goes to the team at the back of the train.',
}

export default function StopChooser({ data }) {
  const { choices, picked, chooser, final, done } = choiceAt(data)
  const stops = ids => STOPS.filter(s => ids.includes(s.id))
  const go = STOPS.find(s => s.id === picked)
  return (
    <div className="chooser">
      {final ? <p>Every other building is dark. Only the Midnight Snowball is left.</p>
        : choices.length === 1 ? <p>Only one building still has its lights on.</p>
        : <p><strong className="chooser-who">{chooser.team.name} choose!</strong> {WHY[chooser.why]} Tap the building they call out.</p>}
      <div className="chooser-grid">
        {stops(choices).map(s => (
          <button key={s.id} type="button" aria-pressed={picked === s.id} onClick={() => pickStop(data, s.id)}>
            <i style={pieceOf(s.id)} /><strong>{s.name}</strong><span>{s.place}</span>
          </button>
        ))}
      </div>
      {!final && done.length > 0 && <div className="chooser-done" aria-label="Already played">{stops(done).map(s => <span key={s.id}><img src={darkArt(s.id)} alt="" />{s.name}</span>)}</div>}
      <button type="button" className="btn gold chooser-go" disabled={!go} onClick={() => chooseStop(data, picked)}>{go ? `Go to ${go.name}` : 'Tap a building first'}</button>
    </div>
  )
}
