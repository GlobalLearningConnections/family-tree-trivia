import { describe, it, expect } from 'vitest'
import { pace } from './runThrough.js'
import { playedBefore, startStep, endStep, answerFor } from './preview.js'
import { STOPS } from './challenges.js'
import { makeSteps } from './steps.js'
import { scoreQuestion } from './score.js'
import { now, setWarp } from './clock.js'
import { putPreview, loadGame } from './store.js'
import { goTo } from './night.js'

const deckFor = id => [...playedBefore(id), id].filter(x => STOPS.find(s => s.id === x)?.defaultCount).map(x => ({ id: 'q-' + x, stop: x, kind: 'choice' }))

describe('run-throughs', () => {
  it('covers every stop from the train rolling in to the end of the round', () => {
    for (const grand of [false, true]) for (const { id } of STOPS) {
      const steps = makeSteps(id === 'express' ? [{ id: 'q', stop: 'letters' }] : deckFor(id), grand)
      const a = startStep(steps, id), b = endStep(steps, id)
      expect(a, id).toBeGreaterThanOrEqual(0)
      expect(b, id).toBeGreaterThan(a)
      const shown = steps.slice(a, b + 1)
      expect(shown.some(s => s.stop === id), id).toBe(true)
      if (id !== 'mailbox') expect(shown.some(s => s.stop === 'mailbox'), id).toBe(false)
      expect(new Set(shown.map(s => s.stop ?? 'express')).size, id).toBe(1)
      if (STOPS.find(s => s.id === id).defaultCount) expect(shown[0].type, id).toBe('stop')
      if (STOPS.find(s => s.id === id).defaultCount && id !== 'snowball') expect(shown.at(-1).type, id).toBe('train')
    }
  })
  it('stays in its own stop when somebody keeps pressing Next', async () => {
    const deck = deckFor('tales'), steps = makeSteps(deck), start = startStep(steps, 'tales'), end = endStep(steps, 'tales')
    putPreview({ game: { code: 'PVTEST', preview: { start, end } }, players: [], subs: [], teams: [], deck: deck.map(q => ({ ...q, seconds: 30 })), live: { step: start, answers: {}, votes: {}, revealed: {} } })
    for (let n = 0; n < 9; n++) { const d = await loadGame('PVTEST'); await goTo(d, d.live.step + 1) }
    const { live } = await loadGame('PVTEST')
    expect(steps[live.step]).toEqual({ type: 'train', stop: 'tales' })
    expect(live.over).toBe(true)
    for (let n = 0; n < 9; n++) { const d = await loadGame('PVTEST'); await goTo(d, d.live.step - 1) }
    expect((await loadGame('PVTEST')).live).toMatchObject({ step: start, over: null })
  })
  it('opens the mailbox on game night only after the last question', () => {
    const steps = makeSteps(STOPS.filter(s => s.defaultCount).flatMap(s => [1, 2].map(n => ({ id: s.id + n, stop: s.id }))))
    const at = steps.map((s, i) => (s.stop === 'mailbox' ? i : -1)).filter(i => i >= 0)
    expect(at[0]).toBeGreaterThan(steps.findLastIndex(s => s.type === 'q' || s.type === 'reveal'))
    expect(steps.slice(at[0]).map(s => s.type)).toEqual(['mailbox', 'key', 'northpole', 'awards'])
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
