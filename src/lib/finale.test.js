import { describe, it, expect } from 'vitest'
import { existsSync } from 'node:fs'
import { makeSteps } from './steps.js'
import { goTo, finishGame, backIndex, current } from './night.js'
import { putPreview, loadGame } from './store.js'
import { homeOrder, scrollOf, winnersTitle, questionsLeft, isSealed, isFinal, isIn, waitingFor, linesOf, stillToAdd, addedUp, reminder, SCROLLS, THINK_AT, GATHER_MS, VERDICT_MS } from './finale.js'
import { totals } from './score.js'
import { awardsOf, awardsAt, awardsMs, awardNames } from './awards.js'
import { comingUp } from './castLive.js'
import { clipFor } from './castClips.js'
import { PIP_THINK, AWARDS } from './hosts.js'
import { vote } from './store.js'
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
    expect(grand.slice(last + 1).map(s => s.type)).toEqual(['rest', 'home', 'mailbox', 'verdict', 'key', 'gates', 'northpole', 'awards'])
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
    expect(steps.filter(isSealed).map(s => s.type)).toEqual(['rest', 'home', 'mailbox', 'verdict'])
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
    for (const who of ['wizard', 'santa']) for (const f of ['closed', 'half', 'open']) expect(existsSync(`public/art/father/${who}-${f}.png`)).toBe(true)
    for (const f of ['mailbox-1', 'northpole-1', 'northpole-2', 'lightup-3']) expect(existsSync(`public/art/stops/${f}.jpg`)).toBe(true)
  })
  it('shares the key when teams are level', () => {
    const teams = ['a', 'b', 'c', 'd'].map(id => ({ id, name: 'The ' + id }))
    expect(winnersTitle(teams.slice(0, 1), teams)).toBe('The a')
    expect(winnersTitle(teams.slice(0, 3), teams)).toBe('The a, The b and The c')
    expect(winnersTitle(teams, teams)).toBe('Every single team')
  })
})

describe('dropping the scrolls in the mailbox', () => {
  const teams = [{ id: 't1', name: 'The Penguins', members: ['p1', 'p2'] }, { id: 't2', name: 'The Yetis', members: ['p3'] }]
  const mailbox = makeSteps(deck, true).findIndex(s => s.type === 'mailbox')
  const open = async () => {
    putPreview({ game: { code: CODE, settings: {} }, players: [], subs: [], teams, deck, live: { step: mailbox - 1, answers: {}, votes: { [SCROLLS]: { p1: 'in' } }, dropped: { t2: true }, revealed: {} } })
    await goTo(await load(), mailbox)
  }
  const waiting = async () => waitingFor(await load()).map(t => t.id)
  it('starts empty, and one person drops it for the whole team', async () => {
    await open()
    expect((await load()).live.q).toBe(SCROLLS) // or the database turns the phones away
    expect(await waiting()).toEqual(['t1', 't2'])
    await vote(CODE, SCROLLS, 'p2', 'in')
    expect(await waiting()).toEqual(['t2'])
    expect(isIn({ dropped: { t2: true } }, teams[1])).toBe(true)
  })
  it('never holds up the night, and Back from the key keeps the scrolls', async () => {
    await open()
    await vote(CODE, SCROLLS, 'p2', 'in')
    for (const type of ['verdict', 'key']) { const d = await load(); await goTo(d, d.live.step + 1); expect(await at()).toBe(type) }
    const d = await load()
    await goTo(d, backIndex(d))
    expect(await at()).toBe('mailbox')
    expect(await waiting()).toEqual(['t2'])
  })
  it('gives Pip time to finish every line', () => {
    expect(THINK_AT).toHaveLength(PIP_THINK.length)
    const secs = [5.4, 6.2, 5.8, 5.5], ends = [...THINK_AT.slice(1), GATHER_MS]
    THINK_AT.forEach((from, i) => expect(from + secs[i] * 1000).toBeLessThan(ends[i]))
    expect(VERDICT_MS).toBeGreaterThan(GATHER_MS)
  })
})

describe('Santa’s Awards', () => {
  const teams = ['The Penguins', 'The Yetis', 'Grandma’s Gang', 'The Snow Owls'].map((name, i) => ({ id: 't' + i, name, members: [] }))
  const qs = ['letters', 'lightup', 'jar', 'snowball'].map(stop => ({ id: stop, stop, kind: 'choice', answer: 'a', points: 2, seconds: 30, options: [{ id: 'a', label: 'A' }] }))
  // Which teams got each stop right. A stop that isn't named wasn't played.
  const night = right => ({ game: { code: CODE, settings: {} }, players: [], teams, deck: qs, live: { step: 0, votes: {}, revealed: Object.fromEntries(Object.keys(right).map(id => [id, true])), answers: Object.fromEntries(Object.entries(right).map(([id, who]) => [id, Object.fromEntries(who.map(i => ['t' + i, { value: 'a' }]))])) } })
  const words = a => a.lines.map(l => l[1])
  it('has each character name the winners of their own round', () => {
    const [letters, jar] = awardsOf(night({ letters: [1], jar: [0, 1] }))
    expect(letters.lines.map(l => l[0])).toEqual(['letters', 'letters'])
    expect(words(letters)).toEqual([AWARDS.letters.lead, 'The Yetis.'])
    expect(letters.opens).toBe(letters.lines[1][2])
    expect(words(jar)).toEqual([AWARDS.jar.lead, 'It is a tie.', 'The Penguins.', 'The Yetis.'])
    expect(jar.opens).toBe(jar.lines[2][2])
  })
  it('has something to say when nobody scored, when everyone tied, and about nothing that wasn’t played', () => {
    const list = awardsOf(night({ letters: [], snowball: [0, 1, 2, 3] }))
    expect(list.map(a => a.stop)).toEqual(['letters', 'snowball'])
    expect(words(list[0])).toEqual([AWARDS.letters.none])
    expect(words(list[1])).toEqual([AWARDS.snowball.lead, 'It is a tie, and a big one.'])
    const thrown = night({ letters: [0] })
    thrown.deck = thrown.deck.map(q => ({ ...q, spoiled: true }))
    expect(awardsOf(thrown)).toEqual([])
  })
  it('records typed team names ahead of time, in each character’s own voice', () => {
    const data = night({ letters: [2], lightup: [2], jar: [0] })
    expect(awardNames(data)).toEqual([['letters', 'Grandma’s Gang.'], ['lightup', 'Grandma’s Gang.']])
    data.live.step = makeSteps(qs, true).findIndex(s => s.type === 'gates')
    expect(comingUp(data)).toEqual(awardNames(data))
    for (const a of awardsOf(night({ letters: [0], lightup: [0, 1, 3], jar: [3], snowball: [] }))) for (const [who, line] of a.lines) expect(clipFor(who, line), line).toBeTruthy()
  })
  it('opens them one at a time, and then they’re all open', () => {
    const list = awardsOf(night({ letters: [1], jar: [0] }))
    expect(awardsAt(list, 0).at).toBe(-1)
    expect(awardsAt(list, 8000).at).toBe(0)
    expect(awardsAt(list, awardsMs(list) - 1).at).toBe(1)
    expect(awardsAt(list, awardsMs(list)).at).toBe(2)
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
  it('adds up to exactly the team’s total, bets and the game master’s points included', () => {
    const live = { ...play(n => n % 3 > 0 || n === full.length - 1), adjust: [{ team: 't1', points: 2, reason: 'singing' }] }, data = { deck: full, live, ...cast }
    for (const t of cast.teams) {
      const s = scrollOf(data, t)
      expect(s.stops.flatMap(x => x.lines).reduce((n, l) => n + l.points, 0)).toBe(totals(full, live, cast.teams).sum[t.id])
      if (t.id === 't2') expect(s.stops.flatMap(x => x.lines).map(l => l.note)).toContain('You bet 2, and it got away')
    }
  })
  it('adds up one ornament at a time, and knows which was forgotten', () => {
    const live = play(n => n % 3 > 0), data = { deck: full, live, ...cast }
    for (const t of cast.teams) {
      const lines = linesOf(data, t), ids = lines.map(l => l.id)
      expect(new Set(ids).size).toBe(ids.length)
      expect(addedUp(lines, [])).toBe(0)
      expect(stillToAdd(lines, ids.slice(1)).map(l => l.id)).toEqual(ids.slice(0, 1))
      expect(addedUp(lines, ids)).toBe(totals(full, live, cast.teams).sum[t.id])
    }
    expect(reminder({ points: 2 })).toBe('Oh! Remember to add the 2 points. Tap the +2 ornament.')
    expect(reminder({ points: -1 })).toBe('Oh! Remember to take off the 1 point. Tap the −1 ornament.')
    expect(linesOf({}, cast.teams[0])).toEqual([])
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
