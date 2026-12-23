// The Questions page: what came in, sorted into one box per question or one per person.
export const KINDS = ['letter', 'tale', 'number', 'recipe', 'memory']

const byName = (a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' })

export function sortFacts(subs, players, by) {
  const nameOf = id => players.find(p => p.id === id)?.name ?? 'Someone'
  const inOrder = [...subs].sort((a, b) => a.at - b.at)
  if (by === 'person') {
    return [...new Set(subs.map(s => s.about))]
      .map(id => ({ id, name: nameOf(id), subs: inOrder.filter(s => s.about === id).sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind)) }))
      .sort((a, b) => byName(a.name, b.name))
  }
  return KINDS
    .map(id => ({ id, subs: inOrder.filter(s => s.kind === id).sort((a, b) => byName(nameOf(a.about), nameOf(b.about))) }))
    .filter(g => g.subs.length > 0)
}
