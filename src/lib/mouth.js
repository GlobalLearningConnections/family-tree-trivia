// Moves a character's mouth with the voice you can hear: wide on loud parts, nearly shut on
// quiet ones, closed in the gaps between words and whenever they aren't talking.
import { speaker } from './hostVoice.js'
import { narratorSpeaks } from './narrator.js'

export const STEP = 1 / 12 // seconds each mouth shape holds; quicker than this looks like a flicker

// How loud each moment of a recording is, from 0 (silent) to about 1 (its loud parts).
export function loudParts(samples, rate) {
  const n = Math.round(rate * STEP)
  const out = []
  for (let i = 0; i < samples.length; i += n) {
    const end = Math.min(samples.length, i + n)
    let sum = 0
    for (let j = i; j < end; j++) sum += samples[j] * samples[j]
    out.push(Math.sqrt(sum / (end - i)))
  }
  const loud = [...out].sort((a, b) => a - b)[Math.floor(out.length * 0.9)] || 1
  return out.map(x => x / loud)
}

// 0 closed, 1 half open, 2 open.
export const shape = level => (level < 0.2 ? 0 : level < 0.7 ? 1 : 2)

// For the laptop's own voice, which can't be listened to: an easy, uneven chatter.
const CHATTER = [0.5, 1, 0.5, 0, 0.9, 0.4, 0, 0.6, 1, 0.3, 0.8, 0, 0.5, 0.9, 0.1]
export const chatter = seconds => CHATTER[Math.floor(seconds / 0.14) % CHATTER.length]

// The recording is read separately, so nothing here can change how it sounds.
const heard = new Map() // address => levels, or null while loading or if it can't be read
export function levelsOf(src) {
  if (!heard.has(src)) {
    heard.set(src, null)
    fetch(src).then(r => r.arrayBuffer())
      .then(b => new OfflineAudioContext(1, 1, 22050).decodeAudioData(b))
      .then(b => heard.set(src, loudParts(b.getChannelData(0), b.sampleRate)))
      .catch(() => {})
  }
  return heard.get(src)
}

// The mouth shape right now, or null when this character isn't talking.
export function mouthOf(who) {
  const s = speaker() ?? narratorSpeaks()
  if (s?.who !== who) return null
  const l = s.src && levelsOf(s.src)
  return shape(l ? l[Math.floor(s.seconds / STEP)] ?? 0 : chatter(s.seconds))
}
