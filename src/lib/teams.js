import { ageOf, households } from './family.js'
import { TEAM_NAMES } from './challenges.js'

export const TEAM_COLOURS = ['#FF1FA8', '#FFB23A', '#22D3F5', '#2EE08A', '#B57BFF', '#FF5A4E', '#F5E04A', '#4E8BFF', '#FF8FD0', '#7FE0C8', '#E0A060', '#C0C0FF']

// Deterministic shuffle so "shuffle again" can be repeated with a new seed.
function rng(seed) {
  let s = seed >>> 0 || 1
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32)
}

// Fair teams: spread ages evenly and keep each household on different teams where possible.
// pinned: { playerId: teamIndex } keeps someone where the host put them.
export function makeTeams(everyone, links, count, seed = 1, pinned = {}) {
  const players = everyone.filter(p => !p.memorial)
  const r = rng(seed)
  const n = Math.max(1, Math.min(count, players.length))
  const teams = Array.from({ length: n }, (_, i) => ({ id: 't' + i, name: TEAM_NAMES[i % TEAM_NAMES.length], colour: TEAM_COLOURS[i % TEAM_COLOURS.length], members: [] }))
  const hh = households(players, links)
  const homeOf = new Map()
  hh.forEach((g, i) => g.forEach(id => homeOf.set(id, i)))
  const age = id => ageOf(players.find(p => p.id === id)) ?? 35
  const noPhone = id => !!players.find(p => p.id === id)?.noPhone

  for (const [id, t] of Object.entries(pinned)) if (teams[t] && players.some(p => p.id === id)) teams[t].members.push(id)
  const placed = new Set(Object.keys(pinned))
  // Oldest first, with a little randomness among similar ages, snake-drafted by fewest members.
  const order = players.map(p => p.id).filter(id => !placed.has(id))
    .map(id => ({ id, k: age(id) + r() * 6 }))
    .sort((a, b) => b.k - a.k)
    .map(x => x.id)

  for (const id of order) {
    const home = homeOf.get(id)
    let best = null, bestScore = Infinity
    for (const t of teams) {
      const clash = t.members.filter(m => homeOf.get(m) === home).length
      // People with no phone are spread out, so every team has phones to answer on.
      const phoneless = noPhone(id) ? t.members.filter(noPhone).length : 0
      const score = t.members.length * 10 + clash * 100 + phoneless * 40 + t.members.reduce((s, m) => s + age(m), 0) / 1000 + r() * 0.5
      if (score < bestScore) { bestScore = score; best = t }
    }
    best.members.push(id)
  }
  // Last check: a team with no phone at all swaps someone with the team that has the most.
  for (const t of teams) {
    if (!t.members.length || t.members.some(m => !noPhone(m))) continue
    const rich = [...teams].sort((a, b) => b.members.filter(m => !noPhone(m)).length - a.members.filter(m => !noPhone(m)).length)[0]
    const give = rich.members.find(m => !noPhone(m) && !(m in pinned))
    const take = t.members.find(m => !(m in pinned))
    if (!give || !take || rich.members.filter(m => !noPhone(m)).length < 2) continue
    rich.members = rich.members.map(m => (m === give ? take : m))
    t.members = t.members.map(m => (m === take ? give : m))
  }
  for (const t of teams) t.captain = pickCaptain(t, players)
  return teams
}

// The captain gets the boarding text, so it's someone with a phone: a grown-up with a
// number if possible, otherwise anyone on the team who has a phone.
export function pickCaptain(team, players) {
  const ps = team.members.map(id => players.find(p => p.id === id)).filter(p => p && !p.noPhone && !p.memorial)
  const grown = p => (ageOf(p) ?? 30) >= 13
  const rank = p => (grown(p) ? 0 : 2) + (p.phone ? 0 : 1)
  return [...ps].sort((a, b) => rank(a) - rank(b) || (ageOf(b) ?? 30) - (ageOf(a) ?? 30))[0]?.id ?? null
}

// Teams as everyone sees them on game night: the name a captain picked while boarding
// replaces the starting name, and boarding order breaks ties on the train.
export function withBoarding(teams, live) {
  const b = live?.boarded
  if (!b || !teams) return teams
  return teams.map(t => (b[t.id] ? { ...t, name: b[t.id].name?.trim() || t.name, boardedAt: b[t.id].at ?? undefined, photo: b[t.id].photo ?? null } : t))
}

export function teamOf(teams, playerId) {
  return teams?.find(t => t.members.includes(playerId)) ?? null
}
