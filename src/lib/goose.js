// Silly Goose. When somebody shouts out an answer, the host presses "Spoiler". She waddles
// onto the TV, that question is thrown out with no points for anyone, and a fresh one from the
// same stop takes its place, so the round is as long as it was.
//
// It's all timed from the one press: live.at is set to the moment she leaves, so nobody has to
// press anything else and a refresh changes nothing. live.goose = { line, was }.
import { buildDeck } from './deck.js'
import { STOPS } from './challenges.js'
import { helloMs } from './reading.js'
import { GOOSE, GOOSE_SKIP } from './hosts.js'
import { sayMs } from './pace.js'
import { current, goTo, skipIndex } from './night.js'
import { swapQuestion, now } from './store.js'

export const WADDLE_MS = 700 // she's on her way in before she speaks
export const gooseMs = line => WADDLE_MS + sayMs(line) + 1200
const PATIENCE = 15000 // on bad wifi she waits this long for the new question

// Is she on the TV right now? She also stays while the spoiled question is still the one on.
export function gooseOn(data, at = now()) {
  const { goose, at: ends } = data.live ?? {}
  if (!goose) return false
  return at < ends || (!!goose.was && current(data).q?.id === goose.was && at < ends + PATIENCE)
}

// Not for the singing: there's no answer to give away, and every team has a turn.
export function canSpoil(data, at = now()) {
  const { step, q } = current(data)
  return step.type === 'q' && !!q && q.kind !== 'sing' && !gooseOn(data, at)
}

// What a question asks, so the same thing never comes round twice in a night.
const people = q => [...q.about ?? []].sort().join()
export function askedKey(q) {
  switch (q.stop) {
    case 'letters': return `letter:${q.quote}`
    case 'tales': return `tale:${q.options.map(o => o.label).sort().join('|')}`
    case 'jar': case 'snowball': return `number:${q.prompt}`
    // Age and height are different questions about the same people.
    case 'trim': return `trim:${q.by === 'height' ? 'height:' : ''}${people(q)}`
    default: return `${q.stop}:${people(q)}`
  }
}

// Every question a stop could still ask that hasn't been asked tonight and isn't coming up later.
export function spareQuestions({ game, players, links, subs, teams, deck }, stop, seed) {
  const make = (stop, facts = subs ?? []) => buildDeck({ players, links, teams, subs: facts,
    game: { ...game, settings: { ...game.settings, stops: Object.fromEntries(STOPS.map(s => [s.id, { on: s.id === stop, count: 99 }])) } } }, seed)
  const last = stop === 'snowball' && deck.find(x => x.stop === stop)
  const all = last ? [...make('jar').map(x => ({ ...x, stop, bet: last.bet, points: last.points })), ...make(stop, [])] : make(stop)
  const asked = new Set(deck.flatMap(x => [askedKey(x), ...x.asked ?? []]))
  return all.filter(x => x.stop === stop && !asked.has(askedKey(x))).map(noHello)
}
// Without the time for the hello that goes before a stop's first question.
export function noHello(q) {
  const { first, ...rest } = q
  return first ? { ...rest, seconds: q.seconds - Math.ceil(helloMs(q) / 1000) } : q
}

// A new question in place of this one, about somebody who hasn't had many. Null when the
// family's facts have run out.
export function freshQuestion(data, q, seed = Date.now() % 100000) {
  const { deck } = data
  const busy = x => deck.filter(d => d.about?.some(id => x.about?.includes(id))).length
  const [best] = spareQuestions(data, q.stop, seed).map(x => [busy(x), x]).sort((a, b) => a[0] - b[0])
  if (!best) return null
  // This stop's character has said hello already. The people the old one was about have had their turn.
  return { ...best[1], id: `${q.stop}-g${seed.toString(36)}${deck.indexOf(q)}`, greeted: true, asked: [...q.asked ?? [], askedKey(q)], wasAbout: [...q.wasAbout ?? [], ...q.about ?? []] }
}

export async function spoil(data) {
  if (!canSpoil(data)) return false
  const { game: { code }, live } = data, { q } = current(data)
  const fresh = freshQuestion(data, q)
  const n = live.geese ?? 0
  const line = fresh ? GOOSE[n % GOOSE.length] : GOOSE_SKIP
  const goose = { line, was: q.id }
  const after = { ...data, deck: data.deck.map(x => (x.id !== q.id ? x : fresh ?? { ...x, spoiled: true })) }
  const to = fresh ? live.step : skipIndex(data)
  // She goes on first, so nobody sees the new question before it's time.
  if (!await goTo(after, to, { goose, geese: n + 1 }, gooseMs(line))) return false
  const ends = now() + gooseMs(line) - 1500
  await swapQuestion(code, q.id, fresh)
  // The new question took too long to save: give everyone their full time on it.
  if (fresh && now() > ends) await goTo(after, to, { goose, geese: n + 1 }, 1500)
  return true
}
