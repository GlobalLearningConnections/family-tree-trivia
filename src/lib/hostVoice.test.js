import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { pickVoice, sayable, CAST, hostSay, hushHost } from './hostVoice.js'

const v = (name, lang = 'en-US') => ({ name, lang })
const MAC = [v('Albert'), v('Bad News'), v('Bubbles'), v('Zarvox'), v('Whisper'), v('Junior'), v('Grandma (English (US))'), v('Daniel', 'en-GB'), v('Samantha'), v('Karen', 'en-AU'), v('Moira', 'en-IE'), v('Thomas', 'fr-FR'), v('Google US English'), v('Google UK English Female', 'en-GB'), v('Google UK English Male', 'en-GB')]

describe('the characters’ browser voices', () => {
  it('keeps every character at a natural pitch and pace', () => {
    for (const c of Object.values(CAST)) {
      expect(c.pitch).toBeGreaterThanOrEqual(0.85)
      expect(c.pitch).toBeLessThanOrEqual(1.1)
      expect(c.rate).toBeGreaterThanOrEqual(0.88)
      expect(c.rate).toBeLessThanOrEqual(1)
    }
  })
  it('never picks a novelty voice or one for another language', () => {
    for (const who of Object.keys(CAST)) expect(pickVoice(MAC, who).name).toMatch(/^(Daniel|Samantha|Karen|Moira|Google)/)
    expect(pickVoice([v('Zarvox'), v('Thomas', 'fr-FR')], 'pip')).toBe(null)
  })
  it('prefers the clearest version of a voice', () => {
    expect(pickVoice([v('Daniel', 'en-GB'), v('Daniel (Enhanced)', 'en-GB'), v('Daniel (Premium)', 'en-GB')], 'tales').name).toBe('Daniel (Premium)')
  })
  it('says plain words where the bubble shows an accent', () => {
    expect(sayable('♪ Zis little face! Under ze cloth I go… ♪')).toBe('This little face! Under the cloth I go…')
  })
})

describe('taking turns', () => {
  let spoken
  beforeEach(() => {
    vi.useFakeTimers()
    spoken = []
    globalThis.SpeechSynthesisUtterance = class { constructor(t) { this.text = t } }
    globalThis.window = { speechSynthesis: { getVoices: () => MAC, speak: u => spoken.push(u), cancel: vi.fn() } }
    hushHost()
  })
  afterEach(() => { hushHost(); vi.useRealTimers(); delete globalThis.window; delete globalThis.SpeechSynthesisUtterance })
  const said = () => spoken.map(u => u.text)

  it('finishes a story before starting the next', () => {
    hostSay('tales', 'One', 'queue'); hostSay('tales', 'Two', 'queue')
    expect(said()).toEqual(['One'])
    spoken[0].onend()
    expect(said()).toEqual(['One', 'Two'])
  })
  it('skips small talk while somebody is mid-sentence', () => {
    hostSay('jar', 'Welcome'); hostSay('jar', 'Chatter')
    spoken[0].onend()
    expect(said()).toEqual(['Welcome'])
  })
  it('lets the answer interrupt, and ignores the old line ending', () => {
    hostSay('tales', 'One', 'queue'); hostSay('tales', 'Two', 'queue'); hostSay('tales', 'The fib!', 'now')
    spoken[0].onend()
    expect(said()).toEqual(['One', 'The fib!'])
  })
  it('carries on if the browser never says it finished', () => {
    hostSay('tales', 'One', 'queue'); hostSay('tales', 'Two', 'queue')
    vi.advanceTimersByTime(10000)
    expect(said()).toEqual(['One', 'Two'])
  })
  it('says nothing more once the screen has gone', () => {
    hostSay('tales', 'One', 'queue'); hostSay('tales', 'Two', 'queue'); hushHost()
    spoken[0].onend()
    vi.advanceTimersByTime(10000)
    expect(said()).toEqual(['One'])
  })
})
