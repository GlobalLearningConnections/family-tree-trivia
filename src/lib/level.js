// Fresh recordings come back at very different loudness (some characters are half as loud
// as others). This brings each one level with Grandfather Joe before it's played.
export const TARGET = 0.17 // how loud Joe's narrator clips are, measured the same way
const TOP = 0.84 // nothing louder than this, so it never crackles

// Average loudness of the parts where somebody is talking.
export function loudness(samples, rate) {
  const n = Math.round(rate * 0.05)
  const parts = []
  for (let i = 0; i + n <= samples.length; i += n) {
    let sum = 0
    for (let j = i; j < i + n; j++) sum += samples[j] * samples[j]
    parts.push(sum / n)
  }
  const mean = a => a.reduce((s, x) => s + x, 0) / a.length
  const heard = parts.filter(p => p > 1e-6)
  if (!heard.length) return 0
  const gate = mean(heard) * 0.1
  return Math.sqrt(mean(heard.filter(p => p > gate)))
}

export function levelled(samples, rate) {
  const now = loudness(samples, rate)
  if (!now) return samples
  const gain = Math.min(6, TARGET / now)
  // Peaks bend gently instead of being cut off flat.
  const knee = TOP * 0.7, room = TOP - knee
  return samples.map(s => {
    const x = s * gain, a = Math.abs(x)
    return a <= knee ? x : Math.sign(x) * (knee + room * Math.tanh((a - knee) / room))
  })
}

export function wav(samples, rate) {
  const v = new DataView(new ArrayBuffer(44 + samples.length * 2))
  const word = (at, s) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)))
  word(0, 'RIFF'); v.setUint32(4, 36 + samples.length * 2, true); word(8, 'WAVEfmt ')
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true)
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true)
  word(36, 'data'); v.setUint32(40, samples.length * 2, true)
  samples.forEach((s, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 32767, true))
  return new Blob([v.buffer], { type: 'audio/wav' })
}

// If the browser can't do it, the recording is played as it came.
export async function levelBlob(blob) {
  try {
    const ctx = new OfflineAudioContext(1, 1, 44100)
    const buf = await ctx.decodeAudioData(await blob.arrayBuffer())
    return wav(levelled(buf.getChannelData(0), buf.sampleRate), buf.sampleRate)
  } catch { return blob }
}
