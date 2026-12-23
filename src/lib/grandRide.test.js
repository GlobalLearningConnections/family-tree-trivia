import { describe, it, expect } from 'vitest'
import { existsSync } from 'node:fs'
import { FATHER, RULES, NAMES_AT, GUST_AT, TOUR_AT, GATES_AT, LEAVE_AT, RIDE_DONE, rideOn, rideAt, rollOf, readyAt, nameLines, nameTimes, scrollNames, pausesIn } from './grandRide.js'
import { mapClock, PULL_IN_MS } from './chooseStop.js'
import { BOOK, clipOf } from './father3d.js'

const people = n => Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: `Person${i} Winterberry` }))
const night = (live, players = people(14)) => ({ game: { code: 'X', settings: {} }, players, teams: [], deck: [], live: { at: 1000, step: 3, ...live } })

describe('the grand train ride', () => {
  it('has every recording, and a clip of him that fits it', () => {
    for (const { src } of [...Object.values(FATHER), RULES]) {
      expect(existsSync('public/' + src.replace(/^.*?voice/, 'voice'))).toBe(true)
      expect(BOOK.clips).toHaveProperty(clipOf(src))
    }
  })
  it('times every word of the rules, in order', () => {
    const all = RULES.lines.flatMap(l => { expect(l.times).toHaveLength(l.words.length); return l.times })
    expect(all).toEqual([...all].sort((a, b) => a - b))
    expect(all.at(-1)).toBeLessThan(RULES.ends)
    expect(LEAVE_AT).toBeGreaterThanOrEqual(RULES.ends * 1000 + RULES.lead)
  })
  it('welcomes everyone who is here once, and remembers the others last', () => {
    const list = [...people(13), { id: 'a', name: 'Away', away: true }, { id: 'm', name: 'Grandpa Joe', memorial: true }, { id: 'g', name: 'Alex Winterberry' }, { id: 'h', name: 'Alex Frost' }]
    const lines = nameLines({ players: list }), named = lines.flatMap(l => l.names.map(n => n.id))
    expect(named).toEqual([...people(13).map(p => p.id), 'g', 'h', 'm'])
    expect(lines.at(-1).memory).toBe(true)
    expect(lines.at(-1).text).toContain('Grandpa Joe')
    // Two with the same first name are told apart.
    expect(scrollNames(list).here.slice(-2).map(n => n.say)).toEqual(['Alex Winterberry', 'Alex Frost'])
    for (const l of lines) expect(l.text.length).toBeLessThanOrEqual(400)
  })
  it('takes the family’s own order and names for the scroll', () => {
    const { here } = scrollNames(people(4), { first: ['p2', 'p0'], names: { p2: 'Grandma Rose Winterberry' } })
    expect(here.map(n => n.id)).toEqual(['p2', 'p0', 'p1', 'p3'])
    expect(here[0]).toMatchObject({ write: 'Grandma Rose Winterberry', say: 'Grandma Rose Winterberry' })
  })
  it('writes names in order, inside the recording, moving to a breath close by', () => {
    const line = nameLines({ players: people(6) })[0], times = nameTimes(line, 9, [1.05, 2.6])
    expect(times).toEqual([...times].sort((a, b) => a - b))
    expect(times.at(-1)).toBeLessThan(9)
    expect(times.some(t => t === 1.05 || t === 2.6)).toBe(true)
  })
  it('finds the end of a pause', () => {
    const rate = 1000, s = Float32Array.from({ length: 3000 }, (_, i) => (i < 1000 || i >= 1500 ? Math.sin(i) : 0))
    expect(pausesIn(s, rate)[0]).toBeCloseTo(1.5, 1)
  })
  it('goes through every part, and waits for the host before the rules', () => {
    const d = night(), at = t => rideAt(d, 1000 + t).part
    expect([0, TOUR_AT, GATES_AT, GUST_AT].map(at)).toEqual(['depart', 'tour', 'gates', 'welcome'])
    expect(rideAt(d, readyAt(d) + 3600000).part).toBe('ready')
    const r = night({ rulesAt: 5000 })
    expect(rideAt(r, 5001).part).toBe('rules')
    expect(rideAt(r, 5000 + LEAVE_AT).done).toBe(false)
    expect(rideAt(r, 5000 + RIDE_DONE).done).toBe(true)
  })
  it('follows the real recordings once the TV has said how long they are', () => {
    const d = night(), n = nameLines(d).length
    const r = rollOf(night({ roll: { at: 1000 + NAMES_AT, s: Array(n).fill(4) } }))
    expect(r.ends).toBe(1000 + NAMES_AT + n * 4500)
    // Somebody left since: it guesses again instead of using the wrong lengths.
    expect(rollOf(night({ roll: { at: 1000 + NAMES_AT, s: [4] } })).seconds).toHaveLength(n)
  })
  it('works with nobody on the list, and has a switch', () => {
    expect(rideAt(night({}, []), 1000 + 3600000).part).toBe('ready')
    expect(rideOn({ settings: {} })).toBe(true)
    expect(rideOn({ settings: { grandRide: false } })).toBe(false)
    expect(rideOn({ preview: {} })).toBe(false)
  })
  it('gives the first team its time only once the map has pulled back', () => {
    const d = { game: { settings: {} }, players: [], teams: [{ id: 't', name: 'T', members: [], boardedAt: 1 }], deck: [{ id: 'a', stop: 'letters' }, { id: 'b', stop: 'jar' }], live: { at: 0, step: 4, maps: true, pullIn: true, revealed: {}, answers: {}, votes: {}, bets: {} } }
    expect(mapClock(d, PULL_IN_MS + 1000).left).toBe(10)
    expect(mapClock({ ...d, live: { ...d.live, pullIn: false } }, PULL_IN_MS + 1000).left).toBeLessThan(10)
  })
})
