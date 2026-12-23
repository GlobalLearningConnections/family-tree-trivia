import { describe, it, expect } from 'vitest'
import { existsSync } from 'node:fs'
import { makeSteps } from './steps.js'
import { goTo, finishGame, backIndex, current } from './night.js'
import { putPreview, loadGame } from './store.js'
import { homeOrder, scrollOf, winnersTitle, questionsLeft, isSealed, isFinal } from './finale.js'
import { awards, totals, scoreQuestion } from './score.js'
import { lineFor } from './narrator.js'
import { sceneFor } from './soundtrack.js'
import { pretendCast, answerFor } from './preview.js'
import { buildDeck } from './deck.js'
import { defaultStops, STOPS } from './challenges.js'

const deck = ['letters', 'letters', 'snowball'].map((stop, i) => ({ id: 'q' + i, stop, kind: 'choice', answer: 'a', points: 2, seconds: 30, options: [{ id: 'a', label: 'A' }] }))
const CODE = 'PVFINL'
const start = (step, live = {}, settings = {}) => putPreview({ game: { code: CODE, settings }, players: [], subs: [], teams: [{ id: 't1', name: 'The Penguins', members: [] }, { id: 't2', name: 'The Yetis', members: [] }], deck, live: { step, answers: {}, votes: {}, revealed: {}, ...live } })
const load = () => loadGame(CODE)
const at = async () => current(await load()).step.type

describe('the grand finale', () => {
  it('only changes what comes after the last question', () => {
    const short = makeSteps(deck), grand = makeSteps(deck, true)
    const last = short.findLastIndex(s => s.type === 'reveal')
    expect(grand.slice(0, last + 1)).toEqual(short.slice(0, last + 1))
    expect(short.slice(last + 1).map(s => s.type)).toEqual(['mailbox', 'key', 'northpole', 'awards'])
    expect(grand.slice(last + 1).map(s => s.type)).toEqual(['rest', 'home', 'mailbox', 'key', 'gates', 'northpole', 'awards'])
  })
  it('waits after the last question however often Next is pressed', async () => {
    start(0)
    for (let n = 0; n < 40; n++) { const d = await load(); await goTo(d, d.live.step + 1) }
    expect(await at()).toBe('rest')
    await finishGame(await load())
    expect(await at()).toBe('home')
    for (let n = 0; n < 9; n++) { const d = await load(); await goTo(d, d.live.step + 1) }
    expect(await at()).toBe('awards')
  })
  it('can finish early, and Back carries on where they were', async () => {
    start(5)
    const before = await load(), was = current(before).step
    expect(questionsLeft(current(before).steps, before.live)).toBeGreaterThan(0)
    await finishGame(before)
    expect(await at()).toBe('home')
    const d = await load()
    await goTo(d, backIndex(d))
    expect(current(await load()).step).toEqual(was)
  })
  it('goes straight to the short ending when switched off', async () => {
    start(0, {}, { grandFinale: false })
    for (let n = 0; n < 40; n++) { const d = await load(); await goTo(d, d.live.step + 1) }
    expect(await at()).toBe('awards')
  })
  it('keeps the scores secret until the key, then keeps them still', () => {
    const steps = makeSteps(deck, true).filter(s => s.grand)
    expect(steps.filter(isSealed).map(s => s.type)).toEqual(['rest', 'home', 'mailbox'])
    expect(steps.filter(isFinal).map(s => s.type)).toEqual(['key', 'gates', 'northpole', 'awards'])
    const teams = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]
    expect(homeOrder({ history: [{ order: ['b', 'c'] }] }, teams).map(t => t.id)).toEqual(['b', 'c', 'a'])
    expect(homeOrder({}, teams)).toEqual(teams)
  })
  it('only uses recordings and paintings we have, and says the winners’ names', () => {
    const teams = [{ name: 'The Penguins' }, { name: 'The Yetis' }]
    for (const s of makeSteps(deck, true).filter(s => s.grand)) {
      for (const k of (lineFor(s, null, teams) ?? '').split('+').filter(Boolean)) expect(existsSync(`public/voice/narrator/${k}.mp3`), k).toBe(true)
      expect(sceneFor(s)).toBeTruthy()
    }
    const key = { type: 'key', grand: true }
    expect(lineFor(key, null, teams)).toBe('key+team-penguin+team-yeti')
    expect(lineFor(key, null, [{ name: 'Our Own Name' }])).toBe('key')
    for (const f of ['mailbox-1', 'northpole-1', 'northpole-2', 'lightup-3']) expect(existsSync(`public/art/stops/${f}.jpg`)).toBe(true)
  })
  it('shares the key when teams are level', () => {
    const teams = ['a', 'b', 'c', 'd'].map(id => ({ id, name: 'The ' + id }))
    expect(winnersTitle(teams.slice(0, 1), teams)).toBe('The a')
    expect(winnersTitle(teams.slice(0, 3), teams)).toBe('The a, The b and The c')
    expect(winnersTitle(teams, teams)).toBe('Every single team')
    const live = { revealed: {}, adjust: [{ team: 'a', points: 2 }, { team: 'c', points: 2 }] }
    expect(awards([], live, teams).at(-1).teams).toEqual(['a', 'c'])
  })
})

describe('Memory Scroll', () => {
  const game = { code: 'X', family: 'Holly', settings: { stops: defaultStops(), songs: [{ title: 'Jingle Bells' }, { title: 'Deck the Halls' }] } }
  const cast = pretendCast({ game })
  const full = buildDeck({ game, ...cast }, 7)
  const play = right => ({
    revealed: Object.fromEntries(full.map(q => [q.id, true])), bets: { t1: 3, t2: 2 }, votes: {},
    answers: Object.fromEntries(full.map((q, n) => [q.id, { t1: { value: answerFor(q, right(n)) }, t2: { value: answerFor(q, false) } }])),
  })
  it('has a line for every question that scored, and its points add up', () => {
    const live = play(n => n % 3 > 0), data = { deck: full, live, ...cast }
    for (const t of cast.teams) {
      const s = scrollOf(data, t)
      const scored = full.filter(q => scoreQuestion(q, live.answers[q.id], cast.teams, {}, live.bets)[t.id] > 0)
      expect(s.count).toBe(scored.length)
      const lost = full.reduce((n, q) => n + Math.min(0, scoreQuestion(q, live.answers[q.id], cast.teams, {}, live.bets)[t.id]), 0)
      expect(s.stops.flatMap(x => x.lines).reduce((n, l) => n + l.points, 0) + lost).toBe(totals(full, live, cast.teams).sum[t.id])
    }
  })
  it('reads well for every kind of question', () => {
    const s = scrollOf({ deck: full, live: play(() => true), ...cast }, cast.teams[0])
    expect(s.stops.map(x => x.stop)).toEqual(STOPS.filter(x => full.some(q => q.stop === x.id)).map(x => x.id))
    for (const l of s.stops.flatMap(x => x.lines)) {
      expect(l.text, JSON.stringify(l)).toBeTruthy()
      expect(JSON.stringify(l)).not.toMatch(/undefined|null|NaN|True or false/)
    }
  })
  it('leaves out questions that were never revealed', () => {
    expect(scrollOf({ deck: full, live: { ...play(() => true), revealed: {} }, ...cast }, cast.teams[0]).count).toBe(0)
  })
})
