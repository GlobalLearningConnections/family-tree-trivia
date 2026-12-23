// The host's own say in each round, from the remote: how many questions it has, which ones,
// and in what order. If they choose nothing, the game's own picks stand.
//
// Only questions after the screen that's on now can change. The night is a list of steps and
// live.step is a place in it, so anything added or taken away has to come later than that.
import { STOPS } from './challenges.js'
import { current } from './night.js'
import { choiceAt } from './chooseStop.js'
import { spareQuestions, noHello } from './goose.js'
import { rollsUp, readyAt } from './arrival.js'
import { helloMs } from './reading.js'
import { uid } from './ops.js'
import { planRound } from './store.js'

// One song for each team, and one last question: their number stays as it is.
export const FIXED = ['carols', 'snowball']

// A round that can still change: what's been asked, and what's coming. Null once it's over.
export function roundOf(data, stop) {
  const { steps } = current(data), step = data.live.step
  const at = steps.flatMap((s, i) => (s.type === 'q' && s.stop === stop ? [i] : []))
  if (!at.length || step > at.at(-1) + 1) return null
  const pick = f => at.filter(f).map(i => data.deck.find(q => q.id === steps[i].q))
  return { stop, asked: pick(i => i <= step), next: pick(i => i > step) }
}
export const openRounds = data => STOPS.map(s => roundOf(data, s.id)).filter(Boolean)
// The round to show first: the one being played, or else the one that's been chosen next.
export function roundNow(data) {
  const { step } = current(data)
  if (step.type === 'map') return choiceAt(data).picked
  return step.stop && roundOf(data, step.stop) ? step.stop : null
}

// Everyone who has had a question about them tonight, which is also when their phone went
// quiet. One that was skipped or spoiled counts, because everybody heard their name.
export function hadOne(data) {
  const { steps } = current(data)
  const seen = new Set(steps.slice(0, data.live.step + 1).filter(s => s.type === 'q').map(s => s.q))
  return new Set(data.deck.flatMap(q => [...(seen.has(q.id) || data.live.revealed?.[q.id] ? q.about ?? [] : []), ...q.wasAbout ?? []]))
}
// The people in a question. Each name is green or red by itself, so a line-up of several
// people shows who in it is new. `before` are the questions ahead of it in the queue.
export function whoIn(data, q, before = [], had = hadOne(data)) {
  const queued = new Set(before.flatMap(x => x.about ?? []))
  return (q.about ?? []).map(id => ({ id, name: data.players.find(p => p.id === id)?.name ?? '?', why: had.has(id) ? 'had one' : queued.has(id) ? 'already in line' : null }))
}

// What else this stop could ask, with new people first.
export function choicesFor(data, round, seed = 1) {
  const had = hadOne(data)
  const red = q => { const w = whoIn(data, q, round.next, had); return w.length ? w.filter(x => x.why).length / w.length : 0 }
  return spareQuestions(data, round.stop, seed).map(q => [red(q), q]).sort((a, b) => a[0] - b[0]).map(x => x[1])
}
export const newId = q => ({ ...q, id: `${q.stop}-p${uid(6)}` })

// About how many minutes: the whole clock for each question, its answer, and for a round that
// hasn't begun, the way there and the map after it.
const ANSWER_S = { lightup: 6, tales: 20, trim: 16 }
const SONG_S = 90 // the clock on a song is only there for safety
export function minutesFor(data, { stop, asked }, next) {
  const s = next.reduce((t, q) => t + (q.kind === 'sing' ? SONG_S : noHello(q).seconds + (ANSWER_S[stop] ?? 12)), 0)
  const around = asked.length ? 0 : (rollsUp(data) ? readyAt(stop) / 1000 : 10) + 25
  return Math.max(1, Math.round((s + around) / 60))
}

// Saves the rest of a round. False if the night has moved on since it was on the screen.
export async function saveRound(data, stop, next) {
  const round = roundOf(data, stop)
  if (!round || (!next.length && !round.asked.length)) return false
  if (next.some(q => round.asked.some(a => a.id === q.id))) return false
  // In a game with the short arrivals, the first question carries the character's hello.
  const short = data.deck.some(q => q.first)
  const to = next.map((q, i) => {
    const { greeted, ...plain } = noHello(q)
    if (i || !short || round.asked.length) return { ...plain, greeted: true }
    const hi = { ...plain, first: true }
    return { ...hi, seconds: hi.seconds + Math.ceil(helloMs(hi) / 1000) }
  })
  await planRound(data.game.code, stop, round.next.map(q => q.id), to)
  return true
}
