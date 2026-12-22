import { describe, it, expect } from 'vitest'
import { liveOps, freshLive } from './ops.js'
import { pickCaptain, withBoarding } from './teams.js'
import { trainOrder } from './score.js'
import { teamArt, TEAM_NAMES } from './challenges.js'

describe('boarding the train', () => {
  it('keeps the first boarding time and adds photo and name later', () => {
    const l = freshLive(0)
    liveOps.board('t1', { photo: 'https://x/1.jpg' }, 100)(l)
    liveOps.board('t1', { name: 'The Snow Angels' }, 500)(l)
    expect(l.boarded.t1).toEqual({ at: 100, photo: 'https://x/1.jpg', name: 'The Snow Angels' })
  })
  it('picking a name first does not put a team on the train; the photo does', () => {
    const l = freshLive(0)
    liveOps.board('t1', { name: 'The Reindeer' }, 50)(l)
    expect(l.boarded.t1).toEqual({ name: 'The Reindeer' })
    liveOps.board('t1', { photo: 'https://x/1.jpg' }, 300)(l)
    liveOps.board('t1', { photo: 'https://x/2.jpg' }, 900)(l)
    expect(l.boarded.t1).toEqual({ name: 'The Reindeer', photo: 'https://x/2.jpg', at: 300 })
  })
  it('a game master can board a stuck team without a photo', () => {
    const l = freshLive(0)
    liveOps.board('t2', { aboard: true }, 70)(l)
    expect(l.boarded.t2).toEqual({ at: 70 })
  })
  it('a named team waiting for its photo keeps its name but has no boarding time', () => {
    const [t] = withBoarding([{ id: 'a', name: 'Gingerbread', members: [] }], { boarded: { a: { name: 'The Snow Angels' } } })
    expect(t.name).toBe('The Snow Angels')
    expect(t.boardedAt).toBeUndefined()
  })
  it('finds a painted picture for each ready-made name, and a Christmas one for anything else', () => {
    for (const n of TEAM_NAMES) expect(teamArt(n)).toMatch(/mascots\//)
    expect(teamArt('Snowmen')).toMatch(/snowman\.png$/)
    expect(teamArt('The Chipmunks')).toMatch(/chipmunk-red\.png$/)
    expect(teamArt('The Brimmer Bunch')).toMatch(/christmas\.jpg$/)
    expect(teamArt('The Frosty Five', { settings: { mascotNames: { owl: 'The Frosty Five' } } })).toMatch(/owl\.png$/)
    expect(new Set(TEAM_NAMES.map(n => teamArt(n))).size).toBe(TEAM_NAMES.length)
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
