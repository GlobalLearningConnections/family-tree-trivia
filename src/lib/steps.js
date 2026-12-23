import { now as clockNow } from './clock.js'
// The night as a list of steps the game master moves through with "Next".
import { STOPS } from './challenges.js'

// `grand` is the grand finale (lib/finale.js), which only changes what follows the last
// question, so a game under way keeps its place.
export function makeSteps(deck, grand = false) {
  const steps = [{ type: 'lobby' }, { type: 'rollcall', stop: 'express' }, { type: 'boarding', stop: 'express' }, { type: 'intro', stop: 'express' }]
  for (const s of STOPS) {
    const qs = deck.filter(q => q.stop === s.id)
    if (!qs.length) continue
    steps.push({ type: 'stop', stop: s.id })
    for (const q of qs) steps.push({ type: 'q', stop: s.id, q: q.id }, { type: 'reveal', stop: s.id, q: q.id })
    if (s.id !== 'snowball') steps.push({ type: 'train', stop: s.id })
  }
  if (grand) {
    const g = (type, stop) => ({ type, ...(stop && { stop }), grand: true })
    steps.push(g('rest'), g('home'), g('mailbox', 'mailbox'), g('key', 'mailbox'), g('gates', 'northpole'), g('northpole', 'northpole'), g('awards', 'northpole'))
    return steps
  }
  steps.push({ type: 'mailbox', stop: 'mailbox' }, { type: 'key', stop: 'mailbox' }, { type: 'northpole', stop: 'northpole' }, { type: 'awards', stop: 'northpole' })
  return steps
}

export function clueIndex(q, live, now = clockNow()) {
  if (q.kind !== 'clues') return 0
  const per = (q.seconds * 1000) / q.clues.length
  return Math.min(q.clues.length - 1, Math.floor((now - live.at) / per))
}

export function timeLeft(live, now = clockNow()) {
  if (!live?.endsAt) return null
  if (live.pausedLeft != null) return live.pausedLeft
  return Math.max(0, Math.ceil((live.endsAt - now) / 1000))
}
