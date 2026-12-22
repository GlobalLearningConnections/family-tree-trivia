import { singScore } from './songs.js'
import { describe, it, expect } from 'vitest'
import { buildDeck, nameOptions } from './deck.js'
import { makeTeams } from './teams.js'
import { scoreQuestion, totals } from './score.js'
import { defaultStops } from './challenges.js'
import { makeSteps } from './steps.js'

const players = Array.from({ length: 16 }, (_, i) => ({ id: 'p' + i, name: 'P' + i, age: 8 + i * 4, profile: i % 2 ? { favMovie: 'Elf' + i, babyPhoto: 'x' } : {} }))
const links = [
  { a: 'p10', b: 'p11', type: 'married' },
  { a: 'p10', b: 'p0', type: 'parent' },
  { a: 'p12', b: 'p13', type: 'married' },
]
const subs = players.flatMap(p => [
  { id: 'l' + p.id, kind: 'letter', about: p.id, by: p.id, data: { text: 'story ' + p.id } },
  { id: 't' + p.id, kind: 'tale', about: p.id, by: p.id, data: { lines: ['a', 'b', 'c'], fib: 1 } },
  { id: 'n' + p.id, kind: 'number', about: p.id, by: p.id, data: { question: 'how many?', answer: '12' } },
  { id: 'r' + p.id, kind: 'recipe', about: p.id, by: p.id, data: { clues: ['1', '2', '3'] } },
])
const game = { family: 'Test', settings: { stops: defaultStops(), seconds: 30, numberSeconds: 60, bet: true } }

describe('teams', () => {
  it('makes even teams and splits couples', () => {
    const t = makeTeams(players, links, 4, 3)
    expect(t.map(x => x.members.length)).toEqual([4, 4, 4, 4])
    const teamOf = id => t.find(x => x.members.includes(id)).id
    expect(teamOf('p10')).not.toBe(teamOf('p11'))
    expect(teamOf('p12')).not.toBe(teamOf('p13'))
    const avg = x => x.members.reduce((s, m) => s + players.find(p => p.id === m).age, 0) / x.members.length
    const avgs = t.map(avg)
    expect(Math.max(...avgs) - Math.min(...avgs)).toBeLessThan(15)
  })
})

describe('deck', () => {
  it('builds questions for every chosen stop without reusing a fact', () => {
    const d = buildDeck({ game, players, subs })
    const stops = new Set(d.map(q => q.stop))
    for (const s of ['letters', 'lightup', 'trim', 'tales', 'jar', 'portraits', 'carols', 'snowball']) expect(stops.has(s)).toBe(true)
    const quotes = d.filter(q => q.quote).map(q => q.quote)
    expect(new Set(quotes).size).toBe(quotes.length)
    expect(d.filter(q => q.stop === 'letters')).toHaveLength(3)
    expect(new Set(d.map(q => q.id)).size).toBe(d.length)
  })
  it('leaves out stops taken out of the game, even when a saved village has them ticked', () => {
    const saved = { ...defaultStops(), likely: { on: true, count: 3 }, ice: { on: true, count: 4 } }
    const d = buildDeck({ game: { ...game, settings: { ...game.settings, stops: saved } }, players, subs })
    const steps = makeSteps([...d, { id: 'old', stop: 'ice', kind: 'choice' }]) // a night built before the change
    for (const id of ['likely', 'ice']) {
      expect(d.some(q => q.stop === id)).toBe(false)
      expect(steps.some(s => s.stop === id)).toBe(false)
    }
    const order = [...new Set(steps.map(s => s.stop).filter(Boolean))]
    expect(order.slice(-4)).toEqual(['carols', 'snowball', 'mailbox', 'northpole'])
    expect(d.at(-1)).toMatchObject({ stop: 'snowball', bet: true })
  })
  it('skips stops that are turned off', () => {
    const g = { ...game, settings: { ...game.settings, stops: { ...defaultStops(), tales: { on: false, count: 3 } } } }
    expect(buildDeck({ game: g, players, subs }).some(q => q.stop === 'tales')).toBe(false)
  })
  it('always includes the right person in name choices', () => {
    let s = 5; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280)
    const o = nameOptions('p3', players, r)
    expect(o).toHaveLength(4)
    expect(o.some(x => x.id === 'p3')).toBe(true)
  })
})

describe('scoring', () => {
  const teams = [{ id: 'a', members: ['p1', 'p2'] }, { id: 'b', members: ['p3'] }, { id: 'c', members: ['p4'] }]
  it('scores choice, number (closest and exact), order and clues', () => {
    expect(scoreQuestion({ kind: 'choice', answer: 'x', points: 2 }, { a: { value: 'x' }, b: { value: 'y' } }, teams)).toEqual({ a: 2, b: 0, c: 0 })
    expect(scoreQuestion({ kind: 'number', answer: 10, points: 2 }, { a: { value: '8' }, b: { value: '12' }, c: { value: '20' } }, teams)).toEqual({ a: 2, b: 2, c: 0 })
    expect(scoreQuestion({ kind: 'number', answer: 10, points: 2 }, { a: { value: '10' } }, teams)).toEqual({ a: 3, b: 0, c: 0 })
    expect(scoreQuestion({ kind: 'order', answer: ['1', '2', '3', '4'], points: 1 }, { a: { value: ['1', '2', '4', '3'] } }, teams).a).toBe(2)
    expect(scoreQuestion({ kind: 'clues', answer: 'x', points: 3 }, { a: { value: 'x', clue: 0 }, b: { value: 'x', clue: 2 } }, teams)).toEqual({ a: 3, b: 1, c: 0 })
  })
  it('adds or takes away the Snowball bet', () => {
    const q = { kind: 'number', answer: 10, points: 3, bet: true }
    expect(scoreQuestion(q, { a: { value: '10' }, b: { value: '50' } }, teams, {}, { a: 5, b: 2 })).toEqual({ a: 9, b: -2, c: 0 })
  })
  it('only counts revealed questions, plus fixes', () => {
    const deck = [{ id: 'q1', stop: 'letters', kind: 'choice', answer: 'x', points: 2 }, { id: 'q2', stop: 'letters', kind: 'choice', answer: 'x', points: 2 }]
    const live = { revealed: { q1: true }, answers: { q1: { a: { value: 'x' } }, q2: { b: { value: 'x' } } }, adjust: [{ team: 'c', points: 1 }] }
    expect(totals(deck, live, teams).sum).toEqual({ a: 2, b: 0, c: 1 })
  })
})

describe('Cardinal Carol-oke stars', () => {
  const team = { id: 't1', members: ['a', 'b'] }
  const other = { id: 't2', members: ['c', 'd', 'e'] }
  const q = { kind: 'sing', team: 't1', points: 5 }
  it('averages only the other teams’ stars', () => {
    const s = singScore(q, team, { a: '1', b: '1', c: '5', d: '4', e: '4' })
    expect(s.count).toBe(3)
    expect(s.points).toBe(4)
  })
  it('gives a friendly 3 with no votes, and nothing to other teams', () => {
    expect(scoreQuestion(q, {}, [team, other], {})).toEqual({ t1: 3, t2: 0 })
  })
  it('ignores anything that is not 1 to 5', () => {
    expect(singScore(q, team, { c: '9', d: 'x', e: '2' }).points).toBe(2)
  })
})

import { parseLrc, setLyricText, studioStatus } from './studio.js'
describe('Carol-oke studio', () => {
  it('reads timed lyrics from an .lrc file', () => {
    expect(parseLrc('[ar: x]\n[00:05.00] Second\n[00:01.50] First\n\nno time')).toEqual([{ text: 'First', t: 1.5 }, { text: 'Second', t: 5 }])
  })
  it('keeps timings for unchanged lines', () => {
    const rec = { lines: [{ text: 'a', t: 1 }, { text: 'b', t: 2 }] }
    expect(setLyricText(rec, 'a\nc')).toEqual([{ text: 'a', t: 1 }, { text: 'c', t: null }])
  })
  it('is ready only with both files, timed lines and a team line', () => {
    expect(studioStatus({ vocal: 1, inst: 1, lines: [{ text: 'a', t: 1 }, { text: 'b', t: 2 }] }).ready).toBe(false)
    expect(studioStatus({ vocal: 1, inst: 1, lines: [{ text: 'a', t: 1 }, { text: 'b', t: 2 }], sing: 1 }).ready).toBe(true)
  })
})

describe('pasting lyrics over found phrases', () => {
  it('keeps the times of auto lines by position', async () => {
    const { setLyricText } = await import('./studio.js')
    const rec = { lines: [{ text: '♪ Line 1', t: 21.4, auto: true }, { text: '♪ Line 2', t: 35.3, auto: true }] }
    expect(setLyricText(rec, 'First words\nSecond words\nThird')).toEqual([{ text: 'First words', t: 21.4 }, { text: 'Second words', t: 35.3 }, { text: 'Third', t: null }])
  })
})
