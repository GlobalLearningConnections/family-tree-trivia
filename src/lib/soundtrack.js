// The background music for the night, on the TV laptop. It sits low under the game,
// dips when anyone talks (voice.js), swells while the train travels, and goes silent
// for Cardinal Carol-oke. The train's own sounds are a second recording, exactly as
// long as the music and in time with it, that is only turned up on the move.
import { audioCtx, audioOn } from './mixer.js'
import { voiceBusy } from './voice.js'

const BASE = import.meta.env.BASE_URL
const V = 2 // raise it whenever a file in public/music is replaced
const FILES = { music: 'journey', train: 'journey-train' }

// Places in the journey recording, in seconds.
export const CUES = { top: 1.5, departure: 16.7, theme: 32, finale: 79.6 }

export const musicOn = game => game?.settings?.music !== false
export const DEFAULT_VOLUME = 85
export const musicVolume = game => {
  const v = Number(game?.settings?.musicVolume ?? DEFAULT_VOLUME)
  return Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : DEFAULT_VOLUME
}

// What to play for a TV screen. `cue` jumps to a moment in the music when the screen
// opens; without one the music simply carries on.
export function sceneFor(step, q) {
  if (!step) return null
  if (q?.kind === 'sing') return null
  const play = (level, cue = null, train = 0) => ({ level, train, cue })
  switch (step.type) {
    case 'train': return play(1, CUES.departure, 1)
    case 'key': return play(0.9, CUES.finale)
    case 'northpole': return play(0.9, CUES.theme)
    case 'awards': return play(0.55)
    case 'lobby': return play(0.5)
    case 'rollcall': case 'boarding': case 'intro': return play(0.35)
    case 'mailbox': return play(0.4)
    case 'stop': return play(0.45)
    default: return play(0.35)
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

const buffers = new Map()
const load = name => {
  if (!buffers.has(name)) {
    const p = fetch(`${BASE}music/${FILES[name]}.mp3?v=${V}`)
      .then(r => { if (!r.ok) throw new Error(`music ${r.status}`); return r.arrayBuffer() })
      .then(b => audioCtx().decodeAudioData(b))
    p.catch(() => buffers.delete(name)) // a dropped connection can try again
    buffers.set(name, p)
  }
  return buffers.get(name)
}

const ramp = (param, to, secs) => {
  const t = audioCtx().currentTime
  param.cancelScheduledValues(t)
  param.setTargetAtTime(to, t, Math.max(0.01, secs / 3))
}

const FADE = 1.6 // when the music jumps to another moment
const LAP = 2 // overlap when a piece starts again

// One piece of music playing round and round, with its train layer if it has one.
class Piece {
  constructor(bufs, from, out) {
    const c = audioCtx()
    this.bufs = bufs; this.out = out; this.again = from; this.nodes = []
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
    this.scene = null; this.volume = 0; this.piece = null; this.target = null; this.want = 0
    this.timer = setInterval(() => this.tick(), 120)
    load('music').catch(() => {}); load('train').catch(() => {})
  }
  setVolume(v) { this.volume = v; this.tick() }
  async show(scene) {
    const mine = ++this.want
    this.scene = scene
    if (!scene) { this.tick(); return this.drop() }
    if (!this.piece || scene.cue != null) {
      let bufs
      try { bufs = await Promise.all([load('music'), load('train').catch(() => null)]) }
      catch { return } // no music is better than a broken night
      if (mine !== this.want) return
      this.piece?.stop()
      this.piece = new Piece(bufs, scene.cue ?? CUES.top, this.master)
    }
    // After the cued moment, later laps play from the top unless the train is moving.
    this.piece.again = scene.train ? scene.cue : CUES.top
    this.piece.train(scene.train)
    this.tick()
  }
  drop() { this.piece?.stop(); this.piece = null }
  tick() {
    if (audioOn()) this.piece?.keepGoing()
    const busy = voiceBusy()
    const g = gainFor(this.scene, this.volume, busy)
    if (g === this.target) return
    this.target = g
    ramp(this.master.gain, g, busy ? 0.35 : 1.2) // dip quickly, come back gently
  }
  close() {
    this.want++; clearInterval(this.timer); this.drop()
    const m = this.master; ramp(m.gain, 0, 0.5); setTimeout(() => m.disconnect(), 4000)
  }
}
