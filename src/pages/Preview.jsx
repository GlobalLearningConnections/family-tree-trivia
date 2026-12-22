import { useEffect, useRef, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { loadGame } from '../lib/store.js'
import { useGame } from '../lib/useGame.js'
import { makePreview, pretendAnswer } from '../lib/preview.js'
import { current, goTo } from '../lib/night.js'
import { STOPS } from '../lib/challenges.js'

const LABEL = { lobby: 'Waiting room', rollcall: 'Roll call', boarding: 'Boarding the train', intro: 'How to play', stop: 'Arriving at the stop', q: 'Question', reveal: 'Answer and points', train: 'Train order', mailbox: 'The mailbox', key: 'The golden key', northpole: 'North Pole', awards: 'Awards' }

// Try out a round: the real TV, game master phone and player phone, side by side,
// playing a pretend family that lives only in this browser.
export default function Preview() {
  const { code, stop } = useParams()
  const [pv, setPv] = useState(null)
  const [err, setErr] = useState('')
  useEffect(() => {
    let on = true
    loadGame(code).then(real => {
      if (!real) throw new Error('That village wasn’t found on this device.')
      return makePreview(real, stop)
    }).then(c => on && setPv(c)).catch(e => on && setErr(e.message || 'The preview couldn’t start.'))
    return () => { on = false }
  }, [code, stop])
  const data = useGame(pv ?? 'PVNONE')
  const s = STOPS.find(x => x.id === stop)
  if (err) return <div className="paper" style={{ margin: 30 }}>{err} <Link to={`/host/${code}/stops`}>Back to Village stops</Link></div>
  if (!pv || !data?.deck) return <div className="preview-wrap"><p className="preview-loading">Setting up a pretend family…</p></div>
  const { steps, step, q } = current(data)
  const i = data.live?.step ?? 0
  const base = `${location.pathname}#`
  const step2 = async n => { if (step.type === 'q' && n > i) await pretendAnswer(data, q); await goTo(data, n) }
  const end = stop === 'express' ? steps.findIndex(x => x.type === 'stop') : steps.findLastIndex(x => x.stop === stop)
  return (
    <div className="preview-wrap">
      <header className="preview-bar">
        <Link className="btn ghost small light" to={`/host/${code}/stops/${stop}`}>← Back to {s?.name ?? 'Village stops'}</Link>
        <div className="preview-title">
          <strong>Preview: {s?.name}</strong>
          <span>Pretend family, only on this screen. Nothing here touches your real village.</span>
        </div>
        <div className="preview-steps">
          <button type="button" className="btn small" onClick={() => step2(i - 1)} disabled={i === 0}>‹ Back</button>
          <span className="preview-now">{LABEL[step.type] ?? step.type}</span>
          <button type="button" className="btn small gold" onClick={() => step2(i + 1)} disabled={end >= 0 && i >= end}>Next ›</button>
        </div>
      </header>
      <div className="preview-screens">
        <figure className="pv-tv"><figcaption>📺 TV</figcaption><TvBox src={`${base}/tv/${pv}`} /></figure>
        <figure className="pv-phone"><figcaption>🎮 Your phone (game master)</figcaption><div className="pv-phone-box"><iframe title="Game master phone" src={`${base}/gm/${pv}`} /></div></figure>
        <figure className="pv-phone"><figcaption>📱 A player’s phone (Max, The Penguins)</figcaption><div className="pv-phone-box"><iframe title="Player phone" src={`${base}/play/${pv}`} /></div></figure>
      </div>
      <p className="preview-tip">Click the TV once to start its sound, just like on the night. Use Next here or the buttons on the game master phone to move through the round. Try answering on the player’s phone too.</p>
    </div>
  )
}

// The TV page drawn at 1280×720 and shrunk to fit, so it looks just like the real TV.
function TvBox({ src }) {
  const box = useRef(null)
  const [k, setK] = useState(0.5)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(() => setK(el.clientWidth / 1280))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return <div className="pv-tv-box" ref={box}><iframe title="TV" src={src} style={{ transform: `scale(${k})` }} /></div>
}
