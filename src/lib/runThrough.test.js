import { describe, it, expect } from 'vitest'
import { pace } from './runThrough.js'
import { playedBefore, startStep, endStep, answerFor } from './preview.js'
import { STOPS } from './challenges.js'
import { makeSteps } from './steps.js'
import { scoreQuestion } from './score.js'
import { now, setWarp } from './clock.js'

const deckFor = id => [...playedBefore(id), id].filter(x => STOPS.find(s => s.id === x)?.defaultCount).map(x => ({ id: 'q-' + x, stop: x, kind: 'choice' }))

describe('run-throughs', () => {
  it('covers every stop from the train rolling in to the end of the round', () => {
    for (const { id } of STOPS) {
      const steps = makeSteps(id === 'express' ? [{ id: 'q', stop: 'letters' }] : deckFor(id))
      const a = startStep(steps, id), b = endStep(steps, id)
      expect(a, id).toBeGreaterThanOrEqual(0)
      expect(b, id).toBeGreaterThan(a)
      const shown = steps.slice(a, b + 1)
      expect(shown.some(s => s.stop === id), id).toBe(true)
      if (STOPS.find(s => s.id === id).defaultCount && !['letters'].includes(id)) expect(shown[0].type, id).toBe('train')
      if (STOPS.find(s => s.id === id).defaultCount && id !== 'snowball') expect(shown.at(-1).type, id).toBe('train')
    }
  })
  it('always reveals before the question runs out', () => {
    for (const seconds of [10, 15, 30, 60]) for (const kind of ['choice', 'clues', 'number', 'order', 'poll']) {
      const p = pace({ kind, seconds })
      expect(p.reveal).toBeLessThan(seconds * 1000)
      expect(Math.max(...p.us, ...p.them)).toBeLessThan(p.reveal)
    }
  })
  it('gives right answers that score and wrong ones that do not', () => {
    const opts = ['a', 'b', 'c', 'd'].map(id => ({ id, label: id }))
    const q = { kind: 'choice', options: opts, answer: 'a', points: 2 }
    const pts = r => scoreQuestion(q, { t1: { value: answerFor(q, r) } }, [{ id: 't1' }]).t1
    expect(pts(true)).toBe(2)
    expect(pts(false)).toBe(0)
  })
  it('holds and speeds up the clock, then lets go of it', () => {
    setWarp({ at: 5000, from: Date.now() - 1000, rate: 0 }); expect(now()).toBe(5000)
    setWarp({ at: 5000, from: Date.now() - 1000, rate: 2 }); expect(now()).toBeGreaterThanOrEqual(7000)
    setWarp(null); expect(Math.abs(now() - Date.now())).toBeLessThan(5)
  })
})
