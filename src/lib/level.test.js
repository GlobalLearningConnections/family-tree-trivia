import { describe, it, expect } from 'vitest'
import { loudness, levelled, wav, TARGET } from './level.js'

const RATE = 44100
// Half a second of quiet, then a second of "speech" at the given loudness.
const clip = amp => Float32Array.from({ length: RATE * 1.5 }, (_, i) => (i < RATE / 2 ? 0 : amp * Math.sin(i / 20)))

describe('bringing recordings level with Joe', () => {
  it('lifts a quiet voice and lowers a loud one to the same loudness', () => {
    for (const amp of [0.06, 0.15, 0.6]) expect(loudness(levelled(clip(amp), RATE), RATE)).toBeCloseTo(TARGET, 1)
  })
  it('never goes loud enough to crackle', () => {
    const spiky = clip(0.05); spiky[RATE] = 0.9
    expect(levelled(spiky, RATE).reduce((m, x) => Math.max(m, Math.abs(x)), 0)).toBeLessThanOrEqual(0.841)
  })
  it('leaves silence alone', () => {
    expect(levelled(new Float32Array(RATE), RATE).every(x => x === 0)).toBe(true)
  })
  it('makes a sound file of the right length', () => {
    expect(wav(new Float32Array(100), RATE).size).toBe(244)
  })
})
