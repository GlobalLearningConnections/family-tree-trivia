import { describe, it, expect } from 'vitest'
import { existsSync } from 'node:fs'
import { makeSteps, stopOrder } from './steps.js'
import { current, goTo, finishGame, backIndex } from './night.js'
import { choiceAt, chooserAt, chooseStop, pickStop, switchChoosing, knownAhead, planOf } from './chooseStop.js'
import { comingUp } from './castLive.js'
import { putPreview, loadGame } from './store.js'
import { STOPS } from './challenges.js'

const ROUNDS = STOPS.filter(s => s.defaultCount).map(s => s.id)
const CODE = 'PVCHSE'
const deckOf = ids => ids.flatMap(stop => [1, 2].map(n => ({ id: stop + n, stop, kind: 'choice', answer: 'a', points: 2, seconds: 30, prompt: '?', quote: 'Hi', options: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }] })))
const teams = [['t1', 'The Penguins', 3], ['t2', 'The Yetis', 1], ['t3', 'The Narwhals', 2]].map(([id, name, boardedAt]) => ({ id, name, boardedAt, members: [] }))
const begin = (step = 0, live = {}, settings = {}, ids = ROUNDS) => putPreview({ game: { code: CODE, settings }, players: [], subs: [], teams, deck: deckOf(ids), live: { step, answers: {}, votes: {}, revealed: {}, ...live } })
const load = () => loadGame(CODE)
const here = async () => current(await load()).step
const next = async () => { const d = await load(); await goTo(d, d.live.step + 1) }
const back = async () => { const d = await load(); await goTo(d, backIndex(d)) }
const choose = async id => { await pickStop(CODE && await load(), id); await chooseStop(await load(), id) }
const until = async type => { for (let n = 0; n < 80 && (await here()).type !== type; n++) await next() }

describe('winners choose the next stop', () => {
  it('plays every stop once in an unusual order, the snowball last', async () => {
    begin()
    const want = ['carols', 'letters', 'globe', 'jar', 'trim', 'tales', 'portraits', 'lightup']
    const seen = []
    for (const id of want) {
      await until('map')
      const c = choiceAt(await load())
      expect(c.done).toEqual(seen)
      expect(c.choices).not.toContain('snowball')
      await choose(id)
      if ((await here()).type === 'train') { expect((await here()).stop).toBe(seen.at(-1)); await next() }
      expect(await here()).toEqual({ type: 'stop', stop: id })
      seen.push(id)
    }
    await until('map')
    expect(choiceAt(await load())).toMatchObject({ final: true, choices: ['snowball'], picked: 'snowball', done: want })
    await choose('snowball')
    await until('rest')
    const d = await load()
    expect(Object.keys(d.live.revealed)).toHaveLength(d.deck.length)
    expect(d.live.history.map(h => h.stop)).toEqual(want)
  })
  it('keeps the night the same length and in place whatever is chosen', () => {
    const deck = deckOf(ROUNDS), a = makeSteps(deck, true, { maps: true }), b = makeSteps(deck, true, { maps: true, route: ['carols', 'jar'] })
    expect(b).toHaveLength(a.length)
    expect(stopOrder(deck, ['snowball', 'jar', 'jar', 'gone'])).toEqual(['jar', ...ROUNDS.filter(s => s !== 'jar')])
  })
  it('lets a different choice be made after going Back, and never replays a stop', async () => {
    begin()
    await until('map'); await choose('jar')
    await back()
    expect(choiceAt(await load())).toMatchObject({ picked: 'jar', done: [] })
    await choose('tales'); expect(await here()).toEqual({ type: 'stop', stop: 'tales' })
    await until('map'); await choose('globe'); await until('map')
    // All the way Back to the map before Tales, and on again.
    for (let n = 0; n < 13; n++) await back()
    const c = choiceAt(await load())
    expect(c.next).toBe('tales'); expect(c.done).toEqual(['globe'])
    await choose('jar')
    const d = await load()
    expect(d.live.route).toEqual(['tales', 'globe', 'jar'])
    expect(current(d).step).toEqual({ type: 'train', stop: 'globe' })
  })
  it('goes back to the usual order when switched off, before or during a game', async () => {
    begin(0, {}, { winnersChoose: false })
    await until('stop'); expect(await here()).toEqual({ type: 'stop', stop: 'letters' })
    expect(current(await load()).steps.some(s => s.type === 'map')).toBe(false)
    begin()
    await until('map'); await choose('jar'); await next(); await next()
    const was = await here()
    await switchChoosing(await load(), false)
    expect(await here()).toEqual(was)
    await until('train'); await next(); expect((await here()).stop).toBe('letters')
    await switchChoosing(await load(), true)
    expect(await here()).toEqual({ type: 'stop', stop: 'letters' })
    await until('map'); expect(choiceAt(await load()).done).toEqual(['jar', 'letters'])
    await switchChoosing(await load(), false)
    expect(await here()).toEqual({ type: 'train', stop: 'letters' })
  })
  it('leaves a game that was already under way without maps alone', () => {
    expect(planOf({ game: { settings: {} }, live: { step: 9 } }).maps).toBe(false)
    expect(planOf({ game: { settings: {} }, live: { step: 0 } }).maps).toBe(true)
  })
  it('can finish early from a map and come back', async () => {
    begin(); await until('map'); await choose('jar'); await until('map')
    const was = await load()
    await finishGame(was); expect((await here()).type).toBe('home')
    await back(); expect(current(await load()).step).toEqual(current(was).step)
  })
  it('gives the choice to the winner, or the team furthest back', () => {
    const deck = deckOf(['letters', 'jar'])
    const say = (...ids) => Object.fromEntries(ids.map(id => [id, { value: 'a' }]))
    const at = (answers, revealed, stop) => { const c = chooserAt({ deck, live: { answers, revealed }, teams }, stop); return [c.team.id, c.why] }
    const both = { letters1: true, jar1: true }
    expect(at({}, {}, 'express')).toEqual(['t2', 'boarded'])
    expect(at({ letters1: say('t1') }, both, 'letters')).toEqual(['t1', 'won'])
    // Most points in that round, not overall.
    expect(at({ letters1: say('t1'), letters2: say('t1'), jar1: say('t3') }, { ...both, letters2: true }, 'jar')).toEqual(['t3', 'won'])
    expect(at({ letters1: say('t1'), jar1: say('t1', 't3') }, both, 'jar')).toEqual(['t3', 'tie'])
    expect(at({ letters1: say('t1', 't3') }, both, 'jar')).toEqual(['t2', 'nobody'])
  })
  it('records nothing for a stop until it’s chosen, then everything for that one', async () => {
    begin(); await until('map')
    expect(comingUp(await load())).toEqual([])
    await pickStop(await load(), 'tales')
    const stops = knownAhead(await load()).filter(s => s.type === 'q').map(s => s.stop)
    expect(stops).toEqual(['tales', 'tales'])
    expect(comingUp(await load()).length).toBeGreaterThan(0)
  })
  it('has every stop’s picture with the lights out', () => {
    for (const id of ROUNDS) expect(existsSync(`public/art/map/dark/${id}.webp`), id).toBe(true)
  })
})
