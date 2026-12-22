import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { pickVoice, CAST, hostSay, hushHost, setLiveVoice } from './hostVoice.js'
import { readdirSync } from 'node:fs'
import { sayable, clipId, clipFor, LINES, RECORDED } from './castClips.js'
import { makeAsker, comingUp, rollLines } from './castLive.js'
import { sayJoe, stopJoe } from './narrator.js'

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
  it('says a line in parts, from the recording where there is one', () => {
    const played = []
    globalThis.Audio = class extends EventTarget { constructor(src) { super(); this.src = src; played.push(this) } play() { return Promise.resolve() } pause() {} }
    hostSay('tales', ['Tale number 1!', 'The dog ate it'], 'queue')
    expect(played.map(a => a.src)).toEqual([clipFor('tales', 'Tale number 1!')])
    expect(said()).toEqual([])
    played[0].onended()
    expect(said()).toEqual(['The dog ate it'])
    hushHost(); delete globalThis.Audio
  })
  it('plays the character’s own recording when it arrives in time', async () => {
    const played = []
    globalThis.Audio = class extends EventTarget { constructor(src) { super(); this.src = src } play() { played.push(this.src); return Promise.resolve() } pause() {} }
    setLiveVoice(() => Promise.resolve('blob:me'))
    hostSay('globe', 'It’s Max!', 'now')
    await vi.advanceTimersByTimeAsync(10)
    expect(played).toEqual(['blob:me'])
    expect(said()).toEqual([])
    setLiveVoice(null); hushHost(); delete globalThis.Audio
  })
  it('uses the browser’s voice if the recording takes too long', async () => {
    setLiveVoice(() => new Promise(() => {}))
    hostSay('globe', 'It’s Max!', 'now')
    await vi.advanceTimersByTimeAsync(4000)
    expect(said()).toEqual([])
    await vi.advanceTimersByTimeAsync(1500)
    expect(said()).toEqual(['It’s Max!'])
    setLiveVoice(null)
  })
  it('stops for Grandfather Joe, then carries on with what was waiting', () => {
    hostSay('tales', 'One', 'queue'); hostSay('tales', 'Two', 'queue')
    sayJoe({ text: 'Quiet down' })
    vi.advanceTimersByTime(1000)
    expect(said()).toEqual(['One', 'Quiet down'])
    spoken[1].onend()
    vi.advanceTimersByTime(300)
    expect(said()).toEqual(['One', 'Quiet down', 'Two'])
    stopJoe()
  })
})

describe('recordings', () => {
  it('has a file for every line marked as recorded, and marks every file', () => {
    const files = readdirSync('public/voice/cast').map(f => f.replace(/\.mp3$/, ''))
    expect(files.sort()).toEqual([...RECORDED].sort())
    const ids = Object.entries(LINES).flatMap(([who, ls]) => ls.map(l => clipId(who, l)))
    for (const id of RECORDED) expect(ids).toContain(id)
  })
  it('gives every ready-made line its own file, and finds it from the words on screen', () => {
    const ids = Object.entries(LINES).flatMap(([who, ls]) => ls.map(l => clipId(who, l)))
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(id).toMatch(/^[a-z0-9-]+$/)
    const [line] = LINES.portraits
    expect(clipFor('portraits', sayable(line), new Set([clipId('portraits', line)]))).toContain('voice/cast/portraits-')
    expect(clipFor('portraits', 'Something new', new Set(ids))).toBe(null)
  })
  it('asks once per line and stops asking when there is no key', async () => {
    const calls = []
    const ask = makeAsker(async (who, t) => { calls.push(t); return { url: 'u:' + t } }, async u => u)
    expect(await ask('pip', 'Hello')).toBe('u:Hello')
    await ask('pip', 'Hello')
    expect(calls).toEqual(['Hello'])
    let n = 0
    const none = makeAsker(async () => { n++; return { error: 'no_key' } }, async u => u)
    expect(await none('pip', 'A')).toBe(null)
    expect(none('pip', 'B')).toBe(null)
    expect(n).toBe(1)
  })
  it('gets the roll call and the next stories ready ahead of time', () => {
    const players = [{ id: 'a', name: 'Ann' }, { id: 'b', name: 'Bo' }, { id: 'c', name: 'Cy' }]
    const teams = [{ id: 't', captain: 'a', members: ['a', 'b', 'c'] }]
    expect(rollLines({ teams, players })[0][1]).toBe('Captain Ann, with Bo and Cy!')
    const data = { teams, players, live: { step: 0 }, deck: [{ id: 'tales-0', stop: 'tales', options: [{ id: 'l0', label: 'X' }], answer: 'l0' }] }
    expect(comingUp(data)).toEqual([['pip', 'Captain Ann, with Bo and Cy!'], ['tales', 'X']])
  })
})
