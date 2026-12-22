import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { SCENES } from './index.js'
import { inGame } from '../lib/challenges.js'

describe('stops played as scenes', () => {
  it.each(Object.entries(SCENES))('%s is a real stop with its outside and set painted', (stop, { Scene, set }) => {
    expect(inGame(stop)).toBe(true)
    expect(Scene).toBeTypeOf('function')
    expect(set.startsWith(`${stop}-`)).toBe(true)
    for (const art of [`${stop}-1`, set]) expect(existsSync(`public/art/stops/${art}.jpg`), art).toBe(true)
  })
  it('has the picture of every prop the styles use', () => {
    const css = readFileSync('src/scenes/scenes.css', 'utf8')
    for (const [, file] of css.matchAll(/art\/set\/([\w-]+\.\w+)/g)) expect(existsSync(`public/art/set/${file}`), file).toBe(true)
  })
})
