// Santa's Awards, at the very end: one wrapped award for every stop that was played, in the
// order they were played. The character who runs the stop says who won their round.
import { totals } from './score.js'
import { stopOrder } from './steps.js'
import { planOf } from './chooseStop.js'
import { STOPS } from './challenges.js'
import { AWARDS, AWARD_TIE, AWARD_BIG_TIE } from './hosts.js'
import { sayMs } from './pace.js'
import { clipFor } from './castClips.js'

const FIRST_MS = 7400 // once Father Christmas has swept in, said what's next and gone
const SHAKE_MS = 700 // the box wobbles before anybody speaks
const HOLD_MS = 2600 // time to cheer
const TIE_MS = 1700, BIG_TIE_MS = 3500
const MOST_NAMES = 3 // a bigger tie is on the screen, and nobody reads it all out

// A team's name as a line of its own. Wick can't record new lines, so Father Christmas says
// a name that isn't one of the ready-made ones for him.
const nameLine = (who, team) => {
  const line = `${team.name.trim()}.`
  return [who === 'lightup' && !clipFor(who, line) ? 'father' : who, line]
}

// Each award: { stop, name, winners, lines: [who, words, ms after it starts], opens }
export function awardsOf(data) {
  const { deck, live, teams } = data
  const { byStop } = totals(deck, live, teams)
  const played = id => deck.some(q => q.stop === id && live.revealed?.[q.id] && !q.spoiled)
  return stopOrder(deck, planOf(data).route).filter(id => AWARDS[id] && played(id)).map(id => {
    const pts = byStop[id] ?? {}, best = Math.max(0, ...Object.values(pts))
    const winners = best > 0 ? teams.filter(t => pts[t.id] === best) : []
    const { who, lead, none, ms } = AWARDS[id]
    const lines = []
    let t = SHAKE_MS
    const add = (by, words, takes) => { lines.push([by, words, t]); t += takes }
    if (!winners.length) add(who, none, sayMs(none))
    else {
      add(who, lead, ms + 500)
      if (winners.length > 1) winners.length > MOST_NAMES ? add(who, AWARD_BIG_TIE, BIG_TIE_MS) : add(who, AWARD_TIE, TIE_MS)
      if (winners.length <= MOST_NAMES) for (const w of winners) add(...nameLine(who, w), Math.max(1900, sayMs(w.name)))
    }
    // The box opens on the first name, or on the news that it's a big tie or nobody's.
    const opens = lines.find(([, words]) => words !== lead && words !== AWARD_TIE)[2]
    return { stop: id, name: STOPS.find(s => s.id === id)?.name ?? '', winners, lines, opens, ms: t + HOLD_MS }
  })
}

// Where the awards are, `t` ms after the screen came up. `at` is the award being given, -1
// before the first one, and the number of awards once they're all open.
export function awardsAt(list, t) {
  let from = FIRST_MS
  if (t < from) return { at: -1, t: 0 }
  for (const [at, a] of list.entries()) {
    if (t < from + a.ms) return { at, t: t - from }
    from += a.ms
  }
  return { at: list.length, t: t - from }
}
export const awardsMs = list => list.reduce((n, a) => n + a.ms, FIRST_MS)

// Names somebody typed themselves, to be recorded before the awards.
export const awardNames = data => awardsOf(data).flatMap(a => a.lines).map(([who, words]) => [who, words]).filter(([who, words]) => !clipFor(who, words))
