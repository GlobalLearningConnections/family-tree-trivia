import { updateGame } from '../lib/store.js'
import { nudgeOf, nudged } from '../lib/singTime.js'

// Some TVs and wireless speakers play the sound late. This moves the words and the bell to match.
export default function SingNudge({ game }) {
  const v = nudgeOf(game)
  const move = async dir => {
    const settings = { carolNudge: dir ? nudged(game, dir) : 0 }
    await updateGame(game.code, { settings })
    // Set while watching a demo: keep it for the real night too.
    if (game.preview?.of) await updateGame(game.preview.of, { settings }).catch(() => {})
  }
  return (
    <div className="row" style={{ marginTop: 10, alignItems: 'center' }}>
      <strong>🔔 The bell</strong>
      <button className="btn ghost small" onClick={() => move(1)}>Sooner</button>
      <button className="btn ghost small" onClick={() => move(-1)}>Later</button>
      <span className="small muted" aria-live="polite">{v === 0 ? 'Right on the music' : `${Math.abs(v).toFixed(2)}s ${v > 0 ? 'sooner' : 'later'}`}</span>
      {v !== 0 && <button className="btn ghost small" onClick={() => move(0)}>Reset</button>}
    </div>
  )
}
