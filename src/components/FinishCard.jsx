import { useState } from 'react'
import '../scroll.css'
import { current, finishGame } from '../lib/night.js'
import { questionsLeft } from '../lib/finale.js'

// "Finish the game", at the very bottom of the host's phone. Before the last question it
// asks first, so a stray tap can't end the night. Back undoes it either way.
export default function FinishCard({ data }) {
  const [asking, setAsking] = useState(null)
  const { steps, step } = current(data)
  const waits = steps.some(s => s.type === 'rest') && !data.game.preview
  if (!waits || (step.grand && step.type !== 'rest')) return null
  const ready = step.type === 'rest', left = questionsLeft(steps, data.live)
  const here = `${data.live.step}`
  if (asking === here && !ready) return (
    <div className="paper finish-card">
      <h3>End the game now?</h3>
      <p>{left ? `There ${left === 1 ? 'is still 1 question' : `are still ${left} questions`} to play.` : 'The last round is still on the TV.'} The train would go home, and the Golden Key would go to whoever is winning.</p>
      <div className="row">
        <button className="btn" style={{ flex: 2, justifyContent: 'center', minHeight: 52 }} onClick={() => setAsking(null)}>Keep playing</button>
        <button className="btn ghost" style={{ flex: 1, justifyContent: 'center', minHeight: 52 }} onClick={() => { setAsking(null); finishGame(data) }}>Yes, finish</button>
      </div>
    </div>
  )
  return (
    <div className={`paper finish-card ${ready ? 'ready' : ''}`}>
      <button className={`btn ${ready ? 'gold' : 'ghost'}`} style={{ width: '100%', justifyContent: 'center', fontSize: ready ? 24 : 18, minHeight: ready ? 72 : 52 }} onClick={() => (ready ? finishGame(data) : setAsking(here))}>🎄 Finish the game</button>
      <p className="small muted">{ready ? 'The train goes back to town, then the Golden Key and the North Pole.' : 'For the end of the night. It asks you first if there’s more to play.'}</p>
    </div>
  )
}
