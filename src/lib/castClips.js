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
export const RECORDED = new Set([
  'carols-ah-a-brave-and-bold-performance-bravo-for-trying',
  'carols-bravissimo-five-stars-i-may-weep',
  'carols-bravo-now-audience-how-many-stars',
  'carols-everyone-else-rate-them-1-to-5-stars-on-your-phone',
  'carols-lovely-the-village-is-humming-along',
  'carols-magnifico-what-a-choir',
  'carols-my-baton-is-trembling-stars-please',
  'globe-hmm-is-that-a-nose-or-a-snowflake-let-me-get-closer',
  'globe-hoo-hoo-welcome-to-my-toy-shop-whos-hiding-in-the-snow-globe',
  'globe-nearly-clear-now-tap-that-name-quick-as-a-snowflake',
  'globe-now-where-did-i-put-my-oh-theyre-on-my-face',
  'globe-oh-the-snow-is-settling-i-can-almost-see-who-it-is',
  'jar-one-for-the-jar-and-one-for-me',
  'jar-ooh-a-team-has-locked-in-how-exciting',
  'jar-ooh-i-do-love-a-good-guess',
  'jar-shh-nobody-tell-the-jar-i-had-one',
  'jar-take-your-time-dears-i-am-definitely-not-eating-the-evidence',
  'jar-welcome-to-my-sweet-shop-dears-time-for-peppermint-predictio',
  'pip-hear-ye-hear-ye-roll-call-for-the-christmas-eve-express',
  'portraits-hold-still-little-one-say-cheese',
  'portraits-such-cheeks-such-drama-i-adore-it',
  'portraits-oh-look-at-this-little-face-simply-magnificent',
  'portraits-under-the-cloth-i-go-who-could-it-be',
  'portraits-welcome-to-the-old-photo-studio-now-who-is-this-adorable-bab',
  'tales-ding-ding-the-fib-has-been-found',
  'tales-fibbery-pure-unbelievable-fibbery',
  'tales-ha-a-fib-so-big-it-needs-its-own-sleigh',
  'tales-hear-ye-hear-ye-three-tales-one-fib',
  'tales-hear-ye-two-are-true-one-is-pure-tinsel',
  'tales-oyez-oyez-gather-round-good-villagers',
  'tales-tale-number-1',
  'tales-tale-number-2',
  'tales-tale-number-3',
  'tales-that-one-was-stuffed-fuller-than-a-christmas-stocking',
  'tales-two-true-memories-and-one-little-fib-what-a-joy-to-remember',
  'tales-which-one-is-the-fib',
  'tales-yule-never-believe-it-because-it-was-never-true',
])
const V = 1
export const clipFor = (who, text, have = RECORDED) => {
  const id = clipId(who, text)
  return have.has(id) ? `${import.meta.env.BASE_URL}voice/cast/${id}.mp3?v=${V}` : null
}
