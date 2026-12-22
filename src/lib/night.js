// Moving the night forward. Used by the game master panel.
import { setLive } from './store.js'
import { now } from './clock.js'
import { makeSteps } from './steps.js'
import { totals, trainOrder } from './score.js'

export function current(data) {
  const steps = makeSteps(data.deck ?? [])
  const step = steps[data.live?.step ?? 0] ?? steps[0]
  const q = step.q ? data.deck.find(x => x.id === step.q) : null
  return { steps, step, q }
}

export async function goTo(data, idx) {
  const { steps } = current(data)
  const i = Math.max(0, Math.min(steps.length - 1, idx))
  const st = steps[i]
  const t = now()
  const patch = { step: i, at: t, endsAt: null, pausedLeft: null, singAt: null, playAt: null, readAt: null, studioQ: null, studioCmd: null, trainTip: null, q: st.type === 'q' ? st.q : null }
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
  return setLive(data.game.code, patch)
}

// Skip a question: jump past its reveal without scoring it.
export function skipIndex(data) {
  const { steps, step } = current(data)
  const i = data.live.step
  if (step.type === 'q' && steps[i + 1]?.type === 'reveal') return i + 2
  return i + 1
}
