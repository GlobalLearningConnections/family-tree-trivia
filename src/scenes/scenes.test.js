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
  it('has the picture of every prop the scenes use', () => {
    const code = ['scenes.css', 'Stage.jsx', 'MagicGlobe.jsx'].map(f => readFileSync(`src/scenes/${f}`, 'utf8')).join('\n')
    for (const [, file] of code.matchAll(/art\/set\/([\w-]+\.\w+)/g)) expect(existsSync(`public/art/set/${file}`), file).toBe(true)
  })
})
