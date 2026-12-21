import { describe, it, expect } from 'vitest'
import { makeTeams } from './teams.js'
import { buildDeck } from './deck.js'
import { ops } from './ops.js'

const players = [
  { id: 'papa', name: 'Papa', age: '80', memorial: true, profile: { favSong: 'Silver Bells' } },
  ...['a', 'b', 'c', 'd', 'e', 'f'].map((id, i) => ({ id, name: id.toUpperCase(), age: String(20 + i * 7), profile: { favSong: 'Song ' + id } })),
]
const game = { family: 'Test', settings: { stops: {} } }

describe('in memory of', () => {
  it('never puts a loved one we lost on a team', () => {
    const teams = makeTeams(players, [], 2, 1)
    expect(teams.flatMap(t => t.members)).not.toContain('papa')
    expect(teams.flatMap(t => t.members)).toHaveLength(6)
  })
  it('asks about them gently and never uses them as a wrong guess', () => {
    const subs = [{ id: 's1', kind: 'letter', about: 'papa', by: 'a', status: 'new', data: { text: 'Well, I never!' } },
      { id: 's2', kind: 'letter', about: 'b', by: 'b', status: 'new', data: { text: 'Hi' } }]
    const deck = buildDeck({ game, players, subs }, 3)
    const papaQ = deck.find(q => q.answer === 'papa' && q.stop === 'letters')
    expect(papaQ.prompt).toBe('Who always used to say this?')
    expect(papaQ.remembering).toEqual(['Papa'])
    for (const q of deck) {
      if (q.answer !== 'papa' && q.options) expect(q.options.map(o => o.id)).not.toContain('papa')
      if (q.kind === 'order' || q.kind === 'poll') expect(q.options.map(o => o.id)).not.toContain('papa')
    }
  })
  it('takes them off a team when marked', () => {
    const g = { players: [...players.map(p => ({ ...p, memorial: false }))], teams: [{ id: 't0', members: ['papa', 'a'] }] }
    ops.savePlayer({ id: 'papa', memorial: true })(g)
    expect(g.teams[0].members).toEqual(['a'])
  })
})
