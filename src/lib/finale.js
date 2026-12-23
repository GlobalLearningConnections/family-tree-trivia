// The grand finale: what happens after the last question. The night waits until the host
// presses "Finish the game". Then the train goes home to town, every team counts its own points
// and drops its scroll in the mailbox, Pip thinks it over, the Golden Key names the winners in
// front of everybody, and they lead the train through the gates to the party and Santa's Awards. settings.grandFinale switched off gives the short ending.
import { leadersOf, scoreQuestion, totals } from './score.js'
import { singScore } from './songs.js'
import { STOPS } from './challenges.js'

export const grandOn = game => game?.settings?.grandFinale !== false

const SEALED = new Set(['rest', 'home', 'mailbox', 'verdict'])
// The scores stay secret from the last question until the Golden Key.
export const isSealed = step => !!step?.grand && SEALED.has(step.type)
export const begun = step => !!step?.grand && step.type !== 'rest'
// Once the key has named the winners, points can't change them.
export const isFinal = step => begun(step) && !SEALED.has(step.type)

// Seconds into the Golden Key screen when the name is said and shown, together with the
// orchestra (soundtrack.js). The phones wait for it too.
export const NAMED_MS = 3000
// Then what they scored, and then what everybody else did.
export const POINTS_MS = NAMED_MS + 2500
export const SCORES_MS = NAMED_MS + 4500
// When Pip says each of his lines (hosts.js PIP_THINK), when everybody comes running, and when
// the TV goes on to the key by itself: the drums that start there land on the name.
export const THINK_AT = [700, 7000, 14200, 21000]
export const GATHER_MS = 26800
export const VERDICT_MS = GATHER_MS + 7100

// The scrolls dropped in the mailbox. While it's open, live.q is SCROLLS, so a phone drops its
// team's scroll the way it votes. The host can drop one for a team (live.dropped).
export const SCROLLS = 'scrolls'
export const isIn = (live, team) => !!live.dropped?.[team.id] || team.members.some(id => live.votes?.[SCROLLS]?.[id])
export const waitingFor = ({ live, teams }) => teams.filter(t => !isIn(live, t))

// The host's big button, where "Next" doesn't say enough.
const NEXT = { mailbox: 'Give the scrolls to Pip', verdict: 'Reveal who saved Christmas' }
export const nextLabel = step => (step.grand && NEXT[step.type]) || 'Next'
export const TOWN_MS = 6000 // the ride home, before the train pulls in to town
export const GATES_MS = 9000 // the gates opening, before everyone is through them
// Then the train stops at the frozen castle. The key flies to the lock, and the ice breaks.
// Both count from GATES_MS. The rest of the times are in components/icecastle.css.
export const UNLOCK_MS = 3900
export const THAW_MS = 5300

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
    return { text: q.by === 'height' ? 'Tallest to shortest:' : 'Oldest to youngest:', answer: q.answer.map(id => labelOf(q, id)).join(', '), note: n === q.answer.length ? 'All in the right place!' : `${n} of ${q.answer.length} in the right place` }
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

// A bet that got away takes points off, so it has a line too.
const lostBet = (q, points) => ({ text: q.prompt, answer: q.kind === 'number' ? String(q.answer) : labelOf(q, q.answer), note: `You bet ${-points}, and it got away` })

// A team's Memory Scroll: one line for everything that changed their points, by stop, so
// a team that adds it all up gets exactly its total.
export function scrollOf({ deck, live, teams, players }, team) {
  const stops = []
  for (const q of deck ?? []) {
    if (!live.revealed?.[q.id]) continue
    const points = scoreQuestion(q, live.answers?.[q.id], teams, live.votes?.[q.id], live.bets)[team.id] ?? 0
    if (!points) continue
    let at = stops.find(s => s.stop === q.stop)
    if (!at) stops.push(at = { stop: q.stop, name: STOPS.find(s => s.id === q.stop)?.name ?? '', lines: [] })
    at.lines.push({ id: q.id, points, ...(points > 0 ? lineOf(q, team, live, players) : lostBet(q, points)) })
  }
  const fixes = (live.adjust ?? []).filter(a => a.team === team.id && Number(a.points))
  if (fixes.length) stops.push({ stop: 'fixes', name: 'From the game master', lines: fixes.map((a, i) => ({ id: `fix${i}`, points: Number(a.points), text: a.reason })) })
  return { stops, count: stops.reduce((n, s) => n + s.lines.length, 0) }
}
// Adding it up: each line's points are an ornament to tap. A scroll that can't be read has
// nothing to tap, so the team can still drop it.
export function linesOf(data, team) {
  try { return scrollOf(data, team).stops.flatMap(s => s.lines) } catch { return [] }
}
export const stillToAdd = (lines, added) => lines.filter(l => !added.includes(l.id))
export const addedUp = (lines, added) => lines.reduce((n, l) => n + (added.includes(l.id) ? l.points : 0), 0)
export const reminder = ({ points }) => (points > 0
  ? `Oh! Remember to add the ${pointsText(points)}. Tap the +${points} ornament.`
  : `Oh! Remember to take off the ${pointsText(-points)}. Tap the −${-points} ornament.`)
export const pointsText = n => `${n} ${n === 1 || n === -1 ? 'point' : 'points'}`
