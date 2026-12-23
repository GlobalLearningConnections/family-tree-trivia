// Moving the night forward. Used by the game master panel.
import { moveLive } from './store.js'
import { screenOf } from './ops.js'
import { now } from './clock.js'
import { makeSteps } from './steps.js'
import { totals, trainOrder } from './score.js'
import { grandOn, restIndex, SCROLLS } from './finale.js'
import { planOf, chooserAt, choiceAt } from './chooseStop.js'

const OPENED = 3 // how to play

export function current(data) {
  const steps = makeSteps(data.deck ?? [], grandOn(data.game), planOf(data))
  const step = steps[data.live?.step ?? 0] ?? steps[0]
  const q = step.q ? data.deck.find(x => x.id === step.q) : null
  return { steps, step, q }
}

// The North Pole castle is locked in ice until the winners bring it the Golden Key. This only
// reads where the night is, so going Back freezes it again and so does a new game.
const THAWED = ['gates', 'northpole', 'awards']
export const isFrozen = data => !data?.live || !THAWED.includes(current(data).step.type)

// `wait` holds the next screen back that long, while Silly Goose is on (lib/goose.js).
export async function goTo(data, idx, extra, wait = 0) {
  const { steps } = current(data)
  // A run-through stays inside its own stop, whoever presses the buttons. Going past its last
  // screen finishes it.
  // A game that opened the easy way (lib/opening.js) never goes Back into the old lobby.
  const { start = firstStep(data), end = steps.length - 1 } = data.game.preview ?? {}
  // A question Silly Goose threw out isn't shown again, going either way.
  const thrown = i => data.deck?.some(q => q.spoiled && q.id === steps[i]?.q)
  const way = idx < data.live.step ? -1 : 1
  while (thrown(idx)) idx += way
  if (data.game.preview && idx > end) return moveLive(data.game.code, screenOf(data.live), { over: true })
  let i = Math.max(start, Math.min(end, idx))
  // Nothing but "Finish the game" goes past the last question.
  const rest = restIndex(steps)
  if (!data.game.preview && !extra && rest >= 0 && data.live.step <= rest) i = Math.min(i, rest)
  const st = steps[i]
  const t = now() + wait
  const patch = { step: i, at: t, endsAt: null, pausedLeft: null, singAt: null, playAt: null, readAt: null, rulesAt: null, roll: null, pullIn: null, studioQ: null, studioCmd: null, trainTip: null, goose: null, pick: null, maps: planOf(data).maps, ...(data.game.preview && { over: null }), q: st.type === 'q' ? st.q : null, ...extra }
  if (st.grand && st.type === 'mailbox') {
    patch.q = SCROLLS
    // Going back to it keeps the scrolls that are in.
    if (data.live.step < i) { const { [SCROLLS]: _, ...votes } = data.live.votes ?? {}; Object.assign(patch, { votes, dropped: null }) }
  }
  Object.assign(patch, { chooser: null, more: null, nudge: null, pickAt: null })
  if (patch.maps && ['intro', 'map'].includes(st.type)) {
    patch.chooser = chooserAt({ ...data, live: { ...data.live, ...patch } }, st.stop)?.team.id ?? null
    // The first crew aboard can choose while everyone hears how to play. That choice stands.
    if (st.type === 'map' && steps[data.live.step].type === 'intro' && data.live.rulesAt) patch.pullIn = true
    if (st.type === 'map' && steps[data.live.step].type === 'intro') { delete patch.pick; delete patch.pickAt }
  }
  if (st.type === 'q') {
    const q = data.deck.find(x => x.id === st.q)
    patch.endsAt = t + q.seconds * 1000
  }
  if (st.type === 'reveal') patch.revealed = { ...data.live.revealed, [st.q]: true }
  if (st.type === 'train') {
    const live = { ...data.live, ...patch }
    const { sum } = totals(data.deck, live, data.teams)
    patch.history = [...(data.live.history ?? []).filter(h => h.stop !== st.stop), { stop: st.stop, order: trainOrder(sum, data.teams).map(t => t.id) }]
  }
  // Only from the screen this remote was showing, so a phone and a computer can both be remotes.
  return moveLive(data.game.code, screenOf(data.live), patch)
}

// For a moment after the screen changes the buttons rest. If the host's other remote just
// moved the night on, a press meant for the last screen doesn't skip this one.
export const REST_MS = 1200
// They also rest while Silly Goose is on, because the screen after hers hasn't started yet.
export const resting = (data, at = now()) => Math.abs(at - data.live.at) < REST_MS || (!!data.live.goose && at < data.live.at)
// Can Next be pressed? The last question waits for "Finish the game", and the map for a stop.
export const canGoOn = data => {
  const { steps, step } = current(data)
  return step.type !== 'rest' && !(step.type === 'map' && choiceAt(data).choices.length > 0) && data.live.step < steps.length - 1
}
export const firstStep = data => (data.live.opening ? OPENED : 0)

// The host's button. It works at any time, and remembers where the night was in case it was
// pressed by mistake.
export const finishGame = data => goTo(data, restIndex(current(data).steps) + 1, { finishFrom: data.live.step })
export function backIndex(data) {
  const { step } = current(data), i = data.live.step
  if (step.type === 'home') return data.live.finishFrom ?? i - 1
  // Pip's thinking runs on to the key by itself, so Back goes to the mailbox before it.
  return step.grand && step.type === 'key' ? i - 2 : i - 1
}

// Skip a question: jump past its reveal without scoring it.
export function skipIndex(data) {
  const { steps, step } = current(data)
  const i = data.live.step
  if (step.type === 'q' && steps[i + 1]?.type === 'reveal') return i + 2
  return i + 1
}
