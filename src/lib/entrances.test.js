import { describe, it, expect } from 'vitest'
import { existsSync } from 'node:fs'
import { ENTRANCES, entranceArt } from './entrances.js'
import { SCENES } from '../scenes/index.js'

describe('the way in to each stop', () => {
  it('is there for every stop you go into (the sweet shop has its own)', () => {
    expect(Object.keys(ENTRANCES).sort()).toEqual([...Object.keys(SCENES), 'snowball'].sort())
  })
  it('has every picture, and an opening inside the painting', () => {
    for (const [id, { opens, box }] of Object.entries(ENTRANCES)) {
      for (const f of entranceArt(id)) expect(existsSync(`public/${f}`), f).toBe(true)
      if (opens === 'branches') continue
      const [left, top, width, height] = box
      expect(left > 0 && top > 0 && left + width < 100 && top + height < 100, id).toBe(true)
    }
    expect(existsSync('public/art/stops/snowball-in.jpg')).toBe(true)
  })
  it('has nothing for a stop without one', () => expect(entranceArt('express')).toEqual([]))
})
