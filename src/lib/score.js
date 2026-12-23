// Scoring is worked out from the answers every time, so a score can never drift.
import { singScore } from './songs.js'

// The teams with the most points on a question, by name.
export function winnersOf(q, ans, teams, votes, bets) {
  const pts = scoreQuestion(q, ans, teams, votes, bets)
  const best = Math.max(...Object.values(pts))
  return teams.filter(t => pts[t.id] > 0 && pts[t.id] === best).map(t => t.name)
}

export function scoreQuestion(q, ans = {}, teams = [], votes = {}, bets = {}) {
  const pts = {}
  teams.forEach(t => (pts[t.id] = 0))
  if (q.spoiled) return pts // Silly Goose threw it out
  const got = t => ans[t.id]?.value
  if (q.kind === 'choice') {
    for (const t of teams) if (got(t) === q.answer) pts[t.id] = q.points
  } else if (q.kind === 'clues') {
    for (const t of teams) if (got(t) === q.answer) pts[t.id] = Math.max(1, q.points - (ans[t.id].clue ?? 0))
  } else if (q.kind === 'number') {
    const tried = teams.filter(t => got(t) !== undefined && got(t) !== '' && !Number.isNaN(Number(got(t))))
    const off = t => Math.abs(Number(got(t)) - q.answer)
    const best = Math.min(...tried.map(off))
    for (const t of tried) if (off(t) === best) pts[t.id] = q.points + (best === 0 ? 1 : 0)
  } else if (q.kind === 'order') {
    for (const t of teams) {
      const v = got(t)
      if (Array.isArray(v)) pts[t.id] = v.filter((id, i) => id === q.answer[i]).length * q.points
    }
  } else if (q.kind === 'sing') {
    const t = teams.find(t => t.id === q.team)
    if (t) pts[t.id] = singScore(q, t, votes).points
  } else if (q.kind === 'poll') {
    const top = pollTop(q, votes)
    for (const t of teams) pts[t.id] = t.members.filter(m => top.includes(votes[m])).length > 0
      ? Math.min(3, t.members.filter(m => top.includes(votes[m])).length) * q.points : 0
  }
  if (q.bet) {
    for (const t of teams) {
      const b = Math.max(0, Math.min(5, Number(bets[t.id] ?? 0)))
      pts[t.id] += pts[t.id] > 0 ? b : -b
    }
  }
  return pts
}

export function pollTop(q, votes = {}) {
  const count = {}
  for (const v of Object.values(votes)) if (q.options.some(o => o.id === v)) count[v] = (count[v] ?? 0) + 1
  const max = Math.max(0, ...Object.values(count))
  return max ? Object.keys(count).filter(k => count[k] === max) : []
}

// Totals after the questions that have been revealed, plus game master fixes.
export function totals(deck, live, teams) {
  const sum = {}
  teams.forEach(t => (sum[t.id] = 0))
  const byStop = {}
  for (const q of deck) {
    if (!live.revealed?.[q.id]) continue
    const p = scoreQuestion(q, live.answers?.[q.id], teams, live.votes?.[q.id], live.bets)
    for (const [t, v] of Object.entries(p)) {
      sum[t] = (sum[t] ?? 0) + v
      byStop[q.stop] ??= {}
      byStop[q.stop][t] = (byStop[q.stop][t] ?? 0) + v
    }
  }
  for (const a of live.adjust ?? []) sum[a.team] = (sum[a.team] ?? 0) + Number(a.points)
  return { sum, byStop }
}

// Train order: overall leader is the Conductor, last place is the Caboose.
export function trainOrder(sum, teams) {
  return [...teams].sort((a, b) => (sum[b.id] ?? 0) - (sum[a.id] ?? 0) || (a.boardedAt ?? Infinity) - (b.boardedAt ?? Infinity) || a.name.localeCompare(b.name))
}

// Everyone level at the top. A tie means more than one team of Conductors.
export function leadersOf(sum, teams) {
  const best = Math.max(...teams.map(t => sum[t.id] ?? 0))
  return trainOrder(sum, teams).filter(t => (sum[t.id] ?? 0) === best)
}

// Each car's label. Nobody level on points with the team ahead is called the Caboose.
export function trainRole(sum, order, i) {
  const pts = k => sum[order[k].id] ?? 0
  if (order.length < 2) return null
  if (pts(i) === pts(0)) return 'Conductor'
  return i === order.length - 1 && pts(i) < pts(i - 1) ? 'Caboose' : null
}
