// Plays the two recordings of a song together, sample for sample, through the Web
// Audio API, and fades the singer out at the drop. Both start on the same clock tick,
// so they stay in perfect time as long as the two files line up.
let ctx
export const audioCtx = () => (ctx ??= new (window.AudioContext || window.webkitAudioContext)())
export const unlockAudio = () => audioCtx().resume()
export const audioOn = () => ctx?.state === 'running'

// The moment coming out of the speakers right now. currentTime is what has been handed to
// them, which on a TV or Bluetooth speaker can be a good part of a second ahead.
export const heardAt = c => c.currentTime - (c.outputLatency || 0)

const cache = new Map()
export async function decode(blob) {
  if (cache.has(blob)) return cache.get(blob)
  const p = blob.arrayBuffer().then(b => audioCtx().decodeAudioData(b))
  cache.set(blob, p)
  return p
}

export class Mix {
  constructor(vocalBuf, instBuf) { this.v = vocalBuf; this.i = instBuf; this.nodes = null; this.t0 = 0; this.from = 0 }
  // Start both at `from` seconds; fade the singer at `drop`, everything at `end`.
  play(from, drop, end) {
    this.stop()
    const c = audioCtx(), at = c.currentTime + 0.12
    const mk = (buf, g) => { const s = c.createBufferSource(); s.buffer = buf; const gain = c.createGain(); gain.gain.value = g; s.connect(gain).connect(c.destination); return { s, gain } }
    const v = mk(this.v, 1), i = mk(this.i, 0)
    // Only one track is ever heard: the singer's version, then the band alone.
    if (drop != null && drop > from) {
      v.gain.gain.setValueAtTime(1, at + (drop - from) - 0.25); v.gain.gain.linearRampToValueAtTime(0, at + (drop - from) + 0.15)
      i.gain.gain.setValueAtTime(0, at + (drop - from) - 0.25); i.gain.gain.linearRampToValueAtTime(1, at + (drop - from) + 0.15)
    } else { v.gain.gain.value = 0; i.gain.gain.value = 1 }
    if (end != null) for (const n of [v, i]) { const e = at + (end - from); const g = n.gain.gain; g.setValueAtTime(g === v.gain.gain ? 0 : 1, e); g.linearRampToValueAtTime(0, e + 2) }
    v.s.start(at, from); i.s.start(at, from)
    if (end != null) { v.s.stop(at + (end - from) + 2.2); i.s.stop(at + (end - from) + 2.2) }
    this.nodes = [v, i]; this.t0 = at; this.from = from
  }
  // Where in the song we are now, in seconds.
  pos() { return this.nodes ? this.from + Math.max(0, heardAt(audioCtx()) - this.t0) : null }
  playing() { return !!this.nodes }
  stop() { if (this.nodes) for (const n of this.nodes) { try { n.s.stop() } catch { /* not started */ } } this.nodes = null }
}
