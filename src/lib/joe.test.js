import { describe, it, expect } from 'vitest'
import { existsSync } from 'node:fs'
import { READY, CHEEKY, joeName, joePeople, welcomes, spoken, linesLeft, MAX_LINE } from './joe.js'

const people = (...names) => names.map((name, i) => ({ id: 'p' + i, name }))

describe('Father Christmas’s sound board', () => {
  it('has a recording for every ready-made line', () => {
    for (const l of READY) expect(existsSync(`public/voice/joe/${l.id}.mp3`), l.id).toBe(true)
  })
  it('calls people by the name that was set, a title and name, or their first name', () => {
    expect(joeName({ name: 'Charles Testerson' })).toBe('Charles')
    expect(joeName({ name: 'Uncle Chuck' })).toBe('Uncle Chuck')
    expect(joeName({ name: 'Charles Testerson', joeName: ' Uncle Chuck ' })).toBe('Uncle Chuck')
    expect(joeName({ name: 'Nancy Testerson' })).toBe('Nancy')
  })
  it('never teases someone the family is remembering', () => {
    expect(joePeople([{ name: 'Rose', memorial: true }, { name: 'Max' }, { name: ' ' }]).map(p => p.name)).toEqual(['Max'])
  })
  it('puts the name in every cheeky line and suits the wording to the person', () => {
    for (const c of CHEEKY) expect(c.say('Uncle Chuck', {})).toContain('Uncle Chuck')
    expect(CHEEKY[0].say('Uncle Chuck', { gender: 'boy' })).toContain('be a good chap')
    expect(CHEEKY[0].say('Sam', { gender: 'nonbinary' })).toContain('be a good sport')
  })
  it('welcomes everyone by name, in lines short enough to record', () => {
    const names = Array.from({ length: 60 }, (_, i) => `Person${i}`)
    const lines = welcomes(people(...names))
    for (const l of lines) expect(l.length).toBeLessThanOrEqual(MAX_LINE)
    for (const n of names) expect(lines.filter(l => new RegExp(`\\b${n}\\b`).test(l))).toHaveLength(1)
    expect(welcomes([])).toEqual([])
  })
  it('leaves the [how to say it] notes out of the browser voice', () => {
    expect(spoken('[playfully] No peeking,  Max! [laughs] Ha.')).toBe('No peeking, Max! Ha.')
  })
  it('estimates how many lines are left', () => {
    expect(linesLeft({ used: 1954, limit: 2000 })).toBe(1)
    expect(linesLeft({ used: 2010, limit: 2000 })).toBe(0)
    expect(linesLeft(null)).toBe(null)
  })
})
