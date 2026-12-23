import { describe, it, expect, beforeEach, vi } from 'vitest'

const kept = new Map()
vi.stubGlobal('localStorage', { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: k => kept.delete(k) })
const { pretendCast } = await import('./preview.js')
const { buildDeck } = await import('./deck.js')
const { defaultStops } = await import('./challenges.js')
const { freshLive, ops } = await import('./ops.js')
const { current, goTo } = await import('./night.js')
const { loadGame } = await import('./store.js')
const { askedKey, freshQuestion } = await import('./goose.js')
const { helloMs } = await import('./reading.js')
const { roundOf, openRounds, hadOne, whoIn, choicesFor, newId, minutesFor, saveRound } = await import('./queue.js')

const load = () => loadGame('TESTQ')
// `n` questions into a stop, played in the usual order.
function night(stop, n, settings = {}) {
  const game = { code: 'TESTQ', family: 'Holly', createdAt: 1, settings: { stops: defaultStops(), bet: true, ...settings } }
  const cast = pretendCast({ game })
  for (let i = 0; i < 8; i++) cast.subs.push({ id: 'xl' + i, kind: 'letter', about: 'p' + i, data: { text: 'Letter ' + i } }, { id: 'xn' + i, kind: 'number', about: 'p' + i, data: { question: 'How many? ' + i, answer: i + 5 } })
  const v = { game, ...cast, links: [] }, deck = buildDeck(v, 7)
  const d = { ...v, deck, live: { ...freshLive(Date.now() - 5000), maps: true, route: [] } }
  const steps = current(d).steps
  d.live.step = n ? steps.map((s, i) => (s.type === 'q' && s.stop === stop ? i : -1)).filter(i => i >= 0)[n - 1] : steps.findIndex(s => s.type === 'stop' && s.stop === stop)
  kept.set('ftt:games', JSON.stringify({ TESTQ: d }))
  return load()
}
const ids = (d, stop) => d.deck.filter(q => q.stop === stop).map(q => q.id)
beforeEach(() => kept.clear())

describe('the questions in a round', () => {
  it('can be added to, taken from and put in another order before it starts', async () => {
    let d = await night('letters', 0)
    const others = d.deck.filter(q => q.stop !== 'letters').map(q => q.id)
    const r = roundOf(d, 'letters'), extra = newId(choicesFor(d, r)[0])
    expect(await saveRound(d, 'letters', [extra, ...r.next.toReversed()])).toBe(true)
    d = await load()
    expect(ids(d, 'letters')).toEqual([extra.id, ...r.next.map(q => q.id).toReversed()])
    expect(d.deck.filter(q => q.stop !== 'letters').map(q => q.id)).toEqual(others)
    const keys = d.deck.filter(q => q.stop === 'letters').map(askedKey)
    expect(new Set(keys).size).toBe(keys.length)
    await saveRound(d, 'letters', [extra])
    expect(ids(await load(), 'letters')).toEqual([extra.id])
  })
  it('never moves the screen that is on, even when the round is changed in the middle', async () => {
    let d = await night('letters', 2)
    const on = current(d).q.id, r = roundOf(d, 'letters')
    expect(r.asked).toHaveLength(2)
    await saveRound(d, 'letters', [newId(choicesFor(d, r)[0]), newId(choicesFor(d, r)[1])])
    d = await load()
    expect(current(d).q.id).toBe(on)
    expect(ids(d, 'letters')).toHaveLength(4)
    await saveRound(d, 'letters', [])
    d = await load()
    expect(current(d).q.id).toBe(on)
    await goTo(d, d.live.step + 2)
    expect(current(await load()).step.type).toBe('map')
  })
  it('can get one more after the last, but not once the round is over', async () => {
    let d = await night('letters', 3)
    await goTo(d, d.live.step + 1)
    d = await load()
    expect(current(d).step.type).toBe('reveal')
    const more = newId(choicesFor(d, roundOf(d, 'letters'))[0])
    await saveRound(d, 'letters', [more])
    d = await load()
    await goTo(d, d.live.step + 1)
    d = await load()
    expect(current(d).q.id).toBe(more.id)
    await goTo(d, d.live.step + 2)
    d = await load()
    expect(roundOf(d, 'letters')).toBeNull()
    expect(openRounds(d).map(x => x.stop)).not.toContain('letters')
    expect(await saveRound(d, 'letters', [more])).toBe(false)
  })
  it('works at every stop, and never empties one', async () => {
    const d = await night('letters', 0)
    for (const r of openRounds(d)) {
      expect(await saveRound(d, r.stop, []), r.stop).toBe(false)
      for (const q of choicesFor(d, r)) expect(q, r.stop).toMatchObject({ stop: r.stop, points: r.next[0].points, kind: r.next[0].kind })
      expect(minutesFor(d, r, r.next), r.stop).toBeGreaterThan(0)
    }
  })
  it('keeps the hello on the first question in a game with the short arrivals', async () => {
    let d = await night('letters', 0, { trainArrives: false })
    const r = roundOf(d, 'letters'), [a, b] = r.next
    await saveRound(d, 'letters', [b, a])
    const [x, y] = roundOf(await load(), 'letters').next
    expect([x.id, x.first, y.id, y.first]).toEqual([b.id, true, a.id, undefined])
    expect(x.seconds).toBe(b.seconds + Math.ceil(helloMs(x) / 1000))
    expect(y.seconds).toBe(a.seconds - Math.ceil(helloMs(a) / 1000))
  })
  it('takes longer with more questions', async () => {
    const d = await night('letters', 0), r = roundOf(d, 'letters')
    expect(minutesFor(d, r, [...r.next, ...choicesFor(d, r).slice(0, 4)])).toBeGreaterThan(minutesFor(d, r, r.next))
  })
  it('is safe to save twice, and leaves a question it did not know about', () => {
    const g = { deck: [{ id: 'a', stop: 'x' }, { id: 'goose', stop: 'x' }, { id: 'b', stop: 'x' }, { id: 'c', stop: 'y' }] }
    const op = ops.planRound('x', ['b'], [{ id: 'n', stop: 'x' }])
    op(g); op(g)
    expect(g.deck.map(q => q.id)).toEqual(['a', 'goose', 'n', 'c'])
    const h = { deck: [{ id: 'w', stop: 'w' }, { id: 'b', stop: 'x' }, { id: 'c', stop: 'y' }] }
    ops.planRound('x', ['b'], [{ id: 'n', stop: 'x' }])(h)
    expect(h.deck.map(q => q.id)).toEqual(['w', 'n', 'c'])
  })
})

describe('green and red names', () => {
  it('turns red once a question about them is on, and offers new people first', async () => {
    let d = await night('letters', 0)
    expect(hadOne(d).size).toBe(0)
    d = await night('letters', 2)
    const r = roundOf(d, 'letters'), had = hadOne(d)
    expect([...had].sort()).toEqual([...new Set(r.asked.flatMap(q => q.about))].sort())
    expect(whoIn(d, r.asked[0])[0].why).toBe('had one')
    const reds = choicesFor(d, r).map(q => whoIn(d, q, r.next).some(w => w.why))
    expect(reds).toEqual([...reds].sort((a, b) => a - b))
    expect(reds[0]).toBe(false)
  })
  it('says when somebody is already in line', async () => {
    const d = await night('letters', 0), q = roundOf(d, 'letters').next[0]
    expect(whoIn(d, q, [q])[0].why).toBe('already in line')
  })
  it('counts the person in a question Silly Goose threw out', async () => {
    const d = await night('letters', 1), q = current(d).q
    const deck = d.deck.map(x => (x === q ? freshQuestion(d, q, 3) : x))
    expect(hadOne({ ...d, deck }).has(q.about[0])).toBe(true)
  })
  it('colours each name in a line-up by itself', async () => {
    const d = await night('letters', 2), had = hadOne(d)
    const tree = d.deck.find(q => q.stop === 'trim')
    expect(whoIn(d, tree).map(w => !!w.why)).toEqual(tree.about.map(id => had.has(id)))
  })
})
