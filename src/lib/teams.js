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
      const score = t.members.length * 10 + clash * 100 + t.members.reduce((s, m) => s + age(m), 0) / 1000 + r() * 0.5
      if (score < bestScore) { bestScore = score; best = t }
    }
    best.members.push(id)
  }
  return teams
}

export function teamOf(teams, playerId) {
  return teams?.find(t => t.members.includes(playerId)) ?? null
}
