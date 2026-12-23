import { describe, it, expect } from 'vitest'
import { lineUps, treeGenerations, ageGroups } from './treeOrder.js'
import { fromFeet, fromCm, heightParts, showHeight, heightCm } from './height.js'
import { buildDeck } from './deck.js'
import { ageOf } from './family.js'

const mixer = seed => a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { seed = (seed * 48271) % 2147483647; const j = seed % (i + 1); [b[i], b[j]] = [b[j], b[i]] } return b }
const P = (id, age, height, more) => ({ id, name: id, age: String(age ?? ''), profile: height ? { height } : {}, ...more })
const parent = (a, ...kids) => kids.map(b => ({ type: 'parent', a, b }))
const wed = (a, b) => ({ type: 'married', a, b })
// Four generations. Ivy married in, and brings a grandmother of her own.
const people = [P('gran', 87, '61 in'), P('al', 63, '70 in'), P('bea', 61, '64 in'), P('cy', 58, '72 in'), P('di', 55, '66 in'),
  P('ed', 35, '71 in'), P('flo', 32, '65 in'), P('gus', 28, '69 in'), P('hal', 25, '74 in'), P('ivy', 31, '63 in'), P('ivymum', 60), P('ivygran', 84),
  P('kit', 6, '45 in'), P('lou', 4, '40 in'), P('meg', 3, '37 in'), P('ned', 1, '30 in'), P('friend', 30, '68 in'), P('nobody', '')]
const links = [...parent('gran', 'al', 'cy'), wed('al', 'bea'), wed('cy', 'di'), ...parent('al', 'ed', 'flo'), ...parent('cy', 'gus', 'hal'),
  wed('ed', 'ivy'), ...parent('ivymum', 'ivy'), ...parent('ivygran', 'ivymum'), ...parent('ed', 'kit', 'lou'), ...parent('gus', 'meg', 'ned')]
const of = id => people.find(p => p.id === id)

describe('the Perfect Tree', () => {
  it('puts married-in families on the right level', () => {
    const g = treeGenerations(people, links), level = id => g.get(id) - g.get('gran')
    expect(['al', 'di', 'ivymum'].map(level)).toEqual([1, 1, 1])
    expect(['ed', 'ivy', 'hal'].map(level)).toEqual([2, 2, 2])
    expect(level('ivygran')).toBe(0)
    expect(g.has('friend')).toBe(false)
    expect(ageGroups(people, links).find(x => x.people.some(p => p.id === 'friend')).people.map(p => p.id)).toContain('ed')
  })
  it('never mixes generations in an age question, or children with grown-ups in a height one', () => {
    const g = treeGenerations(people, links)
    for (let seed = 1; seed < 80; seed++) {
      const got = lineUps({ players: people, links }, 6, mixer(seed))
      expect(got.map(x => x.by)).toEqual(['age', 'height', 'age', 'height', 'age', 'height'])
      expect(new Set(got.map(x => x.by + [...x.ids].sort())).size).toBe(6)
      for (const { by, ids } of got) {
        expect(ids).toHaveLength(4)
        const who = ids.map(of)
        if (by === 'age') {
          expect(new Set(ids.filter(id => g.has(id)).map(id => g.get(id))).size).toBe(1)
          who.slice(1).forEach((p, i) => expect(ageOf(p)).toBeLessThan(ageOf(who[i])))
        } else {
          expect(new Set(who.map(p => ageOf(p) < 13)).size).toBe(1)
          who.slice(1).forEach((p, i) => expect(heightCm(p)).toBeLessThan(heightCm(who[i])))
        }
      }
    }
  })
  it('goes by birthday between people of the same age, and never asks about a tie', () => {
    const same = ['1994-05-20', '1994-05-02', '1994-04-11', '1994-05-02', '1993-12-30'].map((birthday, i) => P('t' + i, '', '', { birthday }))
    for (let seed = 1; seed < 20; seed++) {
      const [{ ids }] = lineUps({ players: same }, 1, mixer(seed))
      expect(ids.filter(x => x === 't1' || x === 't3')).toHaveLength(1)
      expect(ids.map(x => (x === 't3' ? 't1' : x))).toEqual(['t4', 't2', 't1', 't0'])
    }
    const level = [P('a', 40, '170 cm'), P('b', 41, '67 in'), P('c', 42, '180 cm'), P('d', 43, '175 cm')]
    for (const { ids } of lineUps({ players: level }, 5, mixer(3)).filter(x => x.by === 'height')) expect(ids.includes('a') && ids.includes('b')).toBe(false)
  })
  it('asks only about age until heights come in, and about three people when there are only three', () => {
    expect(lineUps({ players: people.map(p => ({ ...p, profile: {} })), links }, 3, mixer(5)).map(x => x.by)).toEqual(['age', 'age', 'age'])
    const [only] = lineUps({ players: [P('a', 40), P('b', 44), P('c', 47), P('d', 9)] }, 3, mixer(5))
    expect(only.ids).toEqual(['c', 'b', 'a'])
  })
  it('still has a round for a small family with no generation of three', () => {
    const got = lineUps({ players: [80, 60, 45, 30, 15, 2].map(a => P('x' + a, a)) }, 3, mixer(5))
    expect(got[0].ids).toHaveLength(4)
  })
  it('leaves out anyone we are remembering, and does not show the order in the question', () => {
    const lost = people.map(p => (p.id === 'al' ? { ...p, memorial: true } : p))
    const game = { family: 'X', settings: { stops: { trim: { on: true, count: 20 } } } }
    const qs = buildDeck({ game, players: lost, links, subs: [] }, 4).filter(q => q.stop === 'trim')
    for (const q of qs) {
      expect(q.answer).not.toContain('al')
      expect(q.prompt).toContain(q.by === 'height' ? 'tallest' : 'oldest')
      expect(q.options.map(o => o.id).sort()).toEqual([...q.answer].sort())
      expect(q.options.map(o => o.id)).not.toEqual(q.answer)
    }
    expect(qs.length).toBeGreaterThan(5)
  })
})

describe('the Town Tree', () => {
  it('compares ages only within a generation, and never asks the same pair twice', () => {
    const g = treeGenerations(people, links)
    for (let seed = 1; seed < 60; seed++) {
      const qs = buildDeck({ game: { family: 'X', settings: { stops: { lightup: { on: true, count: 8 } } } }, players: people.map(p => ({ ...p, profile: { favMovie: 'Elf ' + p.id } })), links, subs: [] }, seed).filter(q => q.stop === 'lightup')
      expect(qs).toHaveLength(8)
      const ages = qs.filter(q => q.prompt.includes('older'))
      for (const { about: [a, b], answer } of ages) {
        if (g.has(a) && g.has(b)) expect(g.get(a)).toBe(g.get(b))
        expect(answer).toBe(ageOf(of(a)) > ageOf(of(b)) ? 'T' : 'F')
      }
      expect(new Set(ages.map(q => [...q.about].sort().join())).size).toBe(ages.length)
    }
  })
})

describe('heights', () => {
  it('are kept as they were given', () => {
    expect(fromFeet('5', '7')).toBe('67 in')
    expect(fromFeet('5', '')).toBe('')
    expect(fromCm('17')).toBe('')
    expect(fromCm('170')).toBe('170 cm')
    expect(heightParts('67 in')).toMatchObject({ unit: 'ft', feet: '5', inches: '7' })
    expect(heightParts('170 cm')).toMatchObject({ unit: 'cm', cm: '170' })
    expect(heightParts(undefined)).toMatchObject({ unit: 'ft', feet: '', inches: '' })
    expect([showHeight('60 in'), showHeight('170 cm'), showHeight('')]).toEqual(['5′0″', '170 cm', ''])
    expect(heightCm({ profile: { height: 'nonsense' } })).toBeNull()
  })
})
