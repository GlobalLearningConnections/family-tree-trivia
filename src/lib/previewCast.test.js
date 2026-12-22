import { describe, it, expect } from 'vitest'
import { ownCast } from './previewCast.js'
import { buildDeck } from './deck.js'
import { defaultStops } from './challenges.js'

const person = (i, more = {}) => ({ id: 'x' + i, token: 'secret-token-' + i, name: 'Person ' + i, age: String(10 + i * 3), birthday: '', phone: '555', email: 'a@b.c', profile: {}, ...more })
const village = (n, more = {}) => ({
  game: { code: 'ABCDE', family: 'Winterberry', settings: { stops: defaultStops(), seconds: 30 } },
  players: Array.from({ length: n }, (_, i) => person(i)), links: [], subs: [], ...more,
})

describe('a round preview with your own people', () => {
  it('uses the real people and real teams, with mascots for unnamed teams', () => {
    const v = village(9, { teams: [{ id: 'a', name: 'Team 1', members: ['x0', 'x1', 'x2'], captain: 'x1' }, { id: 'b', name: 'The Penguins', members: ['x3', 'x4'], captain: 'x3' }] })
    const c = ownCast(v)
    expect(c.teams.map(t => t.members)).toEqual([['x0', 'x1', 'x2'], ['x3', 'x4']])
    expect(c.teams[0].name).not.toMatch(/Team|Penguins/)
    expect(c.teams[1].name).toBe('The Penguins')
    expect(c.me).toBe('x0')
  })
  it('keeps contact details and invite links out of the copy, and leaves the village alone', () => {
    const v = village(6), before = JSON.stringify(v)
    expect(JSON.stringify(ownCast(v))).not.toMatch(/secret-token|555|a@b\.c/)
    expect(JSON.stringify(v)).toBe(before)
  })
  it('plays every real fact first and fills up with samples', () => {
    const v = village(8, { subs: [{ id: 's1', kind: 'letter', about: 'x5', data: { text: 'REAL' }, status: 'new' }, { id: 's2', kind: 'letter', about: 'x6', data: { text: 'SKIPPED' }, status: 'skip' }] })
    const c = ownCast(v)
    const letters = buildDeck({ game: v.game, ...c }, 7).filter(q => q.stop === 'letters')
    expect(letters).toHaveLength(3)
    expect(letters.some(q => q.quote === 'REAL')).toBe(true)
    expect(letters.some(q => q.quote === 'SKIPPED')).toBe(false)
    expect(c.samples.letters).toBe(true)
  })
  it('never makes up a fact about somebody the family is remembering', () => {
    const v = village(6)
    v.players[0].memorial = true
    const c = ownCast(v)
    expect(c.subs.some(s => s.about === 'x0')).toBe(false)
    expect(c.players.find(p => p.id === 'x0').profile).toEqual({})
    expect(c.teams.flatMap(t => t.members)).not.toContain('x0')
  })
  it('hands over to the pretend family when there are too few people', () => {
    expect(ownCast(village(3))).toBeNull()
  })
})
