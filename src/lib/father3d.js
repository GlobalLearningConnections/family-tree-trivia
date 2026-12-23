// The moving 3D Father Christmas (components/FatherChristmas.jsx). He's an old winter wizard
// all night, and Santa from "Christmas is saved!" on. Every clip is a small silent video made
// to fit one of his recordings (tools/father3d). Anything without its own, like a line typed
// by the host, gets the general talking clip.
import { speaker } from './hostVoice.js'
import { visiting, narratorSpeaks, GOODNIGHT, SWEEP_MS } from './narrator.js'
import { fetchClips } from './orion3d.js'
import BOOK from './father3dBook.json'

export { BOOK }
export const TALK = 'talk', SANTA_TALK = 'santa-talk', WAIT = 'wait' // WAIT: between lines
export const TURNS_AT = 4.3 // seconds into the northpole line: "Christmas is saved!"
// A clip that was made again has a new address, because browsers keep the old copy.
export const clipAddress = name => `${import.meta.env.BASE_URL}art/father3d/${name}.mp4${BOOK.clips[name]?.v ? `?v=${BOOK.clips[name].v}` : ''}`

// voice/narrator/stop-letters.mp3?v=6 => stop-letters. Any new recording works the same way: with
// a clip of its name he fits the words, and without one he does the general talking.
const nameOf = src => /\/voice\/(?:[\w-]+\/)*([\w-]+)\.mp3/.exec(src ?? '')?.[1]
export function clipOf(src, santa) {
  const name = nameOf(src)
  if (name === 'northpole') return name
  if (santa) return /^awards/.test(name) ? name : SANTA_TALK
  if (src === WAIT) return WAIT in BOOK.clips ? WAIT : TALK
  return name in BOOK.clips && !/^awards/.test(name) ? name : TALK
}

// The last words of the night wait their turn behind the awards, so the screen says when
// he's on his way.
let calling = 0
export function callFather(then) {
  calling = performance.now() + SWEEP_MS + 1500
  const t = setTimeout(then, SWEEP_MS)
  return () => { clearTimeout(t); calling = 0 }
}

// Is he here, what is he saying and how far into it is he? Null when he isn't. `busy` is a
// round being played: then a line from the host's sound board is only his voice, or it would
// hide the question and the clock. `stays` keeps him here for a whole scene, whichever of his
// lines is playing (hostVoice.js playLine('father', ...)) and in between them.
export function fatherNow({ busy = false, stays = false } = {}) {
  const v = visiting()
  if (v) {
    if (v.asked && busy) return null
    return { src: v.src, seconds: narratorSpeaks()?.seconds ?? null }
  }
  const s = speaker()
  if (s?.who === 'father' && (stays || s.src === GOODNIGHT.src)) { calling = 0; return { src: s.src, seconds: s.seconds } }
  if (stays) return { src: WAIT, seconds: null }
  return performance.now() < calling ? { src: GOODNIGHT.src, seconds: null } : null
}

// Fetched one at a time, in the order the night needs them, after the page itself.
let packing = null
export function packFather() {
  const first = [TALK, WAIT, ...Object.keys(BOOK.clips).filter(n => n.startsWith('ride-'))]
  const order = [...new Set([...first, ...Object.keys(BOOK.clips)])]
  packing ??= fetchClips(order.map(clipAddress))
}
