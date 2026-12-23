import { now as clockNow } from './clock.js'
// The night as a list of steps the game master moves through with "Next".
import { STOPS } from './challenges.js'

// `grand` is the grand finale (lib/finale.js), which only changes what follows the last
// question, so a game under way keeps its place. `maps` stops at the village map before every
// round, for a team to choose where to go (lib/chooseStop.js). `route` is what they've chosen so
// far. The stops nobody has chosen yet follow in their usual order, so the night's length never changes.
export function makeSteps(deck, grand = false, { maps = false, route = [] } = {}) {
  const steps = [{ type: 'lobby' }, { type: 'rollcall', stop: 'express' }, { type: 'boarding', stop: 'express' }, { type: 'intro', stop: 'express' }]
  const order = stopOrder(deck, route)
  if (maps && order.length) steps.push({ type: 'map', stop: 'express' })
  for (const id of order) {
    steps.push({ type: 'stop', stop: id })
    for (const q of deck.filter(q => q.stop === id)) steps.push({ type: 'q', stop: id, q: q.id }, { type: 'reveal', stop: id, q: q.id })
    if (id === LAST_STOP) continue
    if (maps) steps.push({ type: 'map', stop: id })
    steps.push({ type: 'train', stop: id })
  }
  if (grand) {
    const g = (type, stop) => ({ type, ...(stop && { stop }), grand: true })
    steps.push(g('rest'), g('home'), g('mailbox', 'mailbox'), g('verdict', 'mailbox'), g('key', 'mailbox'), g('gates', 'northpole'), g('northpole', 'northpole'), g('awards', 'northpole'))
    return steps
  }
  steps.push({ type: 'mailbox', stop: 'mailbox' }, { type: 'key', stop: 'mailbox' }, { type: 'northpole', stop: 'northpole' }, { type: 'awards', stop: 'northpole' })
  return steps
}

// The Midnight Snowball is the last question of the night, whatever anyone chooses.
export const LAST_STOP = 'snowball'
export function stopOrder(deck, route = []) {
  const played = STOPS.map(s => s.id).filter(id => deck.some(q => q.stop === id))
  const chosen = [...new Set(route)].filter(id => played.includes(id) && id !== LAST_STOP)
  return [...chosen, ...played.filter(id => !chosen.includes(id))]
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
