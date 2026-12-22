import { describe, it, expect } from 'vitest'
import { makeTeams, bonusKind, tagOf, roleOf, suggestCaptains, resizeTeams } from './teams.js'

const yr = new Date().getFullYear()
const P = (id, age, extra = {}) => ({ id, name: id, birthday: `${yr - age}-01-01`, phone: '555', ...extra })
const players = [
  ...Array.from({ length: 16 }, (_, i) => P('a' + i, 25 + i * 2)),
  P('quinn', 7), P('nova', 6), P('baby1', 1), P('baby2', 2), P('gma', 80), P('gpa', 82), P('nan', 70),
]
const links = [
  { type: 'married', a: 'a0', b: 'a1' }, { type: 'parent', a: 'a0', b: 'baby1' }, { type: 'parent', a: 'a1', b: 'baby1' },
  { type: 'parent', a: 'a5', b: 'baby2' }, { type: 'parent', a: 'a2', b: 'quinn' }, { type: 'parent', a: 'a2', b: 'nova' },
]

describe('bonus players', () => {
  it('suggests roles by age', () => {
    expect(roleOf(P('x', 3))).toBe('fun')
    expect(roleOf(P('x', 4))).toBe('training')
    expect(roleOf(P('x', 9))).toBe('training')
    expect(roleOf(P('x', 66))).toBe('player')
    expect(roleOf({ id: 'x' })).toBe('player')
    expect(bonusKind(P('x', 3))).toBe('fun')
    expect(bonusKind(P('x', 8))).toBe(null)
    expect(tagOf(P('x', 8))).toBe('training')
    expect(tagOf(P('x', 70))).toBe('elder')
    expect(roleOf(P('x', 3, { role: 'player' }))).toBe('player')
  })
  for (const seed of [1, 2, 3, 4, 5]) it(`spreads them fairly (seed ${seed})`, () => {
    const t = makeTeams(players, links, 4, seed)
    const teamOf = id => t.findIndex(x => x.members.includes(id))
    expect(teamOf('quinn')).not.toBe(teamOf('nova'))
    expect([teamOf('a0'), teamOf('a1')]).toContain(teamOf('baby1'))
    expect(teamOf('baby2')).toBe(teamOf('a5'))
    const regular = t.map(x => x.members.filter(m => !bonusKind(players.find(p => p.id === m))).length)
    const elders = t.map(x => x.members.filter(m => tagOf(players.find(p => p.id === m)) === 'elder').length)
    expect(Math.max(...elders)).toBeLessThanOrEqual(1)
    expect(Math.max(...regular) - Math.min(...regular)).toBeLessThanOrEqual(1)
    const bonus = t.map(x => x.members.filter(m => bonusKind(players.find(p => p.id === m))).length)
    expect(Math.max(...bonus) - Math.min(...bonus)).toBeLessThanOrEqual(2)
    expect(t.flatMap(x => x.members).length).toBe(players.length)
  })
  it('keeps chosen captains on their team', () => {
    const caps = suggestCaptains(players, links, 4, 2)
    expect(new Set(caps).size).toBe(4)
    expect(caps).not.toContain('gma')
    const pinned = Object.fromEntries(caps.map((id, i) => [id, i]))
    const t = makeTeams(players, links, 4, 2, pinned)
    caps.forEach((id, i) => { expect(t[i].members).toContain(id); expect(t[i].captain).toBe(id) })
  })
  it('resizes teams', () => {
    const t = resizeTeams([{ id: 't0', name: 'Team 1', members: ['a'] }], 3)
    expect(t.length).toBe(3); expect(t[0].members).toEqual(['a'])
    expect(resizeTeams(t, 2).length).toBe(2)
  })
})

import { generations } from './family.js'
describe('generations', () => {
  it('counts down the tree, with partners sharing a level', () => {
    const ps = ['gma', 'gpa', 'mom', 'dad', 'kid', 'inlaw', 'loner'].map(id => ({ id }))
    const ls = [
      { type: 'married', a: 'gma', b: 'gpa' }, { type: 'parent', a: 'gma', b: 'mom' }, { type: 'married', a: 'mom', b: 'dad' },
      { type: 'parent', a: 'mom', b: 'kid' }, { type: 'married', a: 'kid', b: 'inlaw' },
    ]
    const g = generations(ps, ls)
    expect([g.get('gma'), g.get('gpa'), g.get('mom'), g.get('dad'), g.get('kid'), g.get('inlaw'), g.get('loner')]).toEqual([1, 1, 2, 2, 3, 3, null])
  })
})

describe('roles', () => {
  it('lets the host override the age rule and keeps game masters off teams', () => {
    const ps = [...players.map(p => ({ ...p })), P('gm1', 40, { role: 'gm' }), P('fun40', 40, { role: 'fun' })]
    ps.find(p => p.id === 'nan').role = 'player'
    expect(bonusKind(ps.find(p => p.id === 'nan'))).toBe(null)
    expect(bonusKind(ps.find(p => p.id === 'fun40'))).toBe('fun')
    const t = makeTeams(ps, links, 4, 3)
    expect(t.flatMap(x => x.members)).not.toContain('gm1')
    expect(t.flatMap(x => x.members)).toContain('fun40')
    expect(suggestCaptains(ps, links, 4, 1)).not.toContain('gm1')
  })
})
