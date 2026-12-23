import { describe, it, expect } from 'vitest'
import { readFileSync, existsSync, statSync } from 'node:fs'
import { WELCOME, RIDE_MS, HELLO_MS, trainArrives, rollsUp, arrivalPart, insideAt, readyAt } from './arrival.js'
import { HOW_TO_PLAY } from './howToPlay.js'
import { clipFor } from './castClips.js'
import { stopPictures } from './stopArt.js'
import { STOPS } from './challenges.js'
import { buildDeck } from './deck.js'
import { helloOf, RULES } from './hosts.js'

describe('the train rolling up to a stop', () => {
  it('is on for game night unless it is switched off, and always on in the run-throughs', () => {
    expect(trainArrives({ settings: {} })).toBe(true)
    expect(trainArrives({ settings: { trainArrives: false } })).toBe(false)
    expect(trainArrives({ settings: { trainArrives: false }, preview: { arrive: true } })).toBe(true)
  })
  it('never starts halfway through a game that began without it', () => {
    expect(rollsUp({ game: { settings: {} }, deck: [{ first: true }, {}] })).toBe(false)
    expect(rollsUp({ game: { settings: {} }, deck: [{ greeted: true }, {}] })).toBe(true)
  })
  it('rides, says hello, then goes inside, at every stop', () => {
    for (const { id } of STOPS) {
      expect(arrivalPart(id, 0)).toBe('ride')
      expect(arrivalPart(id, RIDE_MS)).toBe('hello')
      expect(arrivalPart(id, insideAt(id))).toBe('inside')
      expect(readyAt(id), id).toBeGreaterThanOrEqual(insideAt(id))
    }
  })
  it('only says lines that are already recorded', () => {
    for (const { id } of STOPS) {
      expect(WELCOME[id]?.length, id).toBeGreaterThan(0)
      for (const [who, line] of WELCOME[id] ?? []) expect(clipFor(who, line), line).toBeTruthy()
    }
  })
  it('gives every welcome time to finish before anyone walks in', () => {
    for (const { id } of STOPS) {
      // Every clip is 80 kbps, so its size says how long it is.
      const said = WELCOME[id].reduce((t, [who, line]) => t + statSync('public/' + clipFor(who, line).replace(/^\/(family-tree-trivia\/)?/, '').replace(/\?.*/, '')).size / 10, 0)
      expect(insideAt(id) - RIDE_MS - HELLO_MS - said, id).toBeGreaterThan(800)
    }
  })
  it('has each character explain their own round, and finish before it is ready to begin', () => {
    for (const { id } of STOPS.filter(s => s.defaultCount)) {
      expect(RULES[id]?.length, id).toBeGreaterThan(0)
      const said = RULES[id].reduce((t, [who, line]) => t + statSync('public/' + clipFor(who, line).replace(/^\/(family-tree-trivia\/)?/, '').replace(/\?.*/, '')).size / 10, 0)
      expect(readyAt(id) - insideAt(id) - said, id).toBeGreaterThan(800)
    }
  })
  it('does not say hello again at the first question', () => {
    const players = ['Ann', 'Bo', 'Cy', 'Di', 'Ed'].map((name, i) => ({ id: 'p' + i, name, age: String(20 + i * 7), profile: {} }))
    const settings = { stops: { trim: { on: true, count: 2 } } }
    const first = settings => buildDeck({ game: { family: 'X', settings }, players, subs: [] }, 3)[0]
    const before = first({ ...settings, trainArrives: false }), after = first(settings)
    expect(helloOf(before).length).toBe(1)
    expect(helloOf(after).length).toBe(0)
    expect(after.seconds).toBeLessThan(before.seconds)
  })
})

describe('each stop’s page', () => {
  it('has three pictures and says how to play', () => {
    for (const { id } of STOPS) {
      const pics = stopPictures(id)
      expect(pics.length, id).toBe(3)
      for (const p of pics) expect(existsSync('public/' + p.replace(/^\/(family-tree-trivia\/)?/, '').replace(/\?.*/, '')), p).toBe(true)
      expect(HOW_TO_PLAY[id]?.send && HOW_TO_PLAY[id].answer && HOW_TO_PLAY[id].play, id).toBeTruthy()
    }
  })
  it('has a picture for a team whose name we have no mascot for', () => {
    expect(readFileSync('public/art/teams/wreath.svg', 'utf8')).toContain('<svg')
  })
})
