import { it, expect } from 'vitest'
import { STOPS } from './challenges.js'
import { BUILDINGS, MAP_W, MAP_H } from './villageMap.js'

it('gives every stop in the game a building inside the painting', () => {
  expect(Object.keys(BUILDINGS).sort()).toEqual(STOPS.map(s => s.id).sort())
  for (const { box: [x, y, w, h] } of Object.values(BUILDINGS)) {
    expect(Math.min(x, y)).toBeGreaterThanOrEqual(0)
    expect(x + w).toBeLessThanOrEqual(MAP_W)
    expect(y + h).toBeLessThanOrEqual(MAP_H)
  }
})
