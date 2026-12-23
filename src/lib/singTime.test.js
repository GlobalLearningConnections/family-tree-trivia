import { describe, it, expect } from 'vitest'
import { bellAt, lineAt, showAt, wordTimes, nudged, nudgeOf } from './singTime.js'
import { heardAt } from './mixer.js'

const lines = [
  { text: 'one two three', t: 10, words: [{ w: 'one', t: 10 }, { w: 'two', t: 10.4 }, { w: 'three', t: 12 }] },
  { text: 'four five', t: 12.5 },
  { text: 'six', t: 20 },
]
describe('sing-along timing', () => {
  it('lands the bell on each word exactly as it starts', () => {
    const ts = wordTimes(lines, 0)
    ts.forEach((t, i) => {
      expect(bellAt(ts, t).w).toBe(i)
      if (i) { const b = bellAt(ts, t - 0.001); expect([b.from, b.to]).toEqual([i - 1, i]); expect(b.f).toBeGreaterThan(0.99) }
    })
  })
  it('never jumps between two frames', () => {
    const ts = wordTimes(lines, 0), at = p => { const b = bellAt(ts, p); return b.from + (b.to - b.from) * b.f }
    for (let p = 9.4; p < 13; p += 1 / 60) expect(Math.abs(at(p + 1 / 60) - at(p))).toBeLessThan(0.06)
  })
  it('rests on a long note, then hops', () => {
    const ts = wordTimes(lines, 0)
    expect(bellAt(ts, 11).f).toBe(0)
    expect(bellAt(ts, 11.8).f).toBeGreaterThan(0.5)
  })
  it('brings a line up early, but not over the last word', () => {
    expect(showAt(lines, 0)).toBeCloseTo(9.4)
    expect(showAt(lines, 1)).toBeCloseTo(12.35)
    expect(showAt(lines, 2)).toBeCloseTo(19.4)
    expect([lineAt(lines, 9), lineAt(lines, 9.5), lineAt(lines, 12.2), lineAt(lines, 12.4)]).toEqual([-1, 0, 0, 1])
  })
  it('nudges in small steps and stays within a second', () => {
    expect(nudged({ settings: {} }, 1)).toBe(0.05)
    expect(nudged({ settings: { carolNudge: 0.05 } }, -1)).toBe(0)
    expect(nudged({ settings: { carolNudge: 1 } }, 1)).toBe(1)
    expect(nudgeOf({ settings: { carolNudge: 'x' } })).toBe(0)
  })
  it('follows what the speakers play, not what was sent to them', () => {
    expect(heardAt({ currentTime: 5, outputLatency: 0.2 })).toBeCloseTo(4.8)
    expect(heardAt({ currentTime: 5 })).toBe(5)
  })
})
