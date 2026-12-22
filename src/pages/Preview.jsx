import { useCallback, useEffect, useRef, useState } from 'react'
import { useParams, useLocation, useNavigate, Link } from 'react-router-dom'
import { loadGame } from '../lib/store.js'
import { useGame } from '../lib/useGame.js'
import { makePreview, pretendAnswer, endStep } from '../lib/preview.js'
import { current, goTo } from '../lib/night.js'
import { now, setWarp } from '../lib/clock.js'
import { runTick } from '../lib/runThrough.js'
import { PAINTED } from '../lib/stopArt.js'
import { STOPS } from '../lib/challenges.js'

const LABEL = { lobby: 'Waiting room', rollcall: 'Roll call', boarding: 'Boarding the train', intro: 'How to play', stop: 'Arriving at the stop', q: 'Question', reveal: 'Answer and points', train: 'All aboard the train', mailbox: 'The mailbox', key: 'The golden key', northpole: 'North Pole', awards: 'Awards' }

// Watch a round: the real TV, game master phone and player phone, side by side, playing a
// pretend family that lives only in this browser. It plays by itself, or step by step.
export default function Preview() {
  const { code, stop } = useParams()
  const [take, setTake] = useState(0)
  const auto = !!useLocation().state?.auto || take > 0
  return <Round key={`${code}:${stop}:${take}`} code={code} stop={stop} auto={auto} again={() => setTake(n => n + 1)} />
}

function Round({ code, stop, auto, again }) {
  const nav = useNavigate()
  const [pv, setPv] = useState(null)
  const [err, setErr] = useState('')
  const [mode, setMode] = useState('ready') // ready, playing, paused, done, hand
  const [speed, setSpeed] = useState(1)
  const tv = useRef(null), gm = useRef(null), phone = useRef(null)
  useEffect(() => {
    let on = true
    loadGame(code).then(real => {
      if (!STOPS.some(x => x.id === stop)) throw new Error('That stop isn’t in the game.')
      if (!real) throw new Error('That village wasn’t found on this device.')
      return makePreview(real, stop)
    }).then(c => on && setPv(c)).catch(e => on && setErr(e.message || 'The preview couldn’t start.'))
    return () => { on = false }
  }, [code, stop])
  const data = useGame(pv ?? 'PVNONE')
  const s = STOPS.find(x => x.id === stop)
  const { steps, step, q } = data?.deck ? current(data) : { steps: [], step: {}, q: null }
  const i = data?.live?.step ?? 0
  const start = data?.game?.preview?.start ?? 0
  const end = endStep(steps, stop)

  // Everything in the preview shares one clock, which can hold still or run at double speed.
  // Songs always play at their own speed.
  const rate = mode === 'paused' || mode === 'done' ? 0 : mode === 'playing' && q?.kind !== 'sing' ? speed : 1
  const warp = useRef(null)
  const setRate = useCallback(r => {
    if (warp.current?.rate !== r) { warp.current = { at: now(), from: Date.now(), rate: r }; setWarp(warp.current) }
    for (const f of [tv, gm, phone]) f.current?.contentWindow?.fttPreview?.set(warp.current)
  }, [])
  useEffect(() => { setRate(rate) }, [rate, setRate])
  useEffect(() => () => setWarp(null), [])

  // The curtain's one click turns on the TV's sound, just like on the night.
  const curtain = () => tv.current?.contentDocument?.querySelector('.show-curtain')
  const begin = m => { setRate(1); setMode(m); goTo(data, start); curtain()?.click() }
  const play = () => { if (mode === 'ready') begin('playing'); else { setRate(speed); setMode('playing') } }
  const pause = () => { setRate(0); setMode('paused') }
  const move = async n => {
    if (mode === 'ready') return begin('hand')
    // Skipping while paused carries on playing, like chapters on a DVD.
    if (mode === 'paused') play()
    if (step.type === 'q' && n > i) await pretendAnswer(data, q)
    await goTo(data, n)
  }

  const latest = useRef(null)
  useEffect(() => { latest.current = { data, steps, step, q, i, end, mode, begin } })
  const did = useRef({ key: '', names: new Set() })
  const spoke = useRef(0)
  useEffect(() => {
    const id = setInterval(() => {
      const l = latest.current
      if (!l?.data?.live) return
      if (warp.current) setRate(warp.current.rate) // a frame that loaded late catches up
      if (l.mode === 'ready' && auto && curtain() && gm.current?.contentDocument?.querySelector('button') && phone.current?.contentDocument?.querySelector('button')) return l.begin('playing')
      if (l.mode !== 'playing') return
      if (tv.current?.contentWindow?.fttPreview?.talking()) spoke.current = Date.now()
      const key = `${l.i}:${l.data.live.at}`
      if (did.current.key !== key) { did.current = { key, names: new Set() }; spoke.current = Date.now() }
      const names = did.current.names
      const r = runTick({ ...l, quiet: Date.now() - spoke.current > 1200, gm: gm.current, phone: phone.current, once: (name, fn) => { if (!names.has(name)) { names.add(name); fn() } } })
      if (r === 'done') setMode('done')
    }, 200)
    return () => clearInterval(id)
  }, [auto, setRate])

  if (err) return <div className="paper" style={{ margin: 30 }}>{err} <Link to={`/host/${code}/stops`}>Back to Village stops</Link></div>
  if (!pv || !data?.deck) return <div className="preview-wrap"><p className="preview-loading">Setting up a pretend family…</p></div>
  const base = `${location.pathname}#`
  const next = STOPS[STOPS.indexOf(s) + 1]
  const qs = data.deck.filter(x => x.stop === step.stop)
  const label = (LABEL[step.type] ?? step.type) + (q && qs.length > 1 ? ` ${qs.indexOf(q) + 1} of ${qs.length}` : '')
  return (
    <div className="preview-wrap">
      <header className="preview-bar">
        <Link className="btn ghost small light" to={`/host/${code}/stops/${stop}`}>← Back to {s?.name ?? 'Village stops'}</Link>
        <div className="preview-title">
          <strong>{s?.name}</strong>
          {!PAINTED[stop] && <span className="pv-todo">🚧 Not finished yet: its paintings and host are still to come, so you’ll see a stand-in picture.</span>}
          <span>Pretend family, only on this screen. Nothing here touches your real village.</span>
        </div>
        <div className="preview-steps">
          <button type="button" className="btn small" onClick={() => move(i - 1)} disabled={mode === 'ready' || mode === 'done' || i <= start}>‹ Back</button>
          {mode === 'playing'
            ? <button type="button" className="btn small gold preview-play" onClick={pause}>⏸ Pause</button>
            : <button type="button" className="btn small gold preview-play" onClick={mode === 'done' ? again : play}>{mode === 'done' ? '↺ Watch again' : mode === 'paused' ? '▶ Keep going' : '▶ Play'}</button>}
          <button type="button" className="btn small" onClick={() => move(i + 1)} disabled={mode === 'ready' || mode === 'done' || i >= end}>Next ›</button>
          <span className="preview-speed" role="group" aria-label="Speed">
            {[1, 2].map(n => <button type="button" key={n} className={speed === n ? 'on' : ''} aria-pressed={speed === n} onClick={() => setSpeed(n)}>{n === 1 ? 'Real pace' : '2× faster'}</button>)}
          </span>
          <span className="preview-now">{label}</span>
        </div>
      </header>
      <div className="preview-screens">
        <figure className="pv-tv"><figcaption>📺 TV</figcaption>
          <TvBox frame={tv} src={`${base}/tv/${pv}`}>
            {mode === 'ready' && <div className="pv-cover">
              <h2>{s?.name}</h2>
              <button type="button" className="btn gold" onClick={play}>▶ Play this round</button>
              <p>Sit back and watch it run, with sound, at the pace of the real night.</p>
              <button type="button" className="pv-link" onClick={() => begin('hand')}>Or step through it yourself</button>
            </div>}
            {mode === 'done' && <div className="pv-cover">
              <h2>{next ? 'That’s the whole round!' : 'That’s the whole game!'}</h2>
              <span className="row">
                <button type="button" className="btn ghost light" onClick={again}>↺ Watch again</button>
                {next && <button type="button" className="btn gold" onClick={() => nav(`/preview/${code}/${next.id}`, { state: { auto: true } })}>Next stop: {next.name} ▶</button>}
              </span>
            </div>}
          </TvBox>
        </figure>
        <figure className="pv-phone"><figcaption>🎮 Your phone (game master)</figcaption><div className="pv-phone-box"><iframe ref={gm} title="Game master phone" src={`${base}/gm/${pv}`} /></div></figure>
        <figure className="pv-phone"><figcaption>📱 A player’s phone (Max, The Penguins)</figcaption><div className="pv-phone-box"><iframe ref={phone} title="Player phone" src={`${base}/play/${pv}`} /></div></figure>
      </div>
      <p className="preview-tip">The pink dots show which buttons get pressed. On the night, only you press Next. You can tap the phones yourself at any time, and songs always play at their real speed.</p>
    </div>
  )
}

// The TV page drawn at 1280×720 and shrunk to fit, so it looks just like the real TV.
function TvBox({ src, frame, children }) {
  const box = useRef(null)
  const [k, setK] = useState(0.5)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(() => setK(el.clientWidth / 1280))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return <div className="pv-tv-box" ref={box}><iframe ref={frame} title="TV" src={src} style={{ transform: `scale(${k})` }} />{children}</div>
}
