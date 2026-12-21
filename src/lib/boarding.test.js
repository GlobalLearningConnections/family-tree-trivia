import { describe, it, expect } from 'vitest'
import { liveOps, freshLive } from './ops.js'
import { pickCaptain, withBoarding } from './teams.js'
import { trainOrder } from './score.js'

describe('boarding the train', () => {
  it('keeps the first boarding time and adds photo and name later', () => {
    const l = freshLive(0)
    liveOps.board('t1', { photo: 'https://x/1.jpg' }, 100)(l)
    liveOps.board('t1', { name: 'The Snow Angels' }, 500)(l)
    expect(l.boarded.t1).toEqual({ at: 100, photo: 'https://x/1.jpg', name: 'The Snow Angels' })
  })
  it('puts the fastest crew up front and the last one in the caboose when scores tie', () => {
    const teams = [{ id: 'a', name: 'A', members: [] }, { id: 'b', name: 'B', members: [] }, { id: 'c', name: 'C', members: [] }]
    const live = { boarded: { c: { at: 1, name: 'Comets' }, a: { at: 3 }, b: { at: 2 } } }
    const order = trainOrder({}, withBoarding(teams, live)).map(t => t.name)
    expect(order).toEqual(['Comets', 'B', 'A'])
  })
  it('never picks a captain without a phone', () => {
    const players = [{ id: 'k', name: 'Kid', noPhone: true }, { id: 'g', name: 'Gran', phone: '555' }, { id: 'u', name: 'Uncle' }]
    expect(pickCaptain({ members: ['k', 'u', 'g'] }, players)).toBe('g')
    expect(pickCaptain({ members: ['k'] }, players)).toBe(null)
  })
})
