import { useCallback, useEffect, useState } from 'react'
import { loadStudio, saveStudio, setLyricText, parseLrc, studioStatus, startOf, dropOf, endOf } from '../lib/studio.js'
import { decode, Mix, unlockAudio } from '../lib/mixer.js'
import { fmtTime, pauseSeconds } from '../lib/music.js'
import { useNow } from '../lib/useNow.js'
import Karaoke from './Karaoke.jsx'

// One song's studio, on the game laptop: the two recordings, the lyrics, tap-along
// timing, the team's line, and a test of the drop. Nothing here is uploaded.
export default function SongStudio({ code, title, onChange }) {
  const [rec, setRec] = useState(null)
  const [lens, setLens] = useState(null)
  const [mode, setMode] = useState(null) // 'tap' | 'test'
  const [tapAt, setTapAt] = useState(0)
  const [from, setFrom] = useState('0:00')
  const [bpmTaps, setBpmTaps] = useState([])
  const [err, setErr] = useState('')
  const [mixer, setMixer] = useState(null)
  const mix = { current: mixer }
  useNow(100)
  const getPos = useCallback(() => mixer?.pos() ?? null, [mixer])
  useEffect(() => { let on = true; loadStudio(code, title).then(r => { if (on) setRec(r ?? {}) }); return () => { on = false } }, [code, title])
  useEffect(() => () => mixer?.stop(), [mixer])
  useEffect(() => {
    if (!rec?.vocal || !rec?.inst) return
    let on = true
    Promise.all([decode(rec.vocal), decode(rec.inst)]).then(([v, i]) => { if (on) { setMixer(new Mix(v, i)); setLens([v.duration, i.duration]) } })
      .catch(() => on && setErr('One of the files couldn’t be read. Try an MP3, M4A or WAV file.'))
    return () => { on = false }
  }, [rec?.vocal, rec?.inst])
  // Keep the same file objects in memory so playback isn't interrupted by a save.
  const save = async patch => { setRec(cur => ({ ...cur, ...patch })); const r = await saveStudio(code, title, patch); onChange?.(r) }
  if (!rec) return <div className="studio small muted">Loading…</div>
  const st = studioStatus(rec)
  const lines = rec.lines ?? []
  const pos = mix.current?.pos()
  const stop = () => { mix.current?.stop(); setMode(null) }
  const startTap = async () => { await unlockAudio(); setErr(''); const f = pauseSeconds(from) ?? 0; const first = Math.max(0, lines.findIndex(l => l.t == null || l.t >= f)); setTapAt(first); mix.current.play(f, null, null); mixVocalOnly(); setMode('tap') }
  // Tap-along listens to the singer's version.
  const mixVocalOnly = () => { const n = mix.current?.nodes; if (n) { n[0].gain.gain.cancelScheduledValues(0); n[0].gain.gain.value = 1; n[1].gain.gain.cancelScheduledValues(0); n[1].gain.gain.value = 0 } }
  const tap = () => {
    if (mode !== 'tap' || tapAt >= lines.length) return
    const t = Math.round((mix.current.pos() ?? 0) * 100) / 100
    const next = lines.map((l, i) => (i === tapAt ? { ...l, t } : l))
    save({ lines: next }); setTapAt(tapAt + 1)
    if (tapAt + 1 >= lines.length) stop()
  }
  const test = async () => { await unlockAudio(); mix.current.play(startOf(rec), dropOf(rec), endOf(rec)); setMode('test') }
  const tapBpm = () => {
    const t = performance.now(), arr = [...bpmTaps.filter(x => t - x < 4000), t].slice(-8)
    setBpmTaps(arr)
    if (arr.length >= 4) { const gaps = arr.slice(1).map((x, i) => x - arr[i]); const avg = gaps.reduce((a, b) => a + b, 0) / gaps.length; save({ bpm: Math.round(60000 / avg) }) }
  }
  const mismatch = lens && Math.abs(lens[0] - lens[1]) > 0.5
  return (
    <div className="studio" onKeyDown={e => { if (mode === 'tap' && e.code === 'Space') { e.preventDefault(); tap() } }}>
      <div className={`song-status${st.ready ? ' ready' : ''}`}>{st.ready ? '✓ Studio ready: the singer drops out on the TV' : `○ ${st.note}`}</div>
      <div className="studio-files">
        <label>🎤 With the singer<input type="file" accept="audio/*,.m4a,.mp3,.wav,.aac" onChange={e => e.target.files[0] && save({ vocal: e.target.files[0], vocalName: e.target.files[0].name })} /><span className="small muted">{rec.vocalName ?? 'No file yet'}{lens ? ` · ${fmtTime(lens[0])}` : ''}</span></label>
        <label>🎺 Band only (no singer)<input type="file" accept="audio/*,.m4a,.mp3,.wav,.aac" onChange={e => e.target.files[0] && save({ inst: e.target.files[0], instName: e.target.files[0].name })} /><span className="small muted">{rec.instName ?? 'No file yet'}{lens ? ` · ${fmtTime(lens[1])}` : ''}</span></label>
      </div>
      {mismatch && <p className="studio-warn">These two recordings aren’t the same length ({fmtTime(lens[0])} and {fmtTime(lens[1])}), so they may not line up. Use two versions of the same recording.</p>}
      {err && <p className="studio-warn">{err}</p>}
      <label className="studio-lyrics" key={lines.map(l => l.text).join('|')}><strong>✍️ Paste the lyrics here</strong> <span className="small muted">one line for each sung phrase. They stay on this laptop only.{lines.some(l => l.auto) ? ' The ♪ placeholder lines already have their times, so just replace them with the real words in order.' : ''}</span>
        <textarea rows={8} defaultValue={lines.map(l => l.text).join('\n')} onBlur={e => { const nl = setLyricText(rec, e.target.value); save({ lines: nl, sing: rec.sing != null && nl[rec.sing]?.t != null ? rec.sing : null }) }} placeholder="Paste the lyrics, one line per row" />
      </label>
      <details className="small"><summary>Optional: load a timed lyrics file (.lrc)</summary>
        <input type="file" accept=".lrc,.txt,text/plain" onChange={async e => { const f = e.target.files[0]; if (!f) return; const parsed = parseLrc(await f.text()); if (parsed.length) save({ lines: parsed, sing: null }); else setErr('That file has no timed lines like [00:12.40] Words.') }} />
      </details>
      {lines.length > 0 && mix.current && (
        <div className="studio-tap">
          {mode !== 'tap'
            ? <><label className="small">Start from <input style={{ width: 70 }} value={from} onChange={e => setFrom(e.target.value)} /></label><button className="btn small" onClick={startTap}>▶ Play and tap along</button></>
            : <><button className="btn gold" autoFocus onClick={tap}>Tap: “{lines[tapAt]?.text ?? ''}”</button><button className="btn ghost small" onClick={stop}>■ Stop</button><span className="small">{fmtTime(pos ?? 0)} · tap (or press space) as each line starts</span></>}
        </div>
      )}
      {lines.length > 0 && (
        <ol className="studio-lines">
          {lines.map((l, i) => (
            <li key={i} className={rec.sing === i ? 'sing' : ''}>
              <span className="t">{l.t != null ? fmtTime(Math.floor(l.t * 10) / 10) + '.' + String(Math.floor((l.t * 10) % 10)) : '–'}</span>
              <span className="tx">{l.text}</span>
              <button className={`btn small ${rec.sing === i ? 'gold' : 'ghost'}`} disabled={i === 0} onClick={() => save({ sing: i, startAt: null })}>{rec.sing === i ? '🎤 Team sings this' : 'Team sings this'}</button>
            </li>
          ))}
        </ol>
      )}
      <div className="row">
        <span className="small">Beat: <strong>{rec.bpm ?? '–'}</strong> bpm</span>
        <button className="btn ghost small" onClick={tapBpm}>Tap the beat</button>
        {st.ready && mix.current && (mode !== 'test' ? <button className="btn small" onClick={test}>▶ Test the drop</button> : <button className="btn ghost small" onClick={stop}>■ Stop</button>)}
      </div>
      {mode === 'test' && st.ready && <div className="studio-preview"><Karaoke rec={rec} getPos={getPos} /></div>}
    </div>
  )
}

