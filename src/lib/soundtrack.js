// The background music for the night, on the TV laptop. It sits low under the game,
// dips when anyone talks (voice.js), swells while the train travels, and goes silent
// for Cardinal Carol-oke. There are two pieces: `journey` for the ride, and `opening`,
// with the big drums, for the start of the show and the finale. Each has the train's own
// sounds as a second recording, exactly as long as the music and in time with it.
import { audioCtx, audioOn } from './mixer.js'
import { voiceBusy } from './voice.js'

const BASE = import.meta.env.BASE_URL
const V = 2 // raise it whenever a file in public/music is replaced
const PIECES = { journey: ['journey', 'journey-train'], opening: ['opening', 'opening-train'] }

// Places in each recording, in seconds. In `opening` the drums build alone until the
// orchestra lands at `slam`.
export const CUES = {
  journey: { top: 1.5, departure: 16.7 },
  opening: { top: 0, slam: 10.1, theme: 17.7, finale: 65.4 },
}
// Where a piece starts again once it has played through.
const AGAIN = { journey: CUES.journey.top, opening: CUES.opening.theme }

// When the show opens, the drums and orchestra get the room to themselves for this long
// (seconds), and only then does the narrator welcome everyone.
export const OVERTURE = 15

export const musicOn = game => game?.settings?.music !== false
export const DEFAULT_VOLUME = 85
export const musicVolume = game => {
  const v = Number(game?.settings?.musicVolume ?? DEFAULT_VOLUME)
  return Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : DEFAULT_VOLUME
}

// What to play for a TV screen. `cue` jumps to a moment in the piece when the screen
// opens; without one the music simply carries on. `bold` plays at full strength, train
// and all, for that many seconds before settling to `level`.
export function sceneFor(step, q) {
  if (!step) return null
  if (q?.kind === 'sing') return null
  const ride = (level, more) => ({ piece: 'journey', level, train: 0, cue: null, bold: 0, ...more })
  const grand = (level, more) => ride(level, { piece: 'opening', ...more })
  const { departure } = CUES.journey, { top, slam, finale } = CUES.opening
  switch (step.type) {
    case 'lobby': return grand(0.5, { cue: top, bold: OVERTURE })
    case 'home': case 'train': return ride(1, { cue: departure, train: 1 })
    // The narrator speaks first on these two, and the orchestra lands as he finishes.
    case 'key': return grand(0.9, { cue: slam - 3 })
    case 'gather': return grand(0.9, { cue: top }) // the drums, all the way to the key
    case 'gates': return grand(0.9, { train: 1 }) // the winners drive the train through
    case 'northpole': return grand(0.9, { cue: finale - 6.5 })
    case 'awards': return grand(0.55)
    case 'rollcall': case 'boarding': case 'intro': return ride(0.35)
    case 'mailbox': return ride(0.4)
    case 'verdict': return ride(0.25)
    case 'map': case 'stop': return ride(0.45)
    default: return ride(0.35)
  }
}

// How loud, given the volume setting and whether somebody is talking.
export const DUCK = 0.3
export const DUCKED_MAX = 0.16
export function gainFor(scene, volume, busy) {
  if (!scene) return 0
  const full = scene.level * (volume / 100)
  return busy ? Math.min(full * DUCK, DUCKED_MAX) : full
}

// Files are fetched once and kept, so the curtain can fetch them before the show starts.
const files = new Map(), buffers = new Map()
const once = (map, key, get) => {
  if (!map.has(key)) {
    const p = get()
    p.catch(() => map.delete(key)) // a dropped connection can try again
    map.set(key, p)
  }
  return map.get(key)
}
const fetchFile = name => once(files, name, () => fetch(`${BASE}music/${name}.mp3?v=${V}`)
  .then(r => { if (!r.ok) throw new Error(`music ${r.status}`); return r.arrayBuffer() }))
const load = name => once(buffers, name, () => fetchFile(name).then(b => audioCtx().decodeAudioData(b.slice(0))))
export const fetchMusic = () => { for (const name of Object.values(PIECES).flat()) fetchFile(name).catch(() => {}) }
const loadPiece = ([music, train]) => Promise.all([load(music), load(train).catch(() => null)])

const ramp = (param, to, secs) => {
  const t = audioCtx().currentTime
  param.cancelScheduledValues(t)
  param.setTargetAtTime(to, t, Math.max(0.01, secs / 3))
}

const FADE = 1.6 // when the music jumps to another moment
const LAP = 2 // overlap when a piece starts again

// One piece of music playing round and round, with its train layer if it has one.
class Piece {
  constructor(name, bufs, from, out) {
    const c = audioCtx()
    this.name = name; this.bufs = bufs; this.out = out; this.again = from; this.nodes = []
    this.fade = c.createGain(); this.fade.gain.value = 0; this.fade.connect(out)
    this.trainGain = c.createGain(); this.trainGain.gain.value = 0; this.trainGain.connect(this.fade)
    this.spin(c.currentTime + 0.05, from, 0.05)
    ramp(this.fade.gain, 1, FADE)
  }
  // Start one lap; `keepGoing` books the next one well before this one ends.
  spin(at, from, rise = LAP) {
    const c = audioCtx(), len = this.bufs[0].duration
    const lap = c.createGain()
    lap.gain.setValueAtTime(0, at); lap.gain.linearRampToValueAtTime(1, at + rise)
    const end = at + len - from
    lap.gain.setValueAtTime(1, end - LAP); lap.gain.linearRampToValueAtTime(0, end)
    lap.connect(this.fade)
    const lapTrain = c.createGain(); lapTrain.connect(this.trainGain)
    this.bufs.forEach((buf, i) => {
      if (!buf) return
      const s = c.createBufferSource(); s.buffer = buf
      s.connect(i === 0 ? lap : lapTrain); s.start(at, from); s.stop(end)
      s.onended = () => { this.nodes = this.nodes.filter(n => n !== s) }
      this.nodes.push(s)
    })
    this.end = end
  }
  keepGoing() { if (audioCtx().currentTime > this.end - LAP - 5) this.spin(this.end - LAP, this.again) }
  train(level) { ramp(this.trainGain.gain, level, level ? 0.6 : 1.5) }
  stop() {
    ramp(this.fade.gain, 0, FADE)
    const t = audioCtx().currentTime + FADE * 2
    for (const s of this.nodes) { try { s.stop(t) } catch { /* already over */ } }
    setTimeout(() => this.fade.disconnect(), FADE * 2000 + 200)
  }
}

export class Soundtrack {
  constructor() {
    this.master = audioCtx().createGain(); this.master.gain.value = 0
    this.master.connect(audioCtx().destination)
    this.scene = null; this.volume = 0; this.piece = null; this.target = null; this.want = 0; this.boldUntil = 0
    this.timer = setInterval(() => this.tick(), 120)
    for (const p of Object.values(PIECES)) loadPiece(p).catch(() => {})
  }
  setVolume(v) { this.volume = v; this.tick() }
  async show(scene) {
    const mine = ++this.want
    if (!scene) { this.scene = null; this.tick(); return this.drop() }
    const fresh = this.piece?.name !== scene.piece || scene.cue != null
    if (fresh) {
      let bufs
      try { bufs = await loadPiece(PIECES[scene.piece]) }
      catch { return } // no music is better than a broken night
      if (mine !== this.want) return
      this.piece?.stop()
      this.piece = new Piece(scene.piece, bufs, scene.cue ?? AGAIN[scene.piece], this.master)
    }
    this.scene = scene
    this.boldUntil = scene.bold ? audioCtx().currentTime + scene.bold : 0
    // Later laps skip the opening build, but the train always pulls out of the station again.
    this.piece.again = scene.train ? scene.cue : AGAIN[scene.piece]
    this.trainLevel = null
    this.tick()
  }
  drop() { this.piece?.stop(); this.piece = null }
  tick() {
    if (audioOn()) this.piece?.keepGoing()
    const busy = voiceBusy()
    const bold = audioCtx().currentTime < this.boldUntil
    const scene = this.scene && bold ? { ...this.scene, level: 1, train: 1 } : this.scene
    if (scene && this.piece && scene.train !== this.trainLevel) this.piece.train(this.trainLevel = scene.train)
    const g = gainFor(scene, this.volume, busy)
    if (g === this.target) return
    this.target = g
    ramp(this.master.gain, g, busy ? 0.35 : bold ? 0.05 : 1.2) // dip quickly, come back gently, open with a bang
  }
  close() {
    this.want++; clearInterval(this.timer); this.drop()
    const m = this.master; ramp(m.gain, 0, 0.5); setTimeout(() => m.disconnect(), 4000)
  }
}
