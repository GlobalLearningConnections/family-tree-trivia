import { sayMs } from './pace.js'
import { helloOf, BABY_ASK, GLOBE_ASK, TREE_ASK, TREE_ASK_HEIGHT, LETTER_ASK, LETTER_ASK_MEMORY, TOWN_ASK, PUFF_ASK, FLIP_ASK } from './hosts.js'

// Each stop's own character reads its questions aloud, never Father Christmas. Nothing here
// may give away an answer.

// A recording can hold about 400 characters, so a long letter is read in parts, split
// between sentences where it can be.
const MOST = 380
function inParts(quote) {
  const words = (quote ?? '').replace(/\s+/g, ' ').trim()
  if (words.length <= MOST) return words ? [words] : []
  const pieces = words.split(/(?<=[.!?…])\s+/).flatMap(s => (s.length <= MOST ? [s] : s.match(new RegExp(`.{1,${MOST}}(?=\\s|$)|\\S{${MOST}}`, 'g')).map(x => x.trim())))
  return pieces.reduce((out, s) => {
    const last = out[out.length - 1]
    if (last && last.length + s.length < MOST) out[out.length - 1] = `${last} ${s}`
    else out.push(s)
    return out
  }, [])
}

const names = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`)

// What gets read out for a question, and by whom. `plain` is a ready-made line to say if the
// question itself couldn't be recorded. Figgy calls each team up to sing instead.
// Barnaby, Flashbulb and Tilly read theirs in their own boxes on the TV.
export const ASKS_IN_BOX = ['tales', 'portraits', 'globe']
export function readingOf(q) {
  if (q.stop === 'letters') return { who: 'letters', parts: q.remembering ? [LETTER_ASK_MEMORY, ...inParts(q.quote)] : [...inParts(q.quote), LETTER_ASK] }
  if (q.stop === 'lightup') return { who: 'lightup', parts: [TOWN_ASK, ...inParts(q.prompt.replace(/^True or false: /, ''))] }
  // The names in the order they're shown, which is a shuffled one.
  if (q.stop === 'trim') return { who: 'trim', parts: [q.by === 'height' ? TREE_ASK_HEIGHT : TREE_ASK, `${names(q.options.map(o => o.label))}.`] }
  if (q.stop === 'snowball') return { who: 'flip', parts: inParts(q.prompt), plain: FLIP_ASK }
  if (q.stop === 'portraits') return { who: 'portraits', parts: [BABY_ASK] }
  if (q.stop === 'globe') return { who: 'globe', parts: [GLOBE_ASK] }
  if (q.stop === 'jar') return { who: 'jar', parts: inParts(q.prompt), plain: PUFF_ASK }
  if (q.stop === 'tales') return { who: 'tales', parts: inParts(q.prompt) }
  return null
}
// How long the hello before a stop's first question takes.
export const helloMs = q => helloOf(q).reduce((t, [, line]) => t + sayMs(line), 0)
// Reading aloud doesn't eat into the time to answer.
export const readSeconds = q => Math.ceil((1700 + sayMs((readingOf(q)?.parts ?? []).join(' '))) / 1000)
