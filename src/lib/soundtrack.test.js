import { describe, it, expect } from 'vitest'
import { sceneFor, gainFor, musicOn, musicVolume, CUES, OVERTURE } from './soundtrack.js'
import { makeSteps } from './steps.js'
import { STOPS } from './challenges.js'

describe('background music', () => {
  it('has a scene for every screen of the night, and silence only for Carol-oke songs', () => {
    const deck = STOPS.map(s => ({ id: s.id, stop: s.id, kind: s.id === 'carols' ? 'sing' : 'choice' }))
    for (const step of makeSteps(deck)) {
      const q = deck.find(d => d.id === step.q)
      const s = sceneFor(step, q)
      if (q?.kind === 'sing') expect(s).toBeNull()
      else expect(s.level).toBeGreaterThan(0)
    }
  })
  it('is loudest, with the train heard, only while the train travels', () => {
    const train = sceneFor({ type: 'train', stop: 'trim' })
    expect(train).toMatchObject({ level: 1, train: 1, piece: 'journey', cue: CUES.journey.departure })
    for (const type of ['stop', 'q', 'reveal', 'intro']) {
      const s = sceneFor({ type }, { kind: 'choice' })
      expect(s.train).toBe(0)
      expect(s.level).toBeLessThan(0.6)
    }
  })
  it('opens the show, and ends it, on the big drums', () => {
    expect(sceneFor({ type: 'lobby' })).toMatchObject({ piece: 'opening', cue: 0, bold: OVERTURE })
    expect(OVERTURE).toBeGreaterThan(CUES.opening.slam) // Joe waits for the orchestra to land
    for (const type of ['key', 'northpole', 'awards']) expect(sceneFor({ type }).piece).toBe('opening')
    for (const type of ['rollcall', 'intro', 'train', 'mailbox']) expect(sceneFor({ type }).piece).toBe('journey')
  })
  it('dips under a voice and obeys the volume', () => {
    const train = sceneFor({ type: 'train' }), quiet = sceneFor({ type: 'q' }, { kind: 'choice' })
    expect(gainFor(train, 100, false)).toBe(1)
    expect(gainFor(train, 100, true)).toBeLessThanOrEqual(0.16)
    expect(gainFor(quiet, 70, true)).toBeLessThan(gainFor(quiet, 70, false) / 3)
    expect(gainFor(train, 0, false)).toBe(0)
    expect(gainFor(null, 100, false)).toBe(0)
  })
  it('is on at a sensible volume for villages saved before it existed', () => {
    expect(musicOn({ settings: {} })).toBe(true)
    expect(musicOn({ settings: { music: false } })).toBe(false)
    expect(musicVolume({ settings: {} })).toBe(85)
    expect(musicVolume({ settings: { musicVolume: 0 } })).toBe(0)
    expect(musicVolume({ settings: { musicVolume: 400 } })).toBe(100)
  })
})
