import { ageOf, households, parentsOf } from './family.js'

export const TEAM_COLOURS = ['#FF1FA8', '#FFB23A', '#22D3F5', '#2EE08A', '#B57BFF', '#FF5A4E', '#F5E04A', '#4E8BFF', '#FF8FD0', '#7FE0C8', '#E0A060', '#C0C0FF']

// Deterministic shuffle so "shuffle again" can be repeated with a new seed.
function rng(seed) {
  let s = seed >>> 0 || 1
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32)
}

// Bonus players: the littlest ones and the grandparents, spread evenly on top of
// the regular players. Babies (under 5) go with a parent; kids 5 to 9 can help a
// little, so two of them don't share a team if it can be avoided.
// A person's role: 'player', 'fun' (joins in just for fun, as a bonus player) or
// 'gm' (a game master: runs the night, not on a team). Without a choice, age
// suggests it: under 10 or 65 and up are just for fun.
export const isGM = p => p?.role === 'gm'
export function roleOf(p) {
  if (p?.role) return p.role
  return ageKind(p) ? 'fun' : 'player'
}
export function bonusKind(p) {
  if (!p || p.role === 'player' || p.role === 'gm') return null
  const k = ageKind(p)
  if (p.role === 'fun') return k ?? 'fun'
  return k
}
function ageKind(p) {
  const a = ageOf(p)
  if (a == null) return null
  if (a >= 65) return 'elder'
  if (a < 5) return 'baby'
  if (a < 10) return 'mini'
  return null
}
export const BONUS_LABEL = { baby: 'little one', mini: 'under 10', elder: '65+', fun: 'just for fun' }
const BONUS_WEIGHT = { baby: 0.25, mini: 0.6, elder: 0.5, fun: 0.5 }

export const teamLabel = (t, i) => t?.name || `Team ${i + 1}`

// Fair teams: spread ages evenly and keep each household on different teams where possible.
// pinned: { playerId: teamIndex } keeps someone where the host put them.
export function makeTeams(everyone, links, count, seed = 1, pinned = {}) {
  const all = everyone.filter(p => !p.memorial && !isGM(p))
  const bonus = all.filter(p => bonusKind(p) && !(p.id in pinned))
  const players = all.filter(p => !bonus.includes(p))
  const r = rng(seed)
  const n = Math.max(1, Math.min(count, players.length))
  const teams = Array.from({ length: n }, (_, i) => ({ id: 't' + i, name: `Team ${i + 1}`, colour: TEAM_COLOURS[i % TEAM_COLOURS.length], members: [] }))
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
  placeBonus(teams, bonus, links, r)
  for (const t of teams) t.captain = Object.keys(pinned).find(id => pinned[id] === teams.indexOf(t) && t.members.includes(id)) ?? pickCaptain(t, players)
  return teams
}

// Spread the bonus players: babies with a parent, kids 5 to 9 one per team where
// possible, grandparents evenly, keeping every team's bonus total about the same.
function placeBonus(teams, bonus, links, r) {
  if (!teams.length) return
  const kindOf = new Map(bonus.map(p => [p.id, bonusKind(p)]))
  const weight = t => t.members.reduce((s, m) => s + (BONUS_WEIGHT[kindOf.get(m)] ?? 0), 0)
  const minis = t => t.members.filter(m => kindOf.get(m) === 'mini').length
  const rank = { mini: 0, elder: 1, fun: 1, baby: 2 }
  const order = [...bonus].sort((a, b) => (rank[kindOf.get(a.id)] - rank[kindOf.get(b.id)]) || r() - 0.5)
  for (const p of order) {
    const kind = kindOf.get(p.id)
    const parentTeams = teams.filter(t => parentsOf(p.id, links).some(id => t.members.includes(id)))
    const pool = kind === 'baby' && parentTeams.length ? parentTeams : teams
    let best = null, bestScore = Infinity
    for (const t of pool) {
      const score = weight(t) * 10 + t.members.length * 3 + (kind === 'mini' ? minis(t) * 100 : 0) - (parentTeams.includes(t) ? 3 : 0) + r() * 0.5
      if (score < bestScore) { bestScore = score; best = t }
    }
    best.members.push(p.id)
  }
}

// The captain gets the boarding text, so it's someone with a phone: a grown-up with a
// number if possible, otherwise anyone on the team who has a phone.
export function pickCaptain(team, players) {
  const ps = team.members.map(id => players.find(p => p.id === id)).filter(p => p && !p.noPhone && !p.memorial && !isGM(p))
  const grown = p => (ageOf(p) ?? 30) >= 13
  const rank = p => (grown(p) ? 0 : 2) + (p.phone ? 0 : 1) + (bonusKind(p) ? 1 : 0)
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

// Suggested captains: one per team, grown-ups with a phone number first, each from
// a different household where possible.
export function suggestCaptains(everyone, links, count, seed = 1) {
  const r = rng(seed)
  const ps = everyone.filter(p => !p.memorial && !isGM(p) && !p.noPhone && !bonusKind(p) && (ageOf(p) ?? 30) >= 13)
  const hh = households(ps, links), homeOf = new Map()
  hh.forEach((g, i) => g.forEach(id => homeOf.set(id, i)))
  const ranked = ps.map(p => ({ p, k: (p.phone ? 0 : 10) + r() * 5 })).sort((a, b) => a.k - b.k).map(x => x.p)
  const out = [], homes = new Set()
  for (const p of ranked) if (out.length < count && !homes.has(homeOf.get(p.id))) { out.push(p.id); homes.add(homeOf.get(p.id)) }
  for (const p of ranked) if (out.length < count && !out.includes(p.id)) out.push(p.id)
  return out
}

// Change the number of teams, keeping the teams that stay. People on removed
// teams go back to "not on a team yet".
export function resizeTeams(teams, n) {
  const cur = teams ?? []
  return Array.from({ length: n }, (_, i) => cur[i] ?? { id: 't' + i + '-' + Date.now().toString(36), name: `Team ${i + 1}`, colour: TEAM_COLOURS[i % TEAM_COLOURS.length], members: [] })
}
