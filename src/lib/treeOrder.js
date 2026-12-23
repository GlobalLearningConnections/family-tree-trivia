// Who hangs together on the Perfect Tree. Across generations the order is obvious, so an age
// question only ever has people of one generation in it. A height question has people of about
// the same height, and never children with grown-ups.
import { ageOf, isKid } from './family.js'
import { heightCm } from './height.js'

const COUPLE = ['married', 'engaged', 'dating']
const middle = a => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)]

// Each person's generation, counted from one of the biggest family in the tree: parents are
// one up, children one down, partners and siblings level. People with no path to them are left
// out, because nothing says where they belong.
export function treeGenerations(people, links) {
  const next = new Map(people.map(p => [p.id, []]))
  const join = (a, b, step) => { if (next.has(a) && next.has(b)) { next.get(a).push([b, step]); next.get(b).push([a, -step]) } }
  for (const l of links) {
    if (l.type === 'parent') join(l.a, l.b, 1)
    else if (l.type === 'sibling' || COUPLE.includes(l.type)) join(l.a, l.b, 0)
  }
  const seen = new Set()
  let biggest = new Map()
  for (const { id } of people) {
    if (seen.has(id)) continue
    const found = new Map([[id, 0]])
    for (const at of found.keys()) for (const [to, step] of next.get(at)) if (!found.has(to)) found.set(to, found.get(at) + step)
    for (const x of found.keys()) seen.add(x)
    if (found.size > biggest.size) biggest = found
  }
  return biggest.size > 1 ? biggest : new Map()
}

// Groups to ask about age in: [{ people, spread }], where spread is the most years there may be
// between two of them. Someone the tree can't place joins the generation nearest in age.
const NEAR = 10
export function ageGroups(players, links) {
  const gen = treeGenerations(players, links)
  const aged = players.filter(p => !p.memorial && ageOf(p) != null)
  const groups = new Map()
  for (const p of aged) if (gen.has(p.id)) groups.set(gen.get(p.id), [...groups.get(gen.get(p.id)) ?? [], p])
  const tree = [...groups.values()].map(people => ({ people, spread: 20, age: middle(people.map(p => ageOf(p))) }))
  const alone = []
  for (const p of aged.filter(x => !gen.has(x.id))) {
    const off = g => Math.abs(g.age - ageOf(p))
    const [g] = [...tree].sort((a, b) => off(a) - off(b))
    if (g && off(g) <= NEAR) g.people.push(p)
    else alone.push(p)
  }
  // No tree to go by: a gap of more than ten years starts a new generation.
  alone.sort((a, b) => ageOf(a) - ageOf(b))
  const byAge = []
  alone.forEach((p, i) => { if (i && ageOf(p) - ageOf(alone[i - 1]) <= NEAR) byAge.at(-1).people.push(p); else byAge.push({ people: [p], spread: 12 }) })
  return [...tree, ...byAge]
}

const SMALL = 140 // cm: with no age to go by, anyone shorter is taken for a child
export function heightGroups(players) {
  const tall = players.filter(p => !p.memorial && heightCm(p))
  const child = p => (ageOf(p) == null ? heightCm(p) < SMALL : isKid(p))
  return [tall.filter(child), tall.filter(p => !child(p))].map(people => ({ people, spread: 25 }))
}

// How much further up the tree `a` goes than `b`, or 0 when nobody could say. Birthdays settle
// it between two people of the same age. Heights have to be a full centimetre apart.
const older = (a, b) => (a.birthday && b.birthday ? b.birthday.localeCompare(a.birthday) : ageOf(a) - ageOf(b))
const taller = (a, b) => { const d = heightCm(a) - heightCm(b); return Math.abs(d) < 1 ? 0 : d }
const KINDS = {
  age: { before: older, size: ageOf },
  height: { before: taller, size: heightCm },
}

// Everyone a person could fairly be compared with in "Is Ann older than Bo?": [[person, others]].
// `anyone` leaves the generations out of it.
export function agePairs(players, links = [], anyone = false) {
  const groups = ageGroups(players, links)
  const pools = anyone ? [{ people: groups.flatMap(g => g.people), spread: Infinity }] : groups
  return pools.flatMap(({ people, spread }) => people.map(p => [p, people.filter(x => older(x, p) && Math.abs(ageOf(x) - ageOf(p)) <= spread)])).filter(([, others]) => others.length)
}
export const isOlder = (a, b) => older(a, b) > 0

const FOUR = 4, THREE = 3, DRAWS = 12
// Up to `n` line-ups, as [{ by, ids }] in the right order, taking turns between age and height
// and going round everybody before anyone comes up again.
export function lineUps({ players, links = [] }, n, shuffle) {
  const groups = { age: ageGroups(players, links), height: heightGroups(players) }
  const uses = new Map(), seen = new Set()
  const used = (by, p) => uses.get(p.id + by) ?? 0
  const draw = (by, { people, spread }) => {
    const { before, size } = KINDS[by]
    const out = []
    for (const p of shuffle(people).sort((a, b) => used(by, a) - used(by, b))) {
      if (out.length < FOUR && out.every(x => before(x, p) && Math.abs(size(x) - size(p)) <= spread)) out.push(p)
    }
    return out.sort((a, b) => -before(a, b)).map(p => p.id)
  }
  const pick = by => {
    let three = null
    for (const g of shuffle(groups[by]).sort((a, b) => (a.turns ?? 0) - (b.turns ?? 0))) {
      for (let i = 0; i < DRAWS; i++) {
        const ids = draw(by, g)
        if (ids.length < THREE || seen.has(by + [...ids].sort())) continue
        if (ids.length === FOUR) return { g, ids }
        three ??= { g, ids }
      }
    }
    return three
  }
  const out = []
  const take = by => {
    const got = pick(by)
    if (!got) return false
    got.g.turns = (got.g.turns ?? 0) + 1
    seen.add(by + [...got.ids].sort())
    for (const id of got.ids) uses.set(id + by, (uses.get(id + by) ?? 0) + 1)
    out.push({ by, ids: got.ids })
    return true
  }
  let left = ['age', 'height']
  for (let i = 0; out.length < n && left.length; i++) {
    const by = left[i % left.length]
    if (!take(by)) { left = left.filter(x => x !== by); i = -1 }
  }
  // Too small a family for a generation of three: whoever is nearest in age, so there's a round.
  if (!out.length) {
    const aged = players.filter(p => !p.memorial && ageOf(p) != null).sort((a, b) => -older(a, b)).filter((p, i, all) => !i || older(all[i - 1], p))
    const span = i => ageOf(aged[i]) - ageOf(aged[i + FOUR - 1])
    const starts = aged.slice(0, 1 - FOUR).map((_, i) => i).sort((a, b) => span(a) - span(b))
    for (const i of starts.slice(0, n)) out.push({ by: 'age', ids: aged.slice(i, i + FOUR).map(p => p.id) })
  }
  return out
}
