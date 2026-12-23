import { describe, it, expect } from 'vitest'
import { sortFacts } from './sortFacts.js'

const players = [{ id: 'm', name: 'Mom' }, { id: 'a', name: 'aunt Becky' }, { id: 'z', name: 'Zoe' }]
const subs = [
  { id: 1, kind: 'number', about: 'm', at: 1 },
  { id: 2, kind: 'letter', about: 'm', at: 4 },
  { id: 3, kind: 'letter', about: 'a', at: 5 },
  { id: 4, kind: 'letter', about: 'm', at: 2 },
]
const ids = groups => groups.map(g => [g.id, g.subs.map(s => s.id)])

describe('sortFacts', () => {
  it('by question: stop order, then names A to Z, oldest first', () => {
    expect(ids(sortFacts(subs, players, 'question'))).toEqual([['letter', [3, 4, 2]], ['number', [1]]])
  })
  it('by person: names A to Z, then question order', () => {
    expect(ids(sortFacts(subs, players, 'person'))).toEqual([['a', [3]], ['m', [4, 2, 1]]])
  })
  it('never loses a fact about someone who was removed', () => {
    const groups = sortFacts([...subs, { id: 5, kind: 'tale', about: 'gone', at: 6 }], players, 'person')
    expect(groups.find(g => g.id === 'gone')).toMatchObject({ name: 'Someone', subs: [{ id: 5 }] })
  })
})
