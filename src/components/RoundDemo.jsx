import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { loadGame, setLive, putPreview } from '../lib/store.js'
import { factPool, arrivals, joinIn, carryOn, joins } from '../lib/newFacts.js'
import { uid } from '../lib/ops.js'
import { useDraft } from '../lib/useDraft.js'
import { useGame } from '../lib/useGame.js'
import { makePreview, pretendAnswer, endStep, ourTeamOf } from '../lib/preview.js'
import { current, goTo } from '../lib/night.js'
import { now, setWarp } from '../lib/clock.js'
import { runTick } from '../lib/runThrough.js'
import { stopPictures } from '../lib/stopArt.js'
import { STOPS } from '../lib/challenges.js'

const LABEL = { lobby: 'Waiting room', rollcall: 'Roll call', boarding: 'Boarding the train', intro: 'How to play', stop: 'The train arrives', q: 'Question', reveal: 'Answer and points', train: 'All aboard the train', mailbox: 'The mailbox', verdict: 'Pip thinks it over', key: 'The golden key', gates: 'Through the gates', northpole: 'North Pole', awards: 'Santa’s Awards' }

// Watch the round play, right on the stop's page: the real TV, game master phone and player
// phone, played by this village's own people (or a pretend family) in this browser only.
export default function RoundDemo({ code, stop }) {
  const [take, setTake] = useState(0)
  const state = useLocation().state
  const auto = !!state?.auto || take > 0
  const [pretend, setPretend] = useDraft('previewPretend:' + code, false)
  const [near, setNear] = useState(false)
  const again = useCallback(() => setTake(n => n + 1), [])
  const box = useRef(null)
  // Three real pages are a lot to load, so they wait until somebody scrolls near them.
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect() } }, { rootMargin: '250px' })
    io.observe(box.current)
    return () => io.disconnect()
  }, [])
  useEffect(() => {
    if (!state?.demo && !state?.auto) return
    const t = setTimeout(() => box.current?.scrollIntoView({ block: 'start' }), 60)
    return () => clearTimeout(t)
  }, [state])
  return (
    <section className="demo" ref={box} aria-label="Watch the round play">
      <h2 className="demo-title">Watch the round play</h2>
      <Round key={`${take}:${pretend}`} code={code} stop={stop} load={near || auto} auto={auto} again={again} pretend={pretend} setPretend={setPretend} />
    </section>
  )
}

function Round({ code, stop, load, auto, again, pretend, setPretend }) {
  const nav = useNavigate()
  const [pv, setPv] = useState(null)
  const [err, setErr] = useState(false)
  const [fetched, refetch] = useState(0)
  const [joined, setJoined] = useState(0) // facts that arrived while this was open
  const known = useRef(null) // the facts it was made with
  // poster, starting (pressed play, pages still loading), playing, ready (the train is in and
  // it's asking to begin), paused, done
  const [mode, setMode] = useState(auto ? 'starting' : 'poster')
  const [resume, setResume] = useState('playing')
  const [speed, setSpeed] = useState(1)
  const tv = useRef(null), gm = useRef(null), phone = useRef(null)
  useEffect(() => {
    if (!load) return
    let on = true
    loadGame(code).then(real => {
      if (!real) throw new Error('That village wasn’t found on this device.')
      const had = new Set(factPool(real, stop).map(p => p.sign))
      return makePreview(real, stop, pretend).then(c => { if (on) { known.current = had; setPv(c) } })
    }).catch(e => { console.error('The demo couldn’t start', e); if (on) setErr(true) })
    return () => { on = false }
  }, [code, stop, pretend, load, fetched])
  const data = useGame(pv ?? 'PVNONE')
  const village = useGame(code)
  const s = STOPS.find(x => x.id === stop)
  const { steps, step, q } = data?.deck ? current(data) : { steps: [], step: {}, q: null }
  const i = data?.live?.step ?? 0
  const start = data?.game?.preview?.start ?? 0
  const end = endStep(steps, stop)
  const waiting = !!data?.live?.arriving
  const off = mode === 'poster' || mode === 'starting'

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
  const loaded = () => data?.live && curtain() && gm.current?.contentDocument?.querySelector('button') && phone.current?.contentDocument?.querySelector('#root *')
  const begin = m => { setRate(1); setMode(m); goTo(data, start); curtain()?.click() }
  const play = () => { if (!off) { setRate(speed); setMode(resume) } else if (loaded()) begin('playing'); else setMode('starting') }
  const pause = () => { setResume(mode); setRate(0); setMode('paused') }
  // "Ready to begin?" Yes!
  const go = () => {
    if (waiting) setLive(pv, { arriving: false, at: now() })
    else goTo(data, i + 1)
    setMode('playing')
  }
  const move = async n => {
    // Skipping while paused carries on playing, like chapters on a DVD.
    if (mode === 'paused') { setRate(speed); setMode('playing') }
    if (n > i && (waiting || (step.type === 'stop' && step.stop === stop))) return go()
    if (mode === 'ready') setMode('playing')
    if (step.type === 'q' && n > i) await pretendAnswer(data, q)
    await goTo(data, n)
  }

  const latest = useRef(null)
  useEffect(() => { latest.current = { data, village, steps, step, q, i, end, mode, begin, loaded } })
  const did = useRef({ key: '', names: new Set() })
  const spoke = useRef(0)
  useEffect(() => {
    const id = setInterval(() => {
      const l = latest.current
      if (!l?.data?.live) return
      if (warp.current) setRate(warp.current.rate) // a frame that loaded late catches up
      if (l.mode === 'starting' && l.loaded()) return l.begin('playing')
      if (l.mode !== 'playing' && l.mode !== 'ready') return
      if (l.data.live.over) return setMode('done') // Next was pressed on the last screen
      if (tv.current?.contentWindow?.fttPreview?.talking()) spoke.current = Date.now()
      const key = `${l.i}:${l.data.live.at}`
      if (did.current.key !== key) {
        did.current = { key, names: new Set() }; spoke.current = Date.now()
        if (l.mode === 'ready') setMode('playing') // they pressed Next on the phone itself
      }
      const names = did.current.names
      const r = runTick({ ...l, quiet: Date.now() - spoke.current > 1200, gm: gm.current, phone: phone.current, once: (name, fn) => { if (!names.has(name)) { names.add(name); fn() } } })
      if (r === 'done') setMode('done')
      if (r === 'ready') setMode('ready')
    }, 200)
    return () => clearInterval(id)
  }, [setRate])

  // New facts from the family join by themselves (lib/newFacts.js).
  const seen = useRef(new Map())
  const goingOn = useRef(null)
  useEffect(() => {
    const id = setInterval(async () => {
      const { data, village, mode } = latest.current ?? {}
      if (!known.current || !village?.players || !data?.live || !data.game.preview.own) return
      // The round was over when something came in: carry on with it, once it's had time to be recorded.
      if (mode === 'done' && !goingOn.current && carryOn(data) >= 0) goingOn.current = setTimeout(() => {
        goingOn.current = null
        const l = latest.current, to = carryOn(l.data)
        if (l.mode !== 'done' || to < 0) return
        setRate(1); setMode('playing'); goTo(l.data, to)
      }, 6000)
      const pool = factPool(village, stop), fresh = arrivals(pool, known.current, seen.current, Date.now())
      if (!joins(stop)) {
        // Here a fact changes the whole round, so it waits for the next time it's played.
        if (!fresh.length || !['poster', 'done'].includes(mode)) return
        for (const f of fresh) known.current.add(f.sign)
        return mode === 'poster' ? refetch(n => n + 1) : again()
      }
      const doc = await loadGame(data.game.code)
      const next = doc?.live && joinIn(doc, village, pool, fresh, uid(5))
      if (!next) return
      for (const f of fresh) known.current.add(f.sign)
      putPreview(next)
      if (fresh.length) setJoined(n => n + fresh.length)
    }, 2000)
    return () => { clearInterval(id); clearTimeout(goingOn.current); goingOn.current = null }
  }, [stop, again, setRate])

  if (err) return (
    <div className="paper demo-err">
      <p>The demo didn’t start this time. Your village is safe.</p>
      <button type="button" className="btn gold" onClick={again}>↺ Try again</button>
    </div>
  )
  const base = `${location.pathname}#`
  const next = STOPS[STOPS.indexOf(s) + 1]
  const qs = data?.deck?.filter(x => x.stop === step.stop) ?? []
  const pre = data?.game?.preview
  const me = data?.players?.find(p => p.id === pre?.me)
  const family = data?.game?.family
  const note = !pre ? '' : pre.own ? (pre.samples ? 'Your people and teams, with made-up facts and pictures where nobody has sent any yet.' : 'Your people, teams and facts. This shows real answers.')
    : pretend ? 'A pretend family.' : `Add a few more people and ages, and ${family} will play this one.`
  const label = waiting ? LABEL.stop : (LABEL[step.type] ?? '') + (q && qs.length > 1 ? ` ${qs.indexOf(q) + 1} of ${qs.length}` : '')
  const starting = mode === 'starting'
  return (
    <>
      <div className="demo-screens">
        <figure className="demo-tv"><figcaption>📺 The TV</figcaption>
          <Screen w={1280} h={720} frame={tv} title="TV" src={pv && `${base}/tv/${pv}`}>
            {off && <button type="button" className="demo-poster" style={{ backgroundImage: `url(${stopPictures(stop)[0]})` }} onClick={play} disabled={starting} aria-label={`Play ${s.name}`}>
              <span className="demo-play" aria-hidden="true">{starting ? '…' : '▶'}</span>
              <span>{starting ? 'Here comes the train…' : 'Press play'}</span>
            </button>}
            {mode === 'ready' && <div className="demo-ready">
              {stop === 'jar' && <span>Ready to begin?</span>}
              <button type="button" className="btn gold" onClick={go}>▶ Start the round</button>
            </div>}
            {mode === 'done' && <div className="pv-cover">
              <h2>{next ? 'That’s the whole round!' : 'That’s the whole game!'}</h2>
              <span className="row">
                <button type="button" className="btn ghost light" onClick={again}>↺ Watch again</button>
                {next && <button type="button" className="btn gold" onClick={() => nav(`/host/${code}/stops/${next.id}`, { state: { auto: true } })}>Next stop: {next.name} ▶</button>}
              </span>
            </div>}
          </Screen>
        </figure>
        <figure className="demo-phone"><figcaption>🎮 The host’s phone</figcaption>
          <Screen w={375} h={750} phone frame={gm} title="Game master phone" src={pv && `${base}/gm/${pv}`}>
            {off && <div className="demo-phone-cover"><strong>Host</strong><button type="button" className="btn gold" onClick={play} disabled={starting}>▶ Play</button></div>}
            {mode === 'ready' && <button type="button" className="btn gold demo-phone-go" onClick={go}>▶ Start the round</button>}
          </Screen>
        </figure>
        <figure className="demo-phone"><figcaption>📱 {me && !off ? `${me.name}’s phone` : 'A player’s phone'}</figcaption>
          <Screen w={375} h={750} phone frame={phone} title={me ? `Player phone, ${me.name}, ${ourTeamOf(data).name}` : 'Player phone'} src={pv && `${base}/play/${pv}`}>
            {off && <div className="demo-phone-cover"><strong>Player</strong><span>Waiting for the train…</span></div>}
          </Screen>
        </figure>
      </div>
      {(!off || family) && <div className="demo-bar">
        {!off && <>
          <button type="button" className="btn small" onClick={() => move(i - 1)} disabled={mode === 'done' || i <= start}>‹ Back</button>
          {mode === 'playing' || mode === 'ready'
            ? <button type="button" className="btn small gold preview-play" onClick={pause}>⏸ Pause</button>
            : <button type="button" className="btn small gold preview-play" onClick={mode === 'done' ? again : play}>{mode === 'done' ? '↺ Watch again' : '▶ Keep going'}</button>}
          <button type="button" className="btn small" onClick={() => move(i + 1)} disabled={mode === 'done' || (i >= end && !waiting)}>Next ›</button>
          <span className="preview-speed" role="group" aria-label="Speed">
            {[1, 2].map(n => <button type="button" key={n} className={speed === n ? 'on' : ''} aria-pressed={speed === n} onClick={() => setSpeed(n)}>{n === 1 ? 'Real pace' : '2× faster'}</button>)}
          </span>
          <span className="preview-now">{label}</span>
        </>}
        {family && <span className="demo-who">
          <span className="pv-who" role="group" aria-label="Who plays">
            {[[false, family], [true, 'Pretend family']].map(([p, l]) => <button type="button" key={l} className={pretend === p ? 'on' : ''} aria-pressed={pretend === p} onClick={() => setPretend(p)}>{l}</button>)}
          </span>
          <span className="small" aria-live="polite">{joined > 0 && <strong>✨ {joined === 1 ? 'A new one just came in and joined the round.' : `${joined} new ones came in and joined the round.`} </strong>}{note}</span>
        </span>}
      </div>}
    </>
  )
}

// A real page drawn at its own size and shrunk to fit, so it looks just like the real thing.
function Screen({ src, frame, title, w, h, phone, children }) {
  const box = useRef(null)
  const [k, setK] = useState(0.5)
  useEffect(() => {
    const el = box.current
    const ro = new ResizeObserver(() => setK(el.clientWidth / w))
    ro.observe(el)
    return () => ro.disconnect()
  }, [w])
  return (
    <div className={`demo-screen ${phone ? 'phone' : ''}`} ref={box} style={{ aspectRatio: `${w}/${h}` }}>
      {src && <iframe ref={frame} title={title} src={src} style={{ width: w, height: h, transform: `scale(${k})` }} />}
      {children}
    </div>
  )
}
