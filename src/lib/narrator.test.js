import { describe, it, expect } from 'vitest'
import { existsSync } from 'node:fs'
import { lineFor, trainLine, LINES } from './narrator.js'
import { trainRole } from './score.js'
import { makeSteps } from './steps.js'
import { STOPS } from './challenges.js'

describe('the narrator', () => {
  it('explains the train at the start, and only names the Conductors on the rides between stops', () => {
    const steps = makeSteps(STOPS.filter(s => s.defaultCount).map(s => ({ id: 'q-' + s.id, stop: s.id })))
    const rides = steps.filter(s => s.type === 'train')
    expect(rides.length).toBeGreaterThan(2)
    for (const s of rides) expect(lineFor(s, null, [{ name: 'The Penguins' }])).toBe('train-lead+team-penguin+train-go')
    expect(steps.filter(s => lineFor(s, null) === 'intro')).toHaveLength(1)
  })
  it('is true in a tie, and never guesses at a name a captain typed', () => {
    expect(trainLine([{ name: 'The Yetis' }, { name: 'The Snow Owls' }])).toBe('train-tie+team-yeti+team-owl+train-go')
    expect(trainLine([{ name: 'Penguin Power' }])).toBe('train-go')
    expect(trainLine([{ name: 'The Yetis' }, { name: 'Penguin Power' }])).toBe('train-tie+train-go')
  })
  it('never calls a team level on points the Caboose', () => {
    const roles = (...pts) => { const o = pts.map((_, i) => ({ id: i })); return o.map((_, i) => trainRole(pts, o, i)) }
    expect(roles(7, 7)).toEqual(['Conductor', 'Conductor'])
    expect(roles(7, 4, 2)).toEqual(['Conductor', null, 'Caboose'])
    expect(roles(7, 2, 2)).toEqual(['Conductor', null, null])
  })
  it('has a recording for every line', () => {
    for (const k of LINES) expect(existsSync(`public/voice/narrator/${k}.mp3`), k).toBe(true)
  })
})
