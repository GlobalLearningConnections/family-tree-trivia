import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { hostSay, hushHost, setLiveVoice } from './hostVoice.js'
import { readdirSync } from 'node:fs'
import { sayable, clipId, clipFor, clipParts, assembled, LINES, PRETEND, RECORDED } from './castClips.js'
import { makeAsker, comingUp, rollLines, familyLines } from './castLive.js'
import { readingOf, answerOf } from './reading.js'
import { puffReveal, helloOf, tillyReveal, flashReveal, figgyOpen, figgyYourTurn, PUFF_ASK, LETTER_ASK } from './hosts.js'
import { sayJoe, stopJoe, lineFor } from './narrator.js'
import { MASCOTS } from './mascots.js'

describe('taking turns', () => {
  const [ONE, TWO, THREE] = LINES.tales, FAMILY = 'The dog ate it'
  let played, robot
  const heard = () => played.map(a => a.src)
  const clips = (...lines) => lines.map(l => clipFor('tales', l))
  beforeEach(() => {
    vi.useFakeTimers()
    played = []; robot = []
    globalThis.Audio = class extends EventTarget { constructor(src) { super(); this.src = src } play() { played.push(this); return Promise.resolve() } pause() {} }
    globalThis.SpeechSynthesisUtterance = class { constructor(t) { this.text = t } }
    globalThis.window = { speechSynthesis: { getVoices: () => [], speak: u => robot.push(u), cancel: vi.fn() } }
    hushHost()
  })
  afterEach(() => { setLiveVoice(null); hushHost(); stopJoe(); vi.useRealTimers(); delete globalThis.window; delete globalThis.SpeechSynthesisUtterance; delete globalThis.Audio })

  it('finishes a story before starting the next', () => {
    hostSay('tales', ONE, 'queue'); hostSay('tales', TWO, 'queue')
    expect(heard()).toEqual(clips(ONE))
    played[0].onended()
    expect(heard()).toEqual(clips(ONE, TWO))
  })
  it('skips small talk while somebody is mid-sentence', () => {
    hostSay('tales', ONE); hostSay('tales', TWO)
    played[0].onended()
    expect(heard()).toEqual(clips(ONE))
  })
  it('lets the answer interrupt, and ignores the old line ending', () => {
    hostSay('tales', ONE, 'queue'); hostSay('tales', TWO, 'queue'); hostSay('tales', THREE, 'now')
    played[0].onended()
    expect(heard()).toEqual(clips(ONE, THREE))
  })
  it('carries on if a recording never starts', () => {
    hostSay('tales', ONE, 'queue'); hostSay('tales', TWO, 'queue')
    vi.advanceTimersByTime(7000)
    expect(heard()).toEqual(clips(ONE, TWO))
  })
  it('says nothing more once the screen has gone', () => {
    hostSay('tales', ONE, 'queue'); hostSay('tales', TWO, 'queue'); hushHost()
    played[0].onended()
    vi.advanceTimersByTime(10000)
    expect(heard()).toEqual(clips(ONE))
  })
  it('stays quiet for a line with no recording, never the browser’s voice', () => {
    hostSay('tales', ['Tale number 1!', FAMILY], 'queue'); hostSay('tales', TWO, 'queue')
    played[0].onended()
    expect(heard()).toEqual(clips('Tale number 1!', TWO))
    expect(robot).toEqual([])
  })
  it('asks the plain question when the one with the name isn’t recorded', () => {
    hostSay('tales', 'Which one about Zed is the fib?')
    expect(heard()).toEqual(clips('Which one is the fib?'))
  })
  it('has the character ask a plain question, once, when a family line isn’t recorded', () => {
    hostSay('jar', [FAMILY, FAMILY], 'queue', PUFF_ASK)
    played[0].onended()
    expect(heard()).toEqual([clipFor('jar', PUFF_ASK)])
  })
  it('has something to say at the answer, name or no name', () => {
    const say = (who, line, words) => { hostSay(who, line, 'now'); expect(played.at(-1).src).toBe(clipFor(who, words)) }
    say('globe', tillyReveal({}, 'Zed'), 'Look!')
    say('portraits', flashReveal({}, 'Zed'), 'Magnificent!')
    say('jar', puffReveal({ answer: 12 }, []), 'Oh my stars, what wild guesses!')
    say('jar', puffReveal({ answer: 12 }, ['The Yetis']), 'Every last sweet counted!')
    played.at(-1).onended()
    expect(played.at(-1).src).toBe(clipFor('jar', 'The Yetis.'))
    const n = played.length
    hostSay('portraits', flashReveal({ remembering: ['Zed'] }, 'Zed'), 'now')
    expect(played.length).toBe(n) // never a joke about someone we're remembering
  })
  it('has Figgy call up any mascot team without a new recording, whatever the song', () => {
    setLiveVoice(() => { throw new Error('asked for a recording') })
    hostSay('carols', figgyOpen({ song: { title: 'Joy' } }, 'The Yetis'), 'queue')
    played[0].onended(); played[1].onended(); played[2].onended()
    expect(heard()).toEqual([clipFor('carols', 'Ahem!'), clipFor('carols', 'The Yetis.'), clipFor('carols', 'Music, please…')])
    hostSay('carols', figgyYourTurn('The Yetis'), 'now')
    expect(played.at(-1).src).toBe(clipFor('carols', 'The Yetis.'))
  })
  it('plays the character’s own recording when it arrives in time', async () => {
    setLiveVoice(() => Promise.resolve('blob:me'))
    hostSay('globe', 'It’s Zed!', 'now')
    await vi.advanceTimersByTimeAsync(10)
    expect(heard()).toEqual(['blob:me'])
  })
  it('moves on quietly if the recording takes too long or fails', async () => {
    setLiveVoice(() => new Promise(() => {}))
    hostSay('tales', FAMILY, 'queue'); hostSay('tales', ONE, 'queue')
    await vi.advanceTimersByTimeAsync(8000)
    expect(heard()).toEqual([])
    await vi.advanceTimersByTimeAsync(1500)
    expect(heard()).toEqual(clips(ONE))
    setLiveVoice(() => null)
    hostSay('tales', FAMILY, 'now')
    expect(robot).toEqual([])
  })
  it('stops for Father Christmas, then carries on with what was waiting', () => {
    hostSay('tales', ONE, 'queue'); hostSay('tales', TWO, 'queue')
    sayJoe({ text: 'Quiet down' })
    vi.advanceTimersByTime(1000)
    expect(heard()).toEqual(clips(ONE))
    robot[0].onend()
    vi.advanceTimersByTime(300)
    expect(heard()).toEqual(clips(ONE, TWO))
  })
})

describe('recordings', () => {
  it('says plain words where the bubble shows an accent', () => {
    expect(sayable('♪ Zis little face! Under ze cloth I go… ♪')).toBe('This little face! Under the cloth I go…')
  })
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
  it('looks once for a saved line in a demo, and keeps looking for the others', async () => {
    const calls = []
    const ask = makeAsker(async (who, t) => { calls.push(t); return t === 'B' ? { url: 'u:B' } : { error: 'not_saved' } }, async u => u, 1)
    expect(await ask('jar', 'A')).toBe(null)
    expect(await ask('jar', 'A')).toBe(null)
    expect(await ask('jar', 'B')).toBe('u:B')
    expect(calls).toEqual(['A', 'B'])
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
    const check = (who, text) => { if (!clipParts(who, text).every(p => clipFor(who, p))) missing.push(`${who}: ${text}`) }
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
        if (q.kind !== 'sing') expect(readingOf(q)?.parts.length, `${stop} reads its question`).toBeGreaterThan(0)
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
    expect(at({ a: { value: 9, locked: true }, b: { value: 20, locked: true } })).toEqual([['jar', '10! Sweets for Owls!']])
  })
  it('reads a letter as written, and a very long one in parts', () => {
    const letterParts = quote => readingOf({ stop: 'letters', quote }).parts.slice(0, -1)
    expect(readingOf({ stop: 'letters', quote: ' Pass the gravy\nplease. ' }).parts).toEqual(['Pass the gravy please.', LETTER_ASK])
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
  it('has each stop’s own character ask, and never Father Christmas', () => {
    const q = (stop, more) => ({ id: 'q', stop, prompt: 'True or false: Bo is older than Cy.', quote: 'Pass the gravy.', options: [{ id: 'a', label: 'Bo' }, { id: 'b', label: 'Cy' }], ...more })
    const who = { letters: 'letters', lightup: 'lightup', trim: 'trim', tales: 'tales', jar: 'jar', portraits: 'portraits', globe: 'globe', snowball: 'flip' }
    for (const [stop, by] of Object.entries(who)) for (const more of [{}, { first: true }, { remembering: ['Nan'] }]) {
      const r = readingOf(q(stop, more))
      expect(r.who).toBe(by)
      if (r.plain) expect(clipFor(by, r.plain), stop).toBeTruthy()
      expect(lineFor({ type: 'stop', stop }, null), stop).toBe(null)
      expect(lineFor({ type: 'reveal', stop }, q(stop, more)), stop).toBe(null)
      if (stop === 'jar') continue // Miss Puff's names the winners
      const said = answerOf(q(stop, { answer: { lightup: 'T', trim: ['b', 'a'], snowball: 12 }[stop] ?? 'a', ...more }))
      expect(said.who).toBe(by)
      expect(said.parts[0]).toBe('And the answer is...')
      expect(said.parts.length).toBeGreaterThan(1)
      expect(clipFor(by, said.parts[0]), stop).toBeTruthy()
      expect(lineFor({ type: 'q', stop }, q(stop, more)), stop).toBe(null)
    }
    expect(lineFor({ type: 'q', stop: 'carols' }, q('carols', { kind: 'sing' }))).toBe(null)
    expect(answerOf(q('trim', { answer: ['b', 'a'] })).parts).toEqual(['And the answer is...', 'From the top.', 'Cy. Bo.'])
    expect(readingOf(q('lightup')).parts).toEqual(['True, or false?', 'Bo is older than Cy.'])
    expect(readingOf(q('letters', { remembering: ['Nan'] })).parts).toEqual(['Who always used to say this?', 'Pass the gravy.'])
    for (const m of MASCOTS) for (const [, src] of assembled('carols', figgyOpen({ song: { title: 'Joy' } }, m.name).replaceAll('♪', '').trim())) expect(src).toContain('voice/cast/carols-')
  })
  it('gets the roll call and the next stories ready ahead of time', () => {
    const players = [{ id: 'a', name: 'Ann' }, { id: 'b', name: 'Bo' }, { id: 'c', name: 'Cy' }]
    const teams = [{ id: 't', captain: 'a', members: ['a', 'b', 'c'] }]
    expect(rollLines({ teams, players })[0][1]).toBe('Captain Ann, with Bo and Cy!')
    const data = { teams, players, live: { step: 0 }, deck: [{ id: 'tales-0', stop: 'tales', options: [{ id: 'l0', label: 'X' }], answer: 'l0' }] }
    expect(comingUp(data)).toEqual([['express', 'Captain Ann, with Bo and Cy!'], ['tales', 'X']])
  })
})
