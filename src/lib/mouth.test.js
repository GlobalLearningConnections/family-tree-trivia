import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { loudParts, shape, mouthOf, STEP } from './mouth.js'
import { hostSay, hushHost } from './hostVoice.js'

describe('mouths', () => {
  it('opens on loud parts and closes in the gaps', () => {
    const rate = 12000, n = rate * STEP
    const s = new Float32Array(n * 4)
    for (let i = 0; i < s.length; i++) s[i] = [0.5, 0, 0.2, 0.5][Math.floor(i / n)] * (i % 2 ? 1 : -1)
    expect(loudParts(s, rate).map(l => shape(l))).toEqual([2, 0, 1, 2])
    expect(loudParts(new Float32Array(n * 2), rate).map(l => shape(l))).toEqual([0, 0])
  })

  describe('follow the voice', () => {
    beforeEach(() => {
      vi.useFakeTimers()
      vi.stubGlobal('fetch', () => new Promise(() => {})) // the recording can't be read yet
      const from = Date.now()
      globalThis.Audio = class extends EventTarget { constructor() { super(); globalThis.said = this } get currentTime() { return (Date.now() - from) / 1000 } play() { return Promise.resolve() } pause() {} }
    })
    afterEach(() => { hushHost(); vi.useRealTimers(); delete globalThis.said; delete globalThis.Audio; vi.unstubAllGlobals() })
    it('moves only the one talking, only while they talk', () => {
      expect(mouthOf('jar')).toBe(null)
      hostSay('jar', 'Ooh, I do love a good guess!')
      expect(mouthOf('jar')).toBe(1)
      expect(mouthOf('globe')).toBe(null)
      const seen = new Set()
      for (let i = 0; i < 20; i++) { vi.advanceTimersByTime(140); seen.add(mouthOf('jar')) }
      expect([...seen].sort()).toEqual([0, 1, 2])
      globalThis.said.onended()
      expect(mouthOf('jar')).toBe(null)
    })
  })
})

describe('characters on the TV', () => {
  const tv = readFileSync('src/pages/Tv.jsx', 'utf8') + readFileSync('src/components/HostStand.jsx', 'utf8')
  // Miss Puff once shared the class "puff" with the train's steam, and kept fading away.
  it('no other style is using a character’s name', () => {
    const css = readFileSync('src/index.css', 'utf8') + readFileSync('src/tv.css', 'utf8')
    for (const name of ['puff', 'flashbulb', 'tilly', 'figgy', 'orion', 'hoot', 'wick', 'bristle', 'flipflop']) expect(css).not.toMatch(new RegExp(`(^|[\\s,}])\\.${name}\\b`, 'm'))
  })
  it('has every mouth picture', () => {
    const used = [...tv.matchAll(/<Character .*?art="([^"]+)".*?\/>/g)]
    expect(used.length).toBe(19) // eight on their own screens, and eleven standing by (HostStand)
    for (const [, art] of used) for (const m of ['closed', 'half', 'open']) expect(existsSync(`public/art/${art}-${m}.png`), `${art}-${m}`).toBe(true)
    // The twin penguins share a painting, with a mouth each.
    for (const f of ['flipflop-closed', 'flip-half', 'flip-open', 'flop-half', 'flop-open']) expect(existsSync(`public/art/flipflop/${f}.png`), f).toBe(true)
  })
})
