// Pure helpers about people and how they connect. No storage here, so they're easy to test.

export const KID_AGE = 13

// Someone the family has lost. They stay in People and the tree, and the family can
// share memories of them, but they never play: no team, no invite, no phone.
export const inMemory = p => !!p?.memorial
export const playing = players => players.filter(p => !p.memorial)

export function ageOf(p, today = new Date()) {
  if (p.birthday) {
    const [y, m, d] = p.birthday.split('-').map(Number)
    let a = today.getFullYear() - y
    if (today.getMonth() + 1 < m || (today.getMonth() + 1 === m && today.getDate() < d)) a--
    return a
  }
  return p.age === '' || p.age == null ? null : Number(p.age)
}

export function isKid(p) {
  const a = ageOf(p)
  return a != null && a < KID_AGE
}

// Children of a person, from explicit "parent" links.
export function childrenOf(id, links) {
  return links.filter(l => l.type === 'parent' && l.a === id).map(l => l.b)
}

export function parentsOf(id, links) {
  return links.filter(l => l.type === 'parent' && l.b === id).map(l => l.a)
}

// Partners count as step-parents of each other's kids for "who can fill in for whom".
export function partnersOf(id, links) {
  return links
    .filter(l => ['married', 'engaged'].includes(l.type) && (l.a === id || l.b === id))
    .map(l => (l.a === id ? l.b : l.a))
}

// Kids this person may fill in a profile and questions for.
export function kidsManagedBy(id, players, links) {
  const ids = new Set(childrenOf(id, links))
  for (const p of partnersOf(id, links)) for (const c of childrenOf(p, links)) ids.add(c)
  return players.filter(p => ids.has(p.id) && isKid(p))
}

// Group people into households: partners together, kids under 18 with their parents.
export function households(players, links) {
  const parent = new Map(players.map(p => [p.id, p.id]))
  const find = x => (parent.get(x) === x ? x : (parent.set(x, find(parent.get(x))), parent.get(x)))
  const join = (a, b) => { if (parent.has(a) && parent.has(b)) parent.set(find(a), find(b)) }
  for (const l of links) {
    if (['married', 'engaged', 'dating'].includes(l.type)) join(l.a, l.b)
  }
  for (const l of links) {
    if (l.type !== 'parent') continue
    const kid = players.find(p => p.id === l.b)
    const a = kid && ageOf(kid)
    if (kid && (a == null || a < 18)) join(l.a, l.b)
  }
  const groups = new Map()
  for (const p of players) {
    const r = find(p.id)
    if (!groups.has(r)) groups.set(r, [])
    groups.get(r).push(p.id)
  }
  return [...groups.values()]
}

export function describeLink(l, nameOf) {
  const labels = { married: 'is married to', engaged: 'is engaged to', dating: 'is dating', sibling: 'is a sibling of', parent: 'is a parent of' }
  if (l.type === 'custom') return `${nameOf(l.a)} is ${l.label} ${nameOf(l.b)}`
  return `${nameOf(l.a)} ${labels[l.type] ?? l.type} ${nameOf(l.b)}`
}
