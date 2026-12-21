import { ageOf } from './family.js'

export const PARTNER = { married: '💍', engaged: '💍', dating: '♥' }

// Turn the connections into a family tree: couples side by side, their kids below.
// Click anyone to see and remove their connections.
export function buildTree(players, links) {
  const byId = new Map(players.map(p => [p.id, p]))
  const has = id => byId.has(id)
  const parents = new Map(), kids = new Map(), partner = new Map(), sibs = new Map()
  const push = (m, k, v) => { if (!m.has(k)) m.set(k, []); if (!m.get(k).includes(v)) m.get(k).push(v) }
  for (const l of links) {
    if (!has(l.a) || !has(l.b)) continue
    if (l.type === 'parent') { push(kids, l.a, l.b); push(parents, l.b, l.a) }
    else if (PARTNER[l.type]) {
      if (!partner.has(l.a) && !partner.has(l.b)) { partner.set(l.a, { id: l.b, type: l.type }); partner.set(l.b, { id: l.a, type: l.type }) }
    } else if (l.type === 'sibling') { push(sibs, l.a, l.b); push(sibs, l.b, l.a) }
  }
  const age = id => ageOf(byId.get(id)) ?? -1
  const byAge = ids => [...ids].sort((x, y) => age(y) - age(x))
  const unitOf = id => {
    const pt = partner.get(id)
    return pt ? { members: byAge([id, pt.id]), type: pt.type } : { members: [id] }
  }
  const kidsOfUnit = u => byAge([...new Set(u.members.flatMap(m => kids.get(m) ?? []))])
  const seen = new Set()
  function grow(u) {
    if (u.members.some(m => seen.has(m))) return { ...u, ref: true, children: [] }
    u.members.forEach(m => seen.add(m))
    // A kid and their partner can both be children here (say, Rick's son married to
    // Carrie's daughter): show that couple once.
    const units = [], placed = new Set()
    for (const k of kidsOfUnit(u)) {
      if (u.members.includes(k) || placed.has(k)) continue
      const ku = unitOf(k)
      ku.members.forEach(m => placed.add(m))
      units.push(ku)
    }
    return { ...u, children: units.map(grow) }
  }
  const size = u => 1 + u.children.reduce((t, c) => t + size(c), 0)
  // Start from people with no parents here, whose partner has none either.
  const rootIds = players.map(p => p.id).filter(id => !parents.has(id) && !(partner.has(id) && parents.has(partner.get(id).id)))
  const roots = [], loose = []
  const sorted = byAge(rootIds).sort((x, y) => (kids.get(y)?.length ?? 0) - (kids.get(x)?.length ?? 0))
  for (const id of sorted) {
    if (seen.has(id)) continue
    const s = (sibs.get(id) ?? []).filter(x => !parents.has(x) && !seen.has(x))
    if (s.length) {
      // Brothers and sisters with no parents listed: group them under a "siblings" heading.
      const group = byAge([id, ...s])
      roots.push({ siblings: true, members: [], children: group.filter(x => !seen.has(x)).map(x => grow(unitOf(x))) })
      continue
    }
    const u = unitOf(id)
    if (u.members.length === 1 && !(kids.get(id)?.length)) { loose.push(id); continue }
    roots.push(grow(u))
  }
  // Anyone left over (for example, a loop of connections) still shows up.
  for (const p of players) if (!seen.has(p.id) && !loose.includes(p.id)) roots.push(grow(unitOf(p.id)))
  roots.sort((a, b) => size(b) - size(a))
  return { roots, loose: loose.filter(id => !seen.has(id)) }
}

