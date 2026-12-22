import { it, expect } from 'vitest'
import { STOPS } from './challenges.js'
import { existsSync } from 'node:fs'
import { BUILDINGS, KEEPERS, MAP_W, MAP_H } from './villageMap.js'

it('gives every stop in the game a building inside the painting', () => {
  expect(Object.keys(BUILDINGS).sort()).toEqual(STOPS.map(s => s.id).sort())
  for (const { box: [x, y, w, h] } of Object.values(BUILDINGS)) {
    expect(Math.min(x, y)).toBeGreaterThanOrEqual(0)
    expect(x + w).toBeLessThanOrEqual(MAP_W)
    expect(y + h).toBeLessThanOrEqual(MAP_H)
  }
})

it('stands each character by their own stop, above its sign, with a picture', () => {
  for (const [id, { name, feet: [x, y], tall, door }] of Object.entries(KEEPERS)) {
    const { box: [bx, by, w, h], sign } = BUILDINGS[id]
    expect(name).toBeTruthy()
    expect(tall).toBeLessThan(door)
    expect(existsSync(`public/art/map/${id}.webp`)).toBe(true)
    expect(x).toBeGreaterThan(bx)
    expect(x).toBeLessThan(bx + w)
    expect(y - tall).toBeGreaterThan(by)
    expect(y).toBeLessThan(Math.max(by + h, sign[1]))
  }
})
