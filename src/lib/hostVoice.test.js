import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { pickVoice, CAST, hostSay, hushHost, setLiveVoice } from './hostVoice.js'
import { readdirSync } from 'node:fs'
import { sayable, clipId, clipFor, clipParts, readerFor, LINES, PRETEND, RECORDED } from './castClips.js'
import { makeAsker, comingUp, rollLines, familyLines } from './castLive.js'
import { readingOf } from './reading.js'
import { puffReveal, helloOf } from './hosts.js'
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
    await vi.advanceTimersByTimeAsync(8000)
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
  it('has a recording for every ready-made line, and no leftovers', () => {
    const files = readdirSync('public/voice/cast').map(f => f.replace(/\.mp3$/, ''))
    expect(files.sort()).toEqual([...RECORDED].sort())
    const ids = [LINES, PRETEND].flatMap(set => Object.entries(set).flatMap(([who, ls]) => ls.map(l => clipId(who, l))))
    expect(ids.sort()).toEqual([...RECORDED].sort())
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
  it('tries again after a hiccup', async () => {
    let n = 0
    const ask = makeAsker(async () => (++n < 3 ? { error: 'server' } : { url: 'u' }), async u => u, 1)
    expect(await ask('pip', 'A')).toBe('u')
    expect(n).toBe(3)
  })
  it('has a recording for every line in every run-through', async () => {
    const m = new Map()
    vi.stubGlobal('localStorage', { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) })
    vi.stubGlobal('fetch', async () => ({ blob: async () => new Blob(['x']) }))
    vi.doMock('./songPack.js', () => ({ installSongPack: async () => {} }))
    vi.doMock('./studio.js', () => ({ dropDemoSongs: async () => {}, loadStudio: async () => ({ ready: m.has('mine') }), studioStatus: s => ({ ready: s.ready }) }))
    const { makePreview } = await import('./preview.js')
    const missing = []
    const check = (who, text) => { if (!clipParts(who, text).every(p => clipFor(readerFor(who, p), p))) missing.push(`${who}: ${text}`) }
    for (const stop of ['express', 'letters', 'lightup', 'trim', 'snowball', 'tales', 'jar', 'portraits', 'globe', 'carols', 'carols mine']) {
      if (stop === 'carols mine') m.set('mine', '1')
      const songs = [{ title: 'It’s Beginning to Look a Lot Like Christmas' }]
      const id = stop.split(' ')[0]
      const code = await makePreview({ game: { code: 'AAAAA', family: 'X', settings: { songs } } }, id, true)
      const d = await (await import('./store.js')).loadGame(code)
      if (id === 'express') rollLines(d).flat().forEach(l => check('express', l))
      const qs = d.deck.filter(q => q.stop === id)
      if (id !== 'express') expect(qs.length, stop).toBeGreaterThan(0)
      const [a, b] = d.teams.map(t => t.name)
      for (const q of qs) {
        for (const [who, line] of helloOf(q)) expect(clipFor(who, line), line).toBeTruthy()
        familyLines(q, d.teams).forEach(l => check(...l))
        if (id === 'jar') for (const [w, guessed] of [[[a], true], [[b], true], [[a, b], true], [[], true], [[], false]]) check('jar', puffReveal(q, w, guessed))
      }
    }
    vi.unstubAllGlobals(); vi.doUnmock('./songPack.js'); vi.doUnmock('./studio.js')
    expect(missing.join("\n")).toBe("")
  })
  it('asks for Miss Puff’s answer once every team has locked in', () => {
    const teams = [{ id: 'a', name: 'Owls' }, { id: 'b', name: 'Yetis' }]
    const deck = [{ id: 'jar-0', stop: 'jar', kind: 'number', answer: 10, points: 2, seconds: 60 }]
    const at = answers => comingUp({ teams, players: [], deck, live: { step: 5, answers: { 'jar-0': answers }, endsAt: Date.now() + 60000 } }).filter(l => l[0] === 'jar')
    expect(at({ a: { value: 9, locked: true } })).toEqual([])
    expect(at({ a: { value: 9, locked: true }, b: { value: 20, locked: true } })).toEqual([['jar', "It's 10! Sweets for Owls!"]])
  })
  it('reads a letter as written, and a very long one in parts', () => {
    const letterParts = quote => readingOf({ stop: 'letters', quote }).parts
    expect(letterParts(' Pass the gravy\nplease. ')).toEqual(['Pass the gravy please.'])
    const long = 'I once drove two hours to the wrong airport. '.repeat(20).trim()
    const parts = letterParts(long)
    expect(parts.length).toBeGreaterThan(1)
    for (const p of [...parts, ...letterParts('word '.repeat(300))]) expect(p.length).toBeLessThanOrEqual(380)
    expect(parts.join(' ')).toBe(long)
    expect(letterParts('')).toEqual([])
  })
  it('says hello once per stop, and never over a letter from someone we’re remembering', () => {
    expect(helloOf({ stop: 'letters', first: true })).toHaveLength(1)
    expect(helloOf({ stop: 'letters' })).toEqual([])
    expect(helloOf({ stop: 'letters', first: true, remembering: ['Nan'] })).toEqual([])
    expect(helloOf({ stop: 'snowball', first: true }).map(l => l[0])).toEqual(['flip', 'flop', 'flip'])
  })
  it('lets Father Christmas read in a run-through, and only there', () => {
    expect(readerFor('letters', 'Pass the gravy and nobody gets hurt.')).toBe('father')
    expect(readerFor('letters', 'A letter nobody recorded')).toBe('letters')
    const said = []
    setLiveVoice(who => { said.push(who); return Promise.resolve(null) })
    globalThis.window = { speechSynthesis: { getVoices: () => MAC, speak: () => {}, cancel: () => {} } }
    globalThis.SpeechSynthesisUtterance = class {}
    hostSay('letters', 'Pass the gravy and nobody gets hurt.', 'now')
    expect(said).toEqual(['letters'])
    setLiveVoice(null); hushHost(); delete globalThis.window; delete globalThis.SpeechSynthesisUtterance
  })
  it('gets the roll call and the next stories ready ahead of time', () => {
    const players = [{ id: 'a', name: 'Ann' }, { id: 'b', name: 'Bo' }, { id: 'c', name: 'Cy' }]
    const teams = [{ id: 't', captain: 'a', members: ['a', 'b', 'c'] }]
    expect(rollLines({ teams, players })[0][1]).toBe('Captain Ann, with Bo and Cy!')
    const data = { teams, players, live: { step: 0 }, deck: [{ id: 'tales-0', stop: 'tales', options: [{ id: 'l0', label: 'X' }], answer: 'l0' }] }
    expect(comingUp(data)).toEqual([['express', 'Captain Ann, with Bo and Cy!'], ['tales', 'X']])
  })
})
