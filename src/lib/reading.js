import { sayMs } from './pace.js'
import { taleLine, crierFib } from './crier.js'
import { helloOf, flashReveal, tillyReveal, ANSWER, TOWN_TRUE, TOWN_FALSE, TREE_TOP, BABY_ASK, GLOBE_ASK, TREE_ASK, TREE_ASK_HEIGHT, LETTER_ASK, LETTER_ASK_MEMORY, TOWN_ASK, PUFF_ASK, FLIP_ASK } from './hosts.js'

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

// Names said one at a time, like reading down a list.
const listed = options => options.map(o => `${o.label}.`).join(' ')

// What gets read out for a question, and by whom. `plain` is a ready-made line to say if the
// question itself couldn't be recorded. Figgy calls each team up to sing instead.
// Barnaby, Flashbulb and Tilly read theirs in their own boxes on the TV.
export const ASKS_IN_BOX = ['tales', 'portraits', 'globe']
export function readingOf(q) {
  if (q.stop === 'letters') return { who: 'letters', parts: q.remembering ? [LETTER_ASK_MEMORY, ...inParts(q.quote)] : [...inParts(q.quote), LETTER_ASK] }
  if (q.stop === 'lightup') return { who: 'lightup', parts: [TOWN_ASK, ...inParts(q.prompt.replace(/^True or false: /, ''))] }
  // The names in the order they're shown, which is a shuffled one.
  if (q.stop === 'trim') return { who: 'trim', parts: [q.by === 'height' ? TREE_ASK_HEIGHT : TREE_ASK, listed(q.options)] }
  if (q.stop === 'snowball') return { who: 'flip', parts: inParts(q.prompt), plain: FLIP_ASK }
  if (q.stop === 'portraits') return { who: 'portraits', parts: [BABY_ASK] }
  if (q.stop === 'globe') return { who: 'globe', parts: [GLOBE_ASK] }
  if (q.stop === 'jar') return { who: 'jar', parts: inParts(q.prompt), plain: PUFF_ASK }
  if (q.stop === 'tales') return { who: 'tales', parts: inParts(q.prompt) }
  return null
}
// What the same character says when the answer comes up. Miss Puff's names the winners
// (puffReveal) and Figgy's gives the stars (figgyReveal), so theirs come from the TV.
export function answerOf(q) {
  const right = q.options?.find(o => o.id === q.answer), name = right?.label ?? ''
  const say = (who, ...parts) => ({ who, parts: [ANSWER, ...parts] })
  if (q.stop === 'letters') return say('letters', `It was ${name}.`)
  if (q.stop === 'lightup') return say('lightup', q.answer === 'T' ? TOWN_TRUE : TOWN_FALSE)
  if (q.stop === 'trim') return say('trim', TREE_TOP, listed(q.answer.map(id => q.options.find(o => o.id === id)).filter(Boolean)))
  if (q.stop === 'tales') return say('tales', ...taleLine(right, q.options.indexOf(right)), crierFib(q))
  if (q.stop === 'portraits') return say('portraits', flashReveal(q, name))
  if (q.stop === 'globe') return say('globe', tillyReveal(q, name))
  if (q.stop === 'snowball') return say('flip', `${q.answer}!`)
  return null
}
// How long the hello before a stop's first question takes.
export const helloMs = q => helloOf(q).reduce((t, [, line]) => t + sayMs(line), 0)
// Reading aloud doesn't eat into the time to answer.
export const readSeconds = q => Math.ceil((1700 + sayMs((readingOf(q)?.parts ?? []).join(' '))) / 1000)
