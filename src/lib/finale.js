// The grand finale: what happens after the last question. The night waits until the host
// presses "Finish the game". Then the train goes home to town, the mailbox counts every
// team's lines, the Golden Key names the winners, and they lead the train through the gates
// to the party at the North Pole. settings.grandFinale switched off gives the short ending.
import { leadersOf, scoreQuestion, totals } from './score.js'
import { singScore } from './songs.js'
import { STOPS } from './challenges.js'

export const grandOn = game => game?.settings?.grandFinale !== false

const SEALED = new Set(['rest', 'home', 'mailbox'])
// The scores stay secret from the last question until the Golden Key.
export const isSealed = step => !!step?.grand && SEALED.has(step.type)
export const begun = step => !!step?.grand && step.type !== 'rest'
// Once the key has named the winners, points can't change them.
export const isFinal = step => begun(step) && !SEALED.has(step.type)

// Seconds into the Golden Key screen when the name is said and shown, together with the
// orchestra (soundtrack.js). The phones wait for it too.
export const NAMED_MS = 3000
export const TOWN_MS = 6000 // the ride home, before the train pulls in to town
export const GATES_MS = 9000 // the gates opening, before everyone is through them

// Where the finish button is in the night, and how much is left to play.
export const restIndex = steps => steps.findIndex(s => s.type === 'rest')
export const questionsLeft = (steps, live) => steps.filter((s, i) => s.type === 'q' && i >= (live?.step ?? 0)).length

// The train home, in the order everyone last saw it, so it gives nothing away.
export function homeOrder(live, teams) {
  const seen = live?.history?.at(-1)?.order ?? []
  const place = t => (seen.includes(t.id) ? seen.indexOf(t.id) : seen.length)
  return [...teams].sort((a, b) => place(a) - place(b))
}

export const listOf = names => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`)
// Who to thank. A big tie is shorter to read as a crowd.
export function winnersTitle(winners, teams) {
  if (winners.length > 3) return winners.length === teams.length ? 'Every single team' : `${winners.length} teams, all tied`
  return listOf(winners.map(t => t.name))
}
export const winnersNow = ({ deck, live, teams }) => leadersOf(totals(deck, live, teams).sum, teams)

const labelOf = (q, id) => q.options?.find(o => o.id === id)?.label ?? ''
const TRUE_FALSE = /^True or false:\s*/i

// How one question reads on a team's Memory Scroll.
function lineOf(q, team, live, players) {
  const mine = live.answers?.[q.id]?.[team.id]?.value
  const right = labelOf(q, q.answer)
  if (q.kind === 'sing') {
    const { count, points } = singScore(q, team, live.votes?.[q.id])
    return { text: `You sang “${q.song?.title}”`, note: count ? '★'.repeat(points) : '' }
  }
  if (q.kind === 'number') return { text: q.prompt, answer: String(q.answer), note: Number(mine) === Number(q.answer) ? 'Spot on!' : `You said ${mine}, the closest` }
  if (q.kind === 'order') {
    const n = q.answer.filter((id, i) => id === mine?.[i]).length
    return { text: 'Oldest to youngest:', answer: q.answer.map(id => labelOf(q, id)).join(', '), note: n === q.answer.length ? 'All in the right place!' : `${n} of ${q.answer.length} in the right place` }
  }
  if (q.kind === 'poll') return { text: q.prompt, note: 'You went with the family vote' }
  if (q.stop === 'letters' && q.quote) return { text: `“${q.quote}”`, answer: q.remembering ? `${right}, always` : right }
  if (q.stop === 'tales') {
    const who = players?.find(p => p.id === q.about?.[0])?.name
    return { text: who ? `${who}’s fib was` : q.prompt, answer: `“${right}”` }
  }
  if (q.stop === 'portraits') return { text: 'The baby in the picture was', answer: right }
  if (q.stop === 'globe') return { text: 'In the snow globe was', answer: right }
  if (TRUE_FALSE.test(q.prompt)) return { text: q.prompt.replace(TRUE_FALSE, ''), answer: right }
  return { text: q.prompt, answer: right }
}

// A team's Memory Scroll: one line for every question that scored for them, by stop.
export function scrollOf({ deck, live, teams, players }, team) {
  const stops = []
  for (const q of deck ?? []) {
    if (!live.revealed?.[q.id]) continue
    const points = scoreQuestion(q, live.answers?.[q.id], teams, live.votes?.[q.id], live.bets)[team.id] ?? 0
    if (points <= 0) continue
    let at = stops.find(s => s.stop === q.stop)
    if (!at) stops.push(at = { stop: q.stop, name: STOPS.find(s => s.id === q.stop)?.name ?? '', lines: [] })
    at.lines.push({ id: q.id, points, ...lineOf(q, team, live, players) })
  }
  return { stops, count: stops.reduce((n, s) => n + s.lines.length, 0) }
}
export const linesText = n => `${n} ${n === 1 ? 'line' : 'lines'}`
export const pointsText = n => `${n} ${n === 1 || n === -1 ? 'point' : 'points'}`
