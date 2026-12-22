// A song pack: one .zip with any number of songs, so the game laptop can be set up
// in one step. Inside: pack.json plus the audio files it names.
//
// pack.json = { "songs": [ {
//   "title": "Jingle Bells", "artist": "…",
//   "vocal": "jingle-full.m4a", "inst": "jingle-band.m4a",
//   "lines": [ { "text": "…", "t": 12.4 }, … ]   or   "lrc": "jingle.lrc",
//   "sing": 3,            // which line the team sings (0 = first line)
//   "bpm": 120            // optional, for Figgy's conducting
// } ] }
//
// Everything is saved in this browser only, never uploaded.
import { unzipSync, strFromU8 } from 'fflate'
import { saveStudio, parseLrc } from './studio.js'

const TYPES = { mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav', ogg: 'audio/ogg', flac: 'audio/flac' }
const typeOf = name => TYPES[name.split('.').pop().toLowerCase()] ?? 'application/octet-stream'

// Takes the .zip, or the files from a pack that the computer already unzipped
// (pack.json and the songs, picked together or as their folder).
export async function readSongPack(input) {
  const files = input instanceof Blob ? [input] : [...input]
  const byName = {}
  for (const f of files) {
    if (/\.zip$/i.test(f.name)) {
      const zip = unzipSync(new Uint8Array(await f.arrayBuffer()))
      // Find files by name, ignoring any folder the zip wraps them in.
      for (const [path, data] of Object.entries(zip)) if (!path.endsWith('/') && !path.includes('__MACOSX')) byName[path.split('/').pop()] = data
    } else if (!f.name.startsWith('.')) byName[f.name] = new Uint8Array(await f.arrayBuffer())
  }
  if (!byName['pack.json']) throw new Error(files.length > 1 ? 'Pick every file in the song pack folder, including pack.json.' : 'That isn’t a song pack. Pick the .zip, or open the unzipped folder and pick all its files.')
  const pack = JSON.parse(strFromU8(byName['pack.json']))
  const songs = [], problems = []
  for (const s of pack.songs ?? []) {
    const name = s.title || '(no title)'
    const v = byName[s.vocal], i = byName[s.inst]
    if (!s.title || !v || !i) { problems.push(`${name}: missing ${!s.title ? 'title' : !v ? 'the full song file' : 'the band-only file'}`); continue }
    const lines = s.lines?.length ? s.lines.map(l => ({ text: String(l.text), t: Number(l.t), ...(l.auto ? { auto: true } : {}), ...(Array.isArray(l.words) ? { words: l.words.map(w => ({ w: String(w.w), t: Number(w.t) })) } : {}) })) : s.lrc && byName[s.lrc] ? parseLrc(strFromU8(byName[s.lrc])) : []
    if (!lines.length) { problems.push(`${name}: no timed lyrics`); continue }
    const sing = Number.isInteger(s.sing) && s.sing > 0 && s.sing < lines.length ? s.sing : null
    songs.push({
      title: s.title.trim(), artist: s.artist ?? '',
      rec: { vocal: new Blob([v], { type: typeOf(s.vocal) }), vocalName: s.vocal, inst: new Blob([i], { type: typeOf(s.inst) }), instName: s.inst, lines, sing, bpm: s.bpm ?? null },
    })
  }
  return { songs, problems }
}

export async function installSongPack(code, files) {
  const { songs, problems } = await readSongPack(files)
  for (const s of songs) await saveStudio(code, s.title, s.rec)
  return { songs, problems }
}
