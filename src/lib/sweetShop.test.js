import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { signWords, DOOR_AT, HELLO_AT, WALK_AT, ARRIVE_MS } from './sweetShop.js'
import { showFor } from './runThrough.js'

describe('the sweet shop', () => {
  it('writes who is asking above the question, and keeps every word of it', () => {
    expect(signWords({ prompt: 'Aunt Lily asks: How many lights: 100 or more?' })).toEqual({ kicker: 'Aunt Lily asks…', text: 'How many lights: 100 or more?' })
    expect(signWords({ prompt: 'Remembering Walter: How many years was he Santa?', remembering: ['Walter'] })).toEqual({ kicker: 'In loving memory of Walter', text: 'How many years was he Santa?' })
    expect(signWords({ prompt: 'Add up the ages of everyone here.' })).toEqual({ kicker: '', text: 'Add up the ages of everyone here.' })
  })
  it('gives a run-through time to arrive before it moves on', () => {
    expect(DOOR_AT < HELLO_AT && HELLO_AT < WALK_AT && WALK_AT < ARRIVE_MS).toBe(true)
    expect(showFor({ type: 'stop', stop: 'jar' }, null, 8)).toBeGreaterThanOrEqual(ARRIVE_MS)
    expect(readFileSync('src/shop.css', 'utf8')).toContain(`shop-shots ${ARRIVE_MS / 1000}s`)
  })
  it('has every picture and sound it needs', () => {
    for (const f of ['art/set/price-sign.webp', 'art/set/sweet-shop-front.webp', 'art/set/sweet-shop-door.webp', 'art/stops/jar-2.jpg', 'sound/shop-bell.mp3']) expect(existsSync(`public/${f}`), f).toBe(true)
  })
})
