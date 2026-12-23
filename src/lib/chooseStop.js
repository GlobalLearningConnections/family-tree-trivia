// The village map between rounds. The building that was just played goes dark, and the team
// that won the round chooses the next one. The host taps their choice on their phone.
//
// live.route holds the stops in the order they were chosen, and live.maps whether this game
// stops at the map. Both are saved with the game, so a refresh changes nothing.
// settings.winnersChoose switched off plays the stops in their usual order.
import { setLive, updateGame, now } from './store.js'
import { LAST_STOP, stopOrder } from './steps.js'
import { totals, trainOrder } from './score.js'
import { current, goTo } from './night.js'

// The station's screens before the first map. Until they're over, the switch decides.
// After that a game keeps what it started with, so a game under way never loses its place.
const OPENING = 4
export const choosesOn = game => game?.settings?.winnersChoose !== false
export function planOf({ game, live }) {
  // A run-through is one stop on its own, with nothing to choose.
  if (game?.preview) return { maps: false, route: [] }
  return { maps: (live?.step ?? 0) < OPENING ? choosesOn(game) : !!live?.maps, route: live?.route ?? [] }
}

// Who chooses: the team with the most points in the round. If that's a tie, or nobody
// scored, it's whichever of them is furthest back on the train. Before the first round it's
// the team at the front, who boarded first.
export function chooserAt({ deck, live, teams }, stop) {
  if (!teams?.length) return null
  const { sum, byStop } = totals(deck, live, teams)
  const train = trainOrder(sum, teams)
  if (stop === 'express') return { team: train[0], why: train[0].boardedAt != null ? 'boarded' : 'first' }
  const points = t => byStop[stop]?.[t.id] ?? 0
  const best = Math.max(...teams.map(points))
  const top = best > 0 ? train.filter(t => points(t) === best) : train
  return { team: top.at(-1), why: best <= 0 ? 'nobody' : top.length > 1 ? 'tie' : 'won' }
}

const started = ({ deck, live }, id) => deck.some(q => q.stop === id && live.revealed?.[q.id])

// Everything about the map on screen now.
// done: stops with their lights out. just: the one going out now. choices: where they can go.
// picked: the host's tap, waiting for "Go". final: only the Midnight Snowball is left.
export function choiceAt(data) {
  const { steps, step } = current(data)
  const i = data.live.step, { route } = planOf(data)
  const stopsIn = list => list.filter(s => s.type === 'stop').map(s => s.stop)
  const before = stopsIn(steps.slice(0, i)), after = stopsIn(steps.slice(i))
  const next = after[0] ?? null
  // Going Back past a map that was already answered: that answer still stands.
  const decided = !!next && route.includes(next)
  const played = after.filter(id => id !== LAST_STOP && started(data, id))
  const open = after.filter(id => id !== LAST_STOP && (!played.includes(id) || (decided && id === next)))
  const final = !open.length && next === LAST_STOP
  const choices = final ? [LAST_STOP] : open
  const picked = choices.includes(data.live.pick) ? data.live.pick : decided && choices.includes(next) ? next : choices.length === 1 ? choices[0] : null
  return { before, played, next, decided, choices, picked, final, just: step.stop === 'express' ? null : step.stop, done: [...before, ...played.filter(id => !choices.includes(id))], chooser: chooserAt(data, step.stop) }
}

export const pickStop = (data, id) => setLive(data.game.code, { pick: id, pickAt: now() })

// ---- The clock ----
// The team picks on their own phone and has ten seconds once they've been called. Picking
// early only lines up the next stop: the map still takes the time it takes. If nobody picks,
// the game does, so the night never waits. The TV moves things along (useMapClock in Tv.jsx).
export const CHOOSE_MS = 10000
export const CALL_MS = 1800 // the team is called before their time starts
export const LIGHTS_MS = 3200 // first, the lights go out where everyone has just been
export const PULL_IN_MS = 7600 // after the grand train ride: close up on the station, then back
export const SHOW_MS = 4000 // the choice glows on the map before the train leaves
export function mapClock(data, at = now()) {
  const { live } = data, { just, choices, picked, chooser } = choiceAt(data)
  const from = live.at + (just ? LIGHTS_MS : live.pullIn ? PULL_IN_MS : 0) + CALL_MS
  // Nothing to decide, or it was decided before the map came up.
  const settled = choices.length < 2 || (!!picked && live.pickAt != null && live.pickAt < live.at)
  const ends = settled ? from : from + CHOOSE_MS + (live.more ?? 0)
  return { settled, open: !settled && at < ends, left: settled ? 0 : Math.min(Math.ceil((CHOOSE_MS + (live.more ?? 0)) / 1000), Math.max(0, Math.ceil((ends - at) / 1000))), called: at >= from - CALL_MS, over: at >= ends, go: at >= ends + SHOW_MS, picked, choices, chooser }
}
export const moreTime = data => setLive(data.game.code, { more: (data.live.more ?? 0) + 10000 })

// The night with this stop next. Stops already played stay played.
function routeWith(data, id) {
  const { before, played, next, decided } = choiceAt(data)
  if (id === next && decided) return planOf(data).route
  return [...before, ...played.filter(p => p !== id), id].filter(p => p !== LAST_STOP)
}

export function chooseStop(data, id) {
  const route = routeWith(data, id)
  const { steps } = current({ ...data, live: { ...data.live, route } })
  const at = steps.findIndex(s => s.type === 'stop' && s.stop === id)
  // The train leaves the last stop first. From the station it goes straight there.
  return goTo({ ...data, live: { ...data.live, route } }, steps[at - 1]?.type === 'train' ? at - 1 : at, { route })
}

// The screens that are certain to come next. It ends at a map nobody has answered yet, so no
// recording is made for a stop until it's chosen.
export function knownAhead(data) {
  const i = data.live.step ?? 0
  const { step } = current(data)
  // Before the game is on, the questions and the teams can still change.
  if (data.live.opening && data.live.opening.stage !== 'done') return []
  let { steps } = current(data)
  let { route } = planOf(data)
  if (step.type === 'map') {
    const { picked } = choiceAt(data)
    if (picked) { route = routeWith(data, picked); steps = current({ ...data, live: { ...data.live, route } }).steps }
  }
  const order = stopOrder(data.deck, route)
  const open = steps.findIndex((s, k) => {
    if (k < i || s.type !== 'map') return false
    const n = steps.slice(k).find(x => x.type === 'stop')?.stop
    if (!n || n === LAST_STOP || route.includes(n)) return false
    return order.slice(order.indexOf(n)).filter(id => id !== LAST_STOP).length > 1
  })
  return steps.slice(i, open < 0 ? undefined : open)
}

// The Settings switch, which also works in the middle of a game: the night stays on the
// same screen, and the rounds already played stay in the order they were chosen.
export async function switchChoosing(data, on) {
  const { game, live } = data
  if (live && live.step >= OPENING && !!live.maps !== on) {
    const { steps } = current(data)
    // Without maps, a night waiting at one moves on to the train.
    const here = steps[live.step].type === 'map' ? steps[live.step + 1] : steps[live.step]
    const route = steps.slice(0, live.step + 1).filter(s => s.type === 'stop' && s.stop !== LAST_STOP).map(s => s.stop)
    const moved = { ...data, live: { ...live, maps: on, route } }
    const step = current(moved).steps.findIndex(s => s.type === here.type && s.stop === here.stop && s.q === here.q)
    if (here === steps[live.step]) await setLive(game.code, { maps: on, route, step })
    else await goTo(moved, step, { route })
  }
  return updateGame(game.code, { settings: { winnersChoose: on } })
}
