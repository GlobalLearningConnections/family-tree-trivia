import { describe, it, expect } from 'vitest'
import { ops, liveOps, newPlayer, freshLive } from './ops.js'

const blank = () => ({ game: { code: 'ABCDE', settings: { seconds: 30 } }, players: [], links: [], subs: [] })

describe('setup changes', () => {
  it('can be applied twice without doubling anything (needed when a save is retried)', () => {
    const g = blank()
    const p = newPlayer({ name: 'Becky' })
    const k = newPlayer({ name: 'Tyler' })
    const changes = [ops.savePlayer(p), ops.savePlayer(k), ops.addLink({ id: 'l1', a: p.id, b: k.id, type: 'parent' }), ops.saveSub({ id: 's1', about: k.id, kind: 'letter' })]
    for (const f of changes) f(g)
    for (const f of changes) f(g)
    expect(g.players).toHaveLength(2)
    expect(g.links).toHaveLength(1)
    expect(g.subs).toHaveLength(1)
  })
  it('removing a person also clears their links, facts and team spot', () => {
    const g = blank()
    ops.savePlayer({ id: 'a', name: 'A' })(g); ops.savePlayer({ id: 'b', name: 'B' })(g)
    ops.addLink({ id: 'l', a: 'a', b: 'b', type: 'sibling' })(g)
    ops.saveSub({ id: 's', about: 'a' })(g)
    ops.setTeams([{ id: 't', members: ['a', 'b'] }])(g)
    ops.removePlayer('a')(g)
    expect(g.links).toEqual([]); expect(g.subs).toEqual([]); expect(g.teams[0].members).toEqual(['b'])
  })
  it('settings merge instead of replacing', () => {
    const g = blank()
    ops.updateGame({ settings: { bet: false } })(g)
    expect(g.game.settings).toEqual({ seconds: 30, bet: false })
  })
})

describe('game night changes', () => {
  it('a locked answer cannot change', () => {
    const l = freshLive(0)
    liveOps.answer('q', 't', 'A', { locked: true }, 1)(l)
    liveOps.answer('q', 't', 'B', {}, 2)(l)
    expect(l.answers.q.t.value).toBe('A')
  })
})
