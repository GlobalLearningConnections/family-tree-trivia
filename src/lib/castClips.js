// The characters' ready-made recordings: every line that never mentions the family.
// Files are public/voice/cast/<id>.mp3, and the id comes from the words themselves, so a
// reworded line falls back to another voice until it's recorded again.
import { SNEAK, POSE, PEER, CHEER, flashOpen, flurryOpen, figgyReveal, PUFF_OPEN, PUFF_GASP } from './hosts.js'
import { OPEN, FIB, GENTLE, ASK, taleLine } from './crier.js'
import { ROLL_OPEN } from './pace.js'

export const LINES = {
  pip: [ROLL_OPEN],
  tales: [...OPEN, ...FIB, GENTLE, ASK, ...[0, 1, 2].map(i => taleLine({ label: '' }, i)[0])],
  jar: [PUFF_OPEN, PUFF_GASP, ...SNEAK],
  portraits: [flashOpen(), ...POSE],
  globe: [flurryOpen(), ...PEER],
  carols: [...CHEER, ...[5, 4, 3, 1].map(figgyReveal)],
}

// The speech bubble can say "ze"; out loud, a plain word is much easier to follow.
const PLAIN = [[/♪/g, ''], [/\bze\b/g, 'the'], [/\bZe\b/g, 'The'], [/\bzis\b/g, 'this'], [/\bZis\b/g, 'This'], [/bébé/g, 'baby'], [/mon petit/g, 'little one']]
export const sayable = text => PLAIN.reduce((t, [a, b]) => t.replace(a, b), text ?? '').replace(/\s+/g, ' ').trim()

export const clipId = (who, text) => `${who}-${sayable(text).toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').slice(0, 60).replace(/^-|-$/g, '')}`

// What has been recorded so far. Bump V after recording a line again.
export const RECORDED = new Set([])
const V = 1
export const clipFor = (who, text, have = RECORDED) => {
  const id = clipId(who, text)
  return have.has(id) ? `${import.meta.env.BASE_URL}voice/cast/${id}.mp3?v=${V}` : null
}
