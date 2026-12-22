import { useEffect, useRef, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { STOPS } from '../lib/challenges.js'
import { stopPictures, stationTrack, PAINTED } from '../lib/stopArt.js'
import { updateGame } from '../lib/store.js'
import { TEAM_NAMES } from '../lib/challenges.js'
import { TEAM_COLOURS } from '../lib/teams.js'
import MagicTrain from './MagicTrain.jsx'
import { songsOf } from '../lib/songs.js'
import { MUSIC_APPS, appOf, songLink, youtubeId, pauseSeconds, fmtTime, songStatus } from '../lib/music.js'
import YouTubePlayer from './YouTubePlayer.jsx'
import SongStudio from './SongStudio.jsx'
import { loadStudio, studioStatus } from '../lib/studio.js'
import { installSongPack } from '../lib/songPack.js'

// What the family sends in for each stop, in plain words.
const ASKS = {
  letter: 'Each person sends an Unsigned Letter: a funny story or a quote only they would say.',
  tale: 'Each person sends two true things and one fib about themselves.',
  number: 'Each person sends a question about themselves with a number answer.',
  babyPhoto: 'Each person adds a baby photo to their profile.',
  globePhoto: 'Each person adds one clear photo of just themselves, funny or from long ago.',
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
        <Link className="btn gold preview-btn" to={`/preview/${game.code}/${s.id}`}>▶ Watch this round play: TV, your phone and a player’s phone</Link>
        {!PAINTED[s.id] && <p className="small muted">This stop isn’t finished yet. It plays, but its paintings and host are still to come.</p>}
        {s.asks && ASKS[s.asks] && <p><strong>What the family sends in:</strong> {ASKS[s.asks]}</p>}
        {s.asks === null && <p><strong>What the family sends in:</strong> nothing. The game makes these questions from ages, profiles and favourites.</p>}
        {s.defaultCount ? (
          <div className="row stop-line-ctl" style={{ marginTop: 8 }}>
            <label className="toggle"><input type="checkbox" checked={st.on} onChange={e => set({ on: e.target.checked })} /> Include this stop tonight</label>
            {s.id === 'carols' ? <span className="small muted">One song per team</span> : <label className="toggle">Questions <input style={{ width: 70 }} type="number" min="1" max="15" value={st.count} disabled={!st.on} onChange={e => set({ count: e.target.value })} /></label>}
          </div>
        ) : <p className="small muted">Always part of the story.</p>}
      </div>
      {s.id === 'carols' && <SongList game={game} />}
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

// Cardinal Carol-oke's songs: a title, an optional link, and where to pause. No lyrics
// or music are stored in the game. Each team gets a different song; spares are fine.
function SongList({ game }) {
  const [songs, setSongs] = useState(() => songsOf(game.settings).map(x => ({ ...x })))
  const [finding, setFinding] = useState(null)
  const [open, setOpen] = useState(null)
  const [local, setLocal] = useState({})
  const app = appOf(game.settings)
  // Which songs are fully set up in the studio on THIS laptop.
  useEffect(() => {
    let on = true
    Promise.all(songs.map(x => loadStudio(game.code, x.title).then(r => [x.title, studioStatus(r).ready]))).then(e => on && setLocal(Object.fromEntries(e)))
    return () => { on = false }
  }, [game.code, songs])
  const ready = x => local[x.title] || songStatus(x, app.id).ready
  const [packMsg, setPackMsg] = useState(null)
  // One file sets up many songs: add any new titles to the list, then refresh the ticks.
  const importPack = async files => {
    setPackMsg({ busy: true, text: 'Loading the song pack…' })
    try {
      const { songs: got, problems } = await installSongPack(game.code, files)
      const have = new Set(songs.map(x => x.title.trim().toLowerCase()))
      const list = [...songs.map(x => (got.some(g => g.title.toLowerCase() === x.title.trim().toLowerCase()) ? { ...x, studio: true } : x)),
        ...got.filter(g => !have.has(g.title.toLowerCase())).map(g => ({ title: g.title, artist: g.artist, link: '', pause: '', studio: true }))]
      setSongs(list); save(list)
      const noLine = got.filter(g => g.rec.sing == null).map(g => g.title)
      setPackMsg({ ok: true, text: `Added ${got.length} ${got.length === 1 ? 'song' : 'songs'} to this laptop.${noLine.length ? ` Pick the team’s line in the Studio for: ${noLine.join(', ')}.` : ''}${problems.length ? ` Skipped: ${problems.join('; ')}.` : ''}` })
    } catch (e) { setPackMsg({ text: e.message || 'That file couldn’t be read as a song pack.' }) }
  }
  const save = list => updateGame(game.code, { settings: { songs: list.filter(x => x.title.trim()) } })
  const edit = (i, k, v) => setSongs(l => l.map((x, j) => (j === i ? { ...x, [k]: v } : x)))
  const setAndSave = (i, k, v) => { const l = songs.map((x, j) => (j === i ? { ...x, [k]: v } : x)); setSongs(l); save(l) }
  const remove = i => { const l = songs.filter((_, j) => j !== i); setSongs(l); save(l) }
  const add = () => setSongs(l => [...l, { title: '', artist: 'Michael Bublé', link: '', pause: '' }])
  return (
    <div className="paper">
      <h3 style={{ marginTop: 0 }}>The songs</h3>
      <div className="studio-intro">
        <strong>🎚 Best: the Studio.</strong> For each song, add two recordings of the same track, one with the singer and one with just the band (karaoke sites sell both together). Paste the lyrics, tap along to time them, and pick the line the team sings. On the TV, the lyrics light up in time, then the singer fades out and the band plays on while Figgy conducts the team. The files and lyrics stay in this browser on this laptop and are never uploaded, so <strong>set them up on the laptop that runs the TV</strong>.
      </div>
      <label className="btn gold small pack-btn">📦 Add a song pack
        <input type="file" multiple accept=".zip,.json,.m4a,.mp3,.wav,.aac,audio/*" hidden onChange={e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) importPack(f) }} />
      </label>
      <label className="btn ghost small pack-btn">📁 Or pick the unzipped folder
        <input type="file" webkitdirectory="" hidden onChange={e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) importPack(f) }} />
      </label>
      <span className="small muted"> Pick the .zip, or if your Mac already opened it into a folder, pick that folder (or all the files in it). Or set up songs one at a time with 🎚 Studio.</span>
      {packMsg && <p className={packMsg.ok ? 'song-status ready' : packMsg.busy ? 'small' : 'studio-warn'}>{packMsg.text}</p>}
      <label className="row" style={{ gap: 8, alignItems: 'center', marginTop: 10 }}>
        <input type="checkbox" checked={!!game.settings?.carolHideLine} onChange={e => updateGame(game.code, { settings: { carolHideLine: e.target.checked } })} style={{ width: 20, height: 20 }} />
        <span><strong>Harder game: hide the team’s line</strong> <span className="small muted">(off: the words stay on the TV the whole song, karaoke style)</span></span>
      </label>
      <div className="small" style={{ marginTop: 10 }}><strong>Backup for songs without Studio files</strong></div>
      <div className="music-app" role="radiogroup" aria-label="Music app">
        {MUSIC_APPS.map(a => <button key={a.id} role="radio" aria-checked={app.id === a.id} className={`btn small ${app.id === a.id ? 'gold' : 'ghost'}`} onClick={() => updateGame(game.code, { settings: { musicApp: a.id } })}>{a.label}</button>)}
      </div>
      <p className="small muted">{app.id === 'youtube'
        ? 'Paste a YouTube link for each song (use the official video). It plays on the TV and stops by itself at the pause time, then the TV calls for the next line. Tap Find pause to play it here and set the stop. If a video won’t play inside the game, the panel can still open it on YouTube.'
        : `${app.label} doesn’t let games play music inside them, so the game master panel opens each song in ${app.label}. Pause it there, then press Sing. Paste a link to open the exact song; without one it opens a search.`}</p>
      {(() => { const n = songs.filter(x => x.title.trim() && ready(x)).length; const all = songs.filter(x => x.title.trim()).length; return <p className={`song-ready-count${n === all ? ' all' : ''}`}>{n} of {all} songs ready</p> })()}
      <div className="song-list">
        {songs.map((x, i) => (
          <div key={i}>
            <div className="song-row">
              <input aria-label="Song title" placeholder="Song title" value={x.title} onChange={e => edit(i, 'title', e.target.value)} onBlur={() => save(songs)} />
              <input aria-label="Link to the song" placeholder={app.id === 'youtube' ? 'Paste the YouTube link' : `${app.label} link (optional)`} value={x.link} onChange={e => edit(i, 'link', e.target.value)} onBlur={() => save(songs)} />
              <input aria-label="Where to pause" placeholder="Pause at, e.g. 1:05" value={x.pause} onChange={e => edit(i, 'pause', e.target.value)} onBlur={() => save(songs)} />
              <span className="row" style={{ gap: 4, flexWrap: 'nowrap' }}>
                {app.id === 'youtube' && youtubeId(x.link)
                  ? <button className="btn ghost small" onClick={() => setFinding(finding === i ? null : i)}>{finding === i ? 'Done' : 'Find pause'}</button>
                  : <a className="btn ghost small" href={songLink(x, app.id)} target="_blank" rel="noreferrer">Open</a>}
                <button className={`btn small ${local[x.title] ? 'gold' : 'ghost'}`} disabled={!x.title.trim()} onClick={() => setOpen(open === i ? null : i)}>{open === i ? 'Close' : '🎚 Studio'}</button>
                <button className="btn ghost small" onClick={() => remove(i)} aria-label={`Remove ${x.title || 'song'}`}>✕</button>
              </span>
            </div>
            {open === i && <SongStudio code={game.code} title={x.title} onChange={r => { const ok = studioStatus(r).ready; setLocal(m => ({ ...m, [x.title]: ok })); if (!!x.studio !== ok) setAndSave(i, 'studio', ok) }} />}
            {open !== i && x.title.trim() && local[x.title] && <div className="song-status ready">✓ Studio ready on this laptop: the singer drops out and the band plays on</div>}
            {open !== i && x.title.trim() && !local[x.title] && x.studio && <div className="song-status">⚠ This song was set up in the studio on another laptop. Load its files here too if this laptop runs the TV.</div>}
            {open !== i && !local[x.title] && x.title.trim() && (() => { const st = songStatus(x, app.id); return <div className={`song-status${st.ready ? ' ready' : ''}`}>{st.ready ? `✓ Ready · stops at ${fmtTime(pauseSeconds(x.pause))}` : `○ ${st.note}`}</div> })()}
            {finding === i && <PauseFinder song={x} onPick={t => setAndSave(i, 'pause', fmtTime(t))} />}
          </div>
        ))}
      </div>
      <button className="btn ghost small" style={{ marginTop: 8 }} onClick={add}>+ Add a song</button>
    </div>
  )
}

// Play the video and press the button right where the team should take over.
function PauseFinder({ song, onPick }) {
  const player = useRef(null)
  const [got, setGot] = useState(pauseSeconds(song.pause))
  return (
    <div className="pause-finder">
      <YouTubePlayer key={song.link} ref={player} id={youtubeId(song.link)} />
      <div className="row">
        <button className="btn gold small" onClick={() => { const t = Math.floor(player.current?.time() ?? 0); setGot(t); onPick(t) }}>⏸ Pause here</button>
        <span className="small">{got != null ? `Pauses at ${fmtTime(got)}` : 'Play the song, then tap Pause here just before the line the team sings.'}</span>
      </div>
    </div>
  )
}
