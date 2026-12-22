import { useEffect, useRef, useState } from 'react'
import { updateGame } from '../lib/store.js'
import { musicOn, musicVolume } from '../lib/soundtrack.js'

// Background music on/off and volume. The slider moves at once and is sent a moment
// after you stop, so dragging doesn't flood the TV with changes.
export default function MusicControls({ code, game }) {
  const saved = musicVolume(game), on = musicOn(game)
  const [drag, setDrag] = useState(null)
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])
  const move = v => {
    setDrag(v); clearTimeout(timer.current)
    timer.current = setTimeout(async () => { await updateGame(code, { settings: { musicVolume: v } }); setDrag(null) }, 250)
  }
  const v = drag ?? saved
  return (
    <div>
      <label className="row" style={{ gap: 10, alignItems: 'center' }}>
        <input type="checkbox" checked={on} onChange={e => updateGame(code, { settings: { music: e.target.checked } })} style={{ width: 22, height: 22 }} />
        <span><strong>🎶 Background music</strong><br /><span className="small muted">Plays on the TV, dips when anyone talks, swells while the train moves, and stops for Carol-oke.</span></span>
      </label>
      {on && <label className="row" style={{ gap: 10, alignItems: 'center', marginTop: 8, flexWrap: 'nowrap' }}>
        <span className="small">Volume</span>
        <input type="range" min="0" max="100" step="5" value={v} onChange={e => move(Number(e.target.value))} aria-label="Music volume" style={{ flex: 1, minHeight: 36, accentColor: '#B0123F' }} />
        <span className="small" style={{ width: 44, textAlign: 'right' }}>{v}%</span>
      </label>}
    </div>
  )
}
