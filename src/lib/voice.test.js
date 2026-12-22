import { describe, it, expect } from 'vitest'
import { duckFor, voiceBusy } from './voice.js'

const clip = () => { const a = new EventTarget(); a.paused = true; a.ended = false; a.error = null; return a }

describe('knowing when somebody is talking', () => {
  it('is busy only while a clip plays, even if it is paused and replayed', () => {
    const a = clip(); duckFor(a)
    expect(voiceBusy()).toBe(false)
    a.paused = false
    expect(voiceBusy()).toBe(true)
    a.paused = true
    expect(voiceBusy()).toBe(false)
    a.paused = false
    expect(voiceBusy()).toBe(true)
    a.ended = true; a.dispatchEvent(new Event('ended'))
    expect(voiceBusy()).toBe(false)
  })
  it('stays busy until the last of two clips ends', () => {
    const a = clip(), b = clip(); duckFor(a); duckFor(b); a.paused = b.paused = false
    a.dispatchEvent(new Event('ended'))
    expect(voiceBusy()).toBe(true)
    b.dispatchEvent(new Event('ended'))
    expect(voiceBusy()).toBe(false)
  })
  it('lets go of a clip that failed to load', () => {
    const a = clip(); duckFor(a); a.paused = false; a.error = {}
    expect(voiceBusy()).toBe(false)
  })
})
