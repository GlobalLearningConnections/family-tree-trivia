import { describe, it, expect } from 'vitest'
import { readdirSync } from 'node:fs'
import TIMES from './wordTimes.json'
import { RECORDED } from './castClips.js'
import { clipKey, wordsOf, guessTimes, pieces, litIn } from './captions.js'

describe('words for every recording', () => {
  // The story and the rules have their own words (lib/story.js, lib/grandRide.js).
  const files = ['cast', 'narrator', 'joe', 'ride'].flatMap(d => readdirSync(`public/voice/${d}`).map(f => `${d}/${f.replace('.mp3', '')}`)).filter(k => k !== 'ride/ride-rules')
  it('has them all (tools/captions makes them), and none left over', () => {
    expect(Object.keys(TIMES).sort()).toEqual(files.sort())
    for (const id of RECORDED) expect(TIMES[`cast/${id}`], id).toBeTruthy()
  })
  it('has one time for each word, in order', () => {
    for (const [k, [text, times]] of Object.entries(TIMES)) {
      expect(times.length, k).toBe(wordsOf(text).length)
      expect(times, k).toEqual([...times].sort((a, b) => a - b))
    }
  })
  it('knows a recording by its address', () => {
    expect(clipKey('/family-tree-trivia/voice/cast/jar-31.mp3?v=1')).toBe('cast/jar-31')
    expect(clipKey('blob:http://x/123')).toBeNull()
  })
})

describe('timing a family line from its sound', () => {
  const sound = s => [...s].map(c => (c === '#' ? 1 : 0))
  it('says nothing in the quiet, and starts a sentence after the pause', () => {
    const t = guessTimes(['Hello', 'there.', 'Merry', 'Christmas.'], sound('..#####......#####..'), 0.1)
    expect(t[0]).toBeCloseTo(0.2)
    expect(t[1]).toBeLessThan(0.7)
    expect(t[2]).toBeCloseTo(1.3)
    expect(t[3]).toBeGreaterThan(1.4)
  })
  it('always gives every word a time, in order', () => {
    const words = 'Whoever, finds. the pickle! gets, one, two, three.'.split(' ')
    for (const s of ['', '....', '#', '##########', '#.#.#.#..#..#...#']) {
      const t = guessTimes(words, sound(s))
      expect(t.length).toBe(words.length)
      expect(t).toEqual([...t].sort((a, b) => a - b))
    }
  })
})

describe('cutting a line into pieces', () => {
  const cut = (text, most) => pieces(text.split(' '), most).map(p => p.words.join(' '))
  it('stops at the ends of sentences', () => {
    expect(cut('Flop. Snowball report.', 34)).toEqual(['Flop. Snowball report.'])
    expect(cut('Outstanding. Nobody panic. One last question.', 30)).toEqual(['Outstanding. Nobody panic.', 'One last question.'])
  })
  it('keeps every word, none too long', () => {
    for (const [text] of Object.values(TIMES)) for (const most of [40, 46]) {
      const words = wordsOf(text), list = pieces(words, most)
      expect(list.flatMap(p => p.words)).toEqual(words)
      for (const p of list) { expect(p.words.join(' ').length).toBeLessThanOrEqual(most); expect(words[p.from]).toBe(p.words[0]) }
    }
  })
})

describe('words already on the set', () => {
  const w = t => t.split(' ')
  it('finds the line inside the sign', () => {
    expect(litIn(w('True or false: Mom is tall'), w('Mom is tall'), 2)).toEqual({ from: 3, to: 5, covers: [0, 3] })
    expect(litIn(w('True or false: Mom is tall'), w('True, or false?'), 3)).toMatchObject({ from: 0, to: 3 })
  })
  it('finds a name inside the line', () => {
    expect(litIn(w('Aunt Lily'), w('Mom. Aunt Lily. Dad.'), 2)).toMatchObject({ from: 0, to: 1, covers: [1, 3] })
    expect(litIn(w('Aunt Lily'), w('Mom. Aunt Lily. Dad.'), 4)).toMatchObject({ to: 2 })
  })
  it('leaves other lines alone', () => expect(litIn(w('Who wrote this letter?'), w('And the answer is...'), 2)).toBeNull())
})
