import { describe, it, expect } from 'vitest'
import { ops } from './ops.js'
import { makeTeams, pickCaptain, suggestCaptains } from './teams.js'
import { playing } from './family.js'
import { ownCast } from './previewCast.js'
import { buildDeck } from './deck.js'
import { defaultStops } from './challenges.js'
import { welcomes } from './joe.js'

const P = (id, extra = {}) => ({ id, name: id, age: 40, phone: '1', profile: {}, ...extra })
const village = () => ({
  game: { code: 'ABCDE', family: 'Test', settings: { stops: defaultStops() } }, links: [], subs: [],
  players: ['a', 'b', 'c', 'd', 'e', 'f'].map(id => P(id)),
  teams: [{ id: 't0', name: 'Team 1', members: ['a', 'b', 'c'], fixed: ['b'], captain: 'a' }, { id: 't1', name: 'Team 2', members: ['d', 'e', 'f'], captain: 'd' }],
})
const who = (g, id) => g.players.find(p => p.id === id)

describe('someone who can’t come', () => {
  it('comes off their team, whoever says so', () => {
    for (const op of [ops.savePlayer({ id: 'b', away: true }), ops.profile('b', { away: true })]) {
      const g = village()
      op(g); op(g) // a retried save changes nothing more
      expect(who(g, 'b').away).toBe(true)
      expect(g.teams[0]).toMatchObject({ members: ['a', 'c'], fixed: [], captain: 'a' })
      expect(g.teams[1].members).toEqual(['d', 'e', 'f'])
    }
  })
  it('stops being captain, so the team gets another', () => {
    const g = village()
    ops.savePlayer({ id: 'a', away: true })(g)
    expect(g.teams[0].captain).toBe(null)
  })
  it('gets their team and captain’s place back if they can come after all', () => {
    const g = village()
    ops.profile('a', { away: true })(g)
    ops.profile('a', { away: false })(g); ops.profile('a', { away: false })(g)
    expect([...g.teams[0].members].sort()).toEqual(['a', 'b', 'c'])
    expect(g.teams[0].captain).toBe('a')
    expect(who(g, 'a').away).toBe(false)
  })
  it('doesn’t take the captain’s place back from somebody chosen since', () => {
    const g = village()
    ops.savePlayer({ id: 'a', away: true })(g)
    g.teams[0].captain = 'b'
    ops.savePlayer({ id: 'a', away: false })(g)
    expect(g.teams[0].captain).toBe('b')
  })
  it('isn’t put back on a team that has gone, or twice', () => {
    const g = village()
    ops.savePlayer({ id: 'a', away: true })(g)
    g.teams = [g.teams[1]]
    ops.savePlayer({ id: 'a', away: false })(g)
    expect(g.teams[0].members).toEqual(['d', 'e', 'f'])
  })
  it('isn’t brought back by a Teams page that hadn’t heard yet', () => {
    const g = village(), stale = structuredClone(g.teams)
    ops.savePlayer({ id: 'a', away: true })(g)
    ops.setTeams(stale)(g)
    expect(g.teams[0]).toMatchObject({ members: ['b', 'c'], captain: null })
  })
  it('keeps their facts and connections', () => {
    const g = village()
    g.subs = [{ id: 's', about: 'a' }]; g.links = [{ id: 'l', a: 'a', b: 'b', type: 'married' }]
    ops.savePlayer({ id: 'a', away: true })(g)
    expect(g.subs).toHaveLength(1); expect(g.links).toHaveLength(1)
  })
  it('other changes to a person leave their team alone', () => {
    const g = village()
    ops.savePlayer({ id: 'a', name: 'Anna' })(g)
    expect(g.teams[0].members).toEqual(['a', 'b', 'c'])
  })
})

describe('making teams without them', () => {
  const people = [P('a', { away: true }), P('b'), P('c'), P('d'), P('m', { memorial: true })]
  it('never puts them on a team or makes them captain', () => {
    expect(playing(people).map(p => p.id)).toEqual(['b', 'c', 'd'])
    expect(makeTeams(people, [], 2).flatMap(t => t.members).sort()).toEqual(['b', 'c', 'd'])
    expect(makeTeams(people, [], 2, 1, { a: 0 }).flatMap(t => t.members)).not.toContain('a')
    expect(suggestCaptains(people, [], 4)).not.toContain('a')
    expect(pickCaptain({ members: ['a', 'b'] }, people)).toBe('b')
  })
  it('previews leave them off teams too', () => {
    const g = village()
    g.teams = null
    ops.savePlayer({ id: 'a', away: true })(g)
    expect(ownCast(g).teams.flatMap(t => t.members)).not.toContain('a')
  })
})

describe('questions and welcomes', () => {
  it('still asks about them, but doesn’t count them in tonight’s ages', () => {
    const g = village()
    g.players = [P('a', { away: true }), P('b')]
    g.subs = [{ id: 's', kind: 'letter', about: 'a', status: 'ok', data: { text: 'Hello' } }]
    const deck = buildDeck(g)
    expect(deck.some(q => q.stop === 'letters' && q.answer === 'a')).toBe(true)
    expect(deck.find(q => q.stop === 'snowball').answer).toBe(40)
  })
  it('Father Christmas doesn’t welcome them', () => {
    expect(welcomes([P('Ann', { away: true }), P('Bob')]).join()).not.toMatch('Ann')
  })
})
