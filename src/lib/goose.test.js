import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

const kept = new Map()
vi.stubGlobal('localStorage', { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: k => kept.delete(k) })
const { pretendCast } = await import('./preview.js')
const { buildDeck } = await import('./deck.js')
const { defaultStops } = await import('./challenges.js')
const { freshLive } = await import('./ops.js')
const { current, goTo, skipIndex, resting } = await import('./night.js')
const { loadGame, answer } = await import('./store.js')
const { totals } = await import('./score.js')
const { freshQuestion, askedKey, spoil, canSpoil, gooseOn } = await import('./goose.js')
const { GOOSE, GOOSE_SKIP } = await import('./hosts.js')

const ASKED = ['letters', 'lightup', 'trim', 'tales', 'jar', 'portraits', 'globe', 'snowball']
const load = () => loadGame('TESTG')
function village(over = {}) {
  const game = { code: 'TESTG', family: 'Holly', createdAt: 1, settings: { stops: defaultStops(), bet: true, ...over } }
  const cast = pretendCast({ game })
  // More than the usual number of facts, so there are some to spare.
  for (let i = 0; i < 8; i++) {
    cast.subs.push({ id: 'xl' + i, kind: 'letter', about: 'p' + i, data: { text: 'Letter ' + i } }, { id: 'xt' + i, kind: 'tale', about: 'p' + i, data: { lines: ['a' + i, 'b' + i, 'c' + i], fib: 1 } }, { id: 'xn' + i, kind: 'number', about: 'p' + i, data: { question: 'How many? ' + i, answer: i + 5 } })
  }
  return { game, ...cast, links: [] }
}
function start(v, stop, live = {}) {
  const deck = buildDeck(v, 7)
  const d = { ...v, deck, live: { ...freshLive(Date.now() - 5000), maps: true, route: [], ...live } }
  const i = current(d).steps.findIndex(s => s.type === 'q' && s.stop === stop)
  Object.assign(d.live, { step: i, q: current(d).steps[i].q, endsAt: Date.now() + 20000 })
  kept.set('ftt:games', JSON.stringify({ TESTG: d }))
  return load()
}
beforeEach(() => { vi.useFakeTimers({ now: 1.8e12 }) })
afterEach(() => { vi.useRealTimers(); kept.clear() })

describe('a fresh question', () => {
  it.each(ASKED)('at %s is new, and works like the one it replaces', stop => {
    const v = village(), deck = buildDeck(v, 7)
    const old = deck.find(q => q.stop === stop)
    for (let seed = 0; seed < 20; seed++) {
      const q = freshQuestion({ ...v, deck }, old, seed)
      expect(q, stop).toBeTruthy()
      expect(q).toMatchObject({ stop, kind: old.kind, points: old.points })
      expect(q.bet).toBe(old.bet)
      expect(deck.map(askedKey)).not.toContain(askedKey(q))
      expect(deck.some(d => d.id === q.id)).toBe(false)
      expect(q.first).toBeUndefined()
      expect(q.answer).toBeDefined()
      expect(q.seconds).toBeGreaterThan(5)
    }
  })
  it('never comes back to one that was spoiled, and runs out in the end', () => {
    const v = village()
    let deck = buildDeck(v, 7), q = deck.find(x => x.stop === 'letters'), n = 0
    const seen = new Set([askedKey(q)])
    for (let next; (next = freshQuestion({ ...v, deck }, q, n)); n++) {
      expect(seen.has(askedKey(next))).toBe(false)
      seen.add(askedKey(next))
      deck = deck.map(x => (x === q ? next : x)); q = next
    }
    expect(n).toBe(v.subs.filter(s => s.kind === 'letter').length - 3)
  })
})

describe('Spoiler', () => {
  it.each(ASKED)('swaps the question at %s without moving the night or scoring it', async stop => {
    const d = await start(village(), stop), { q, step, steps } = current(d), t = d.teams[0]
    await answer('TESTG', q.id, t.id, q.answer, { locked: true })
    const before = Date.now()
    expect(await spoil(await load())).toBe(true)
    let after = await load(), now = current(after)
    expect(after.live.step).toBe(d.live.step)
    expect(now.steps.length).toBe(steps.length)
    expect(now.step).toMatchObject({ type: 'q', stop: step.stop })
    expect(now.q.id).not.toBe(q.id)
    expect(after.live.q).toBe(now.q.id)
    expect(gooseOn(after)).toBe(true)
    expect(resting(after)).toBe(true)
    expect(canSpoil(after)).toBe(false)
    // Everyone gets the full time once she's gone.
    expect(after.live.endsAt - after.live.at).toBe(now.q.seconds * 1000)
    expect(after.live.at - before).toBeGreaterThan(4500)
    vi.setSystemTime(after.live.at + 1500)
    expect(gooseOn(after)).toBe(false)
    expect(resting(after)).toBe(false)
    expect(canSpoil(after)).toBe(true)
    await goTo(after, after.live.step + 1)
    after = await load()
    expect(current(after).step.type).toBe('reveal')
    expect(Object.values(totals(after.deck, after.live, after.teams).sum).every(n => n === 0)).toBe(true)
    expect(after.live.goose).toBe(null)
  })
  it('moves on when there is nothing to swap in, and never shows that question again', async () => {
    const v = village(); v.subs = v.subs.filter(s => s.kind !== 'letter').concat(['A', 'B'].map((text, i) => ({ id: text, kind: 'letter', about: 'p' + i, data: { text } })))
    const d = await start(v, 'letters'), { q } = current(d), t = d.teams[0], i = d.live.step
    await answer('TESTG', q.id, t.id, q.answer, { locked: true })
    await spoil(await load())
    let a = await load()
    expect(a.live.goose.line).toBe(GOOSE_SKIP)
    expect(a.live.step).toBe(i + 2)
    expect(gooseOn(a)).toBe(true)
    vi.setSystemTime(a.live.at + 2000)
    await goTo(a, a.live.step - 1)
    a = await load()
    expect(a.live.step).toBe(i - 1)
    await goTo(a, a.live.step + 1)
    a = await load()
    expect(a.live.step).toBe(i + 2)
    expect(totals(a.deck, { ...a.live, revealed: { [q.id]: true } }, a.teams).sum[t.id]).toBe(0)
  })
  it('goes on to the map after the last question of a stop', async () => {
    const v = village({ stops: { ...defaultStops(), letters: { on: true, count: 1 } } }); v.subs = v.subs.filter(s => s.kind !== 'letter').concat({ id: 'A', kind: 'letter', about: 'p1', data: { text: 'A' } })
    await spoil(await start(v, 'letters', { maps: true, route: ['letters'] }))
    const a = await load()
    expect(current(a).step.type).toBe('map')
    expect(a.live.chooser).toBeTruthy()
    expect(gooseOn(a)).toBe(true)
  })
  it('says something different each time, starting with the one Alyssa asked for', async () => {
    let d = await start(village(), 'letters')
    for (let n = 0; n < 4; n++) {
      await spoil(d); d = await load()
      expect(d.live.goose.line).toBe(GOOSE[n % GOOSE.length])
      vi.setSystemTime(d.live.at + 2000)
    }
  })
  it('only works once when both remotes press it, and not at all for a song', async () => {
    const d = await start(village(), 'jar')
    await spoil(d); const once = await load()
    await spoil(d); const twice = await load()
    expect(current(twice).q).toEqual(current(once).q)
    const v = village(), deck = buildDeck(v, 7)
    const s = { ...v, deck, live: { ...freshLive(1), maps: true, route: [] } }
    s.live.step = current(s).steps.findIndex(x => x.type === 'q' && x.stop === 'carols')
    expect(canSpoil(s)).toBe(false)
  })
  it('stays on while the new question is still being saved, but not for ever', async () => {
    const d = await start(village(), 'jar'), q = current(d).q
    const stuck = { ...d, live: { ...d.live, at: Date.now(), goose: { line: '', was: q.id } } }
    expect(gooseOn(stuck, Date.now() + 5000)).toBe(true)
    expect(gooseOn(stuck, Date.now() + 20000)).toBe(false)
  })
  it('leaves the ordinary Skip as it was', async () => {
    const d = await start(village(), 'jar')
    await goTo(d, skipIndex(d))
    expect((await load()).live.step).toBe(d.live.step + 2)
  })
})
