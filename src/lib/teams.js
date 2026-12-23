import { ageOf, households, parentsOf, playing } from './family.js'

export const TEAM_COLOURS = ['#FF1FA8', '#FFB23A', '#22D3F5', '#2EE08A', '#B57BFF', '#FF5A4E', '#F5E04A', '#4E8BFF', '#FF8FD0', '#7FE0C8', '#E0A060', '#C0C0FF']

// Deterministic shuffle so "shuffle again" can be repeated with a new seed.
function rng(seed) {
  let s = seed >>> 0 || 1
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32)
}

// Roles. Each person is a 'player', a 'training' player (4 to 9: counts as a
// player, spread so no team gets several), 'fun' (just for fun: an extra on a team,
// not counted in its size; babies go with a parent) or 'gm' (game master: runs the
// night, not on a team). Without a choice, age suggests it. The host's choice wins.
export const isGM = p => p?.role === 'gm'
export function suggestedRole(p) {
  const a = ageOf(p)
  if (a == null) return 'player'
  if (a < 4) return 'fun'
  if (a < 10) return 'training'
  return 'player'
}
export const roleOf = p => p?.role || suggestedRole(p)
// Extras who aren't counted in team sizes.
export const bonusKind = p => (p && roleOf(p) === 'fun' ? 'fun' : null)
// A tag for spreading and badges: just for fun, in training, or 65 and up.
export function tagOf(p) {
  const r = roleOf(p)
  if (r === 'fun' || r === 'training') return r
  if (r === 'player' && (ageOf(p) ?? 0) >= 65) return 'elder'
  return null
}
export const BONUS_LABEL = { fun: 'just for fun', training: 'player in training', elder: '65+' }
export const teamLabel = (t, i) => t?.name || `Team ${i + 1}`

// Fair teams: spread ages evenly and keep each household on different teams where possible.
// pinned: { playerId: teamIndex } keeps someone where the host put them.
export function makeTeams(everyone, links, count, seed = 1, pinned = {}) {
  const all = playing(everyone).filter(p => !isGM(p))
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
  const tag = id => tagOf(players.find(p => p.id === id))
  const isExtra = id => !!bonusKind(all.find(p => p.id === id))

  for (const [id, t] of Object.entries(pinned)) if (teams[t] && all.some(p => p.id === id)) teams[t].members.push(id)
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
      // Players in training and the 65+ crowd are spread out too.
      const same = tag(id) ? t.members.filter(m => tag(m) === tag(id)).length * (tag(id) === 'training' ? 80 : 30) : 0
      const score = t.members.filter(m => !isExtra(m)).length * 10 + clash * 100 + phoneless * 40 + same + t.members.reduce((s, m) => s + age(m), 0) / 1000 + r() * 0.5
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

// Share out the just-for-fun extras evenly; a little one goes with a parent.
function placeBonus(teams, bonus, links, r) {
  if (!teams.length) return
  const extra = new Set(bonus.map(p => p.id))
  const extras = t => t.members.filter(m => extra.has(m)).length
  for (const p of [...bonus].sort(() => r() - 0.5)) {
    const parentTeams = teams.filter(t => parentsOf(p.id, links).some(id => t.members.includes(id)))
    const little = (ageOf(p) ?? 0) < 4
    const pool = little && parentTeams.length ? parentTeams : teams
    let best = null, bestScore = Infinity
    for (const t of pool) {
      const score = extras(t) * 10 + t.members.length - (parentTeams.includes(t) ? 3 : 0) + r() * 0.5
      if (score < bestScore) { bestScore = score; best = t }
    }
    best.members.push(p.id)
  }
}

// The captain gets the boarding text, so it's someone with a phone: a grown-up with a
// number if possible, otherwise anyone on the team who has a phone.
export function pickCaptain(team, players) {
  const ps = team.members.map(id => players.find(p => p.id === id)).filter(p => p && !p.noPhone && !p.memorial && !p.away && !isGM(p))
  const grown = p => (ageOf(p) ?? 30) >= 13
  const rank = p => (grown(p) ? 0 : 2) + (p.phone ? 0 : 1) + (tagOf(p) ? 1 : 0)
  return [...ps].sort((a, b) => rank(a) - rank(b) || (ageOf(b) ?? 30) - (ageOf(a) ?? 30))[0]?.id ?? null
}

// Teams as everyone sees them on game night: the name a captain picked while boarding
// replaces the starting name, and boarding order breaks ties on the train.
export function withBoarding(teams, live) {
  const b = live?.boarded
  if (!b || !teams) return teams
  return teams.map(t => (b[t.id] ? { ...t, was: t.name, name: b[t.id].name?.trim() || t.name, boardedAt: b[t.id].at ?? undefined, photo: b[t.id].photo ?? null, mascot: b[t.id].mascot } : t))
}

// The same teams without tonight's names and pictures, for saving.
export const unboarded = teams => teams.map(({ was, boardedAt: _a, photo: _p, mascot: _m, ...t }) => ({ ...t, name: was ?? t.name }))

export function teamOf(teams, playerId) {
  return teams?.find(t => t.members.includes(playerId)) ?? null
}

// Suggested captains: one per team, grown-ups with a phone number first, each from
// a different household where possible.
export function suggestCaptains(everyone, links, count, seed = 1) {
  const r = rng(seed)
  const ps = playing(everyone).filter(p => !isGM(p) && !p.noPhone && !tagOf(p) && (ageOf(p) ?? 30) >= 13)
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
