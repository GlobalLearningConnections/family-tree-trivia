import { describe, it, expect } from 'vitest'
import { ageOf, isKid, kidsManagedBy, households } from './family.js'

const today = new Date(2026, 11, 23)
const P = (id, extra = {}) => ({ id, name: id, ...extra })

describe('ageOf', () => {
  it('uses birthday before the typed age', () => {
    expect(ageOf(P('a', { birthday: '2016-12-24', age: 40 }), today)).toBe(9)
    expect(ageOf(P('a', { birthday: '2016-12-23' }), today)).toBe(10)
  })
  it('falls back to the typed age, or null', () => {
    expect(ageOf(P('a', { age: '7' }), today)).toBe(7)
    expect(ageOf(P('a'), today)).toBe(null)
  })
})

describe('kidsManagedBy', () => {
  const players = [P('mom', { age: 40 }), P('dad', { age: 41 }), P('kid', { age: 6 }), P('teen', { age: 15 })]
  const links = [
    { a: 'mom', b: 'dad', type: 'married' },
    { a: 'mom', b: 'kid', type: 'parent' },
    { a: 'mom', b: 'teen', type: 'parent' },
  ]
  it('lets a parent and their spouse fill in for little kids only', () => {
    expect(kidsManagedBy('mom', players, links).map(p => p.id)).toEqual(['kid'])
    expect(kidsManagedBy('dad', players, links).map(p => p.id)).toEqual(['kid'])
    expect(isKid(players[3])).toBe(false)
  })
})

describe('households', () => {
  it('groups couples with their young kids, grown kids stay separate', () => {
    const players = [P('gma', { age: 70 }), P('gpa', { age: 72 }), P('aunt', { age: 40 }), P('uncle', { age: 42 }), P('cuz', { age: 8 })]
    const links = [
      { a: 'gma', b: 'gpa', type: 'married' },
      { a: 'gma', b: 'aunt', type: 'parent' },
      { a: 'aunt', b: 'uncle', type: 'married' },
      { a: 'aunt', b: 'cuz', type: 'parent' },
    ]
    const h = households(players, links).map(g => g.sort().join(','))
    expect(h.sort()).toEqual(['aunt,cuz,uncle', 'gma,gpa'])
  })
})
