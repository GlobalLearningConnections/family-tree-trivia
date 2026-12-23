import { describe, it, expect } from 'vitest'
import { factPool, arrivals, joinIn, carryOn, SETTLE_MS } from './newFacts.js'
import { ownCast } from './previewCast.js'
import { buildDeck } from './deck.js'
import { makeSteps } from './steps.js'
import { freshLive } from './ops.js'
import { defaultStops, STOPS } from './challenges.js'
import { demoLines, demoRecorder, makeAsker, KEEP } from './castLive.js'

const person = i => ({ id: 'x' + i, token: 't' + i, name: 'Person ' + i, age: String(10 + i * 3), birthday: '', phone: '', email: '', profile: {} })
const letter = (id, about, text, more) => ({ id, kind: 'letter', about, data: { text }, status: 'new', at: 1, ...more })
const village = (subs = []) => ({ game: { code: 'ABCDE', family: 'Winterberry', settings: { stops: defaultStops(), seconds: 30 } }, players: Array.from({ length: 8 }, (_, i) => person(i)), links: [], subs })
function demo(real, stop, step = 4) {
  const cast = ownCast(real)
  const game = { ...real.game, code: 'PVTEST', preview: { of: 'ABCDE', stop, own: true, arrive: true, start: 4 }, settings: { ...real.game.settings, stops: Object.fromEntries(STOPS.map(s => [s.id, { on: s.id === stop, count: 3 }])) } }
  const deck = buildDeck({ game, ...cast }, 7).map(q => (cast.subs.some(s => s.id.startsWith('sample') && s.data.text === q.quote) ? { ...q, sample: true } : q))
  return { game, players: cast.players, links: [], subs: cast.subs, teams: cast.teams, deck, live: { ...freshLive(0), step } }
}
const quotes = d => d.deck.map(q => q.quote)
const signs = pool => new Set(pool.map(p => p.sign))

describe('facts that arrive while a run-through is open', () => {
  const before = village([letter('a', 'x1', 'First'), letter('b', 'x2', 'Second'), letter('c', 'x3', 'Third')])
  const after = { ...before, subs: [...before.subs, letter('d', 'x4', 'Brand new')] }

  it('waits until nobody is typing any more', () => {
    const known = signs(factPool(before, 'letters')), seen = new Map()
    expect(arrivals(factPool(after, 'letters'), known, seen, 0)).toEqual([])
    const typed = { ...before, subs: [...before.subs, letter('d', 'x4', 'Brand new one')] }
    expect(arrivals(factPool(typed, 'letters'), known, seen, SETTLE_MS)).toEqual([])
    expect(arrivals(factPool(typed, 'letters'), known, seen, SETTLE_MS * 2).map(f => f.q.quote)).toEqual(['Brand new one'])
  })
  it('asks the new one next, and leaves the question on screen alone', () => {
    const doc = demo(before, 'letters', 5), pool = factPool(after, 'letters')
    const fresh = pool.filter(p => p.q.quote === 'Brand new')
    const next = joinIn(doc, after, pool, fresh, 'n')
    expect(next.deck[0]).toEqual(doc.deck[0])
    expect(quotes(next)[1]).toBe('Brand new')
    expect(next.deck).toHaveLength(4)
    expect(next.live).toEqual(doc.live)
    expect(makeSteps(next.deck, true)[next.game.preview.end]).toMatchObject({ stop: 'letters', type: 'train' })
  })
  it('follows a fact that was changed, skipped or taken out, unless it was already asked', () => {
    const doc = demo(before, 'letters', 5), [asked, gone, left] = quotes(doc)
    const real = { ...before, subs: before.subs.filter(s => s.data.text === left).map(s => ({ ...s })) }
    const next = joinIn(doc, real, factPool(real, 'letters'), [], 'n')
    expect(quotes(next)).toEqual([asked, left])
    expect(quotes(next)).not.toContain(gone)
    const skipped = { ...before, subs: before.subs.map(s => ({ ...s, status: s.data.text === gone ? 'skip' : 'ok' })) }
    expect(quotes(joinIn(doc, skipped, factPool(skipped, 'letters'), [], 'n'))).toEqual([asked, left])
  })
  it('carries on with the new one when the round was already over', () => {
    const doc = demo(before, 'letters', 11)
    doc.live.revealed = Object.fromEntries(doc.deck.map(q => [q.id, true]))
    expect(makeSteps(doc.deck, true)[11].type).toBe('train')
    expect(carryOn(doc)).toBe(-1)
    const pool = factPool(after, 'letters'), next = joinIn(doc, after, pool, pool.filter(p => p.q.quote === 'Brand new'), 'n')
    const steps = makeSteps(next.deck, true)
    expect(steps[next.live.step].type).toBe('train') // still the same screen
    expect(next.deck.find(q => q.id === steps[carryOn(next)].q).quote).toBe('Brand new')
  })
  it('changes nothing when nothing came in, and never empties a round', () => {
    const doc = demo(before, 'letters')
    expect(joinIn(doc, before, factPool(before, 'letters'), [], 'n')).toBe(null)
    expect(joinIn(doc, village(), factPool(village(), 'letters'), [], 'n')).toBe(null)
  })
  it('a new favourite only adds that person', () => {
    const v = village(); v.players[1].profile.favMovie = 'Elf'; v.players[2].profile.favMovie = 'Home Alone'
    const w = structuredClone(v); w.players[0].profile.favMovie = 'Die Hard'
    const known = signs(factPool(v, 'lightup')), seen = new Map(), pool = factPool(w, 'lightup')
    arrivals(pool, known, seen, 0)
    expect(arrivals(pool, known, seen, SETTLE_MS).map(f => f.q.about)).toEqual([['x0']])
  })
})

describe('recording for a run-through', () => {
  it('only pays for what the family really sent', () => {
    const lines = demoLines(demo(village([letter('a', 'x1', 'Really sent')]), 'letters')).map(([, l]) => l)
    expect(lines).toContain('Really sent')
    expect(lines).toContain('It was Person 1.')
    expect(lines.join()).not.toMatch(/pickle|carrots|puppy/)
  })
  it('asks again for a line that a real fact now needs', async () => {
    const may = new Set(), asked = []
    const ask = makeAsker(async (who, text) => { asked.push(text); return may.has(`${who}|${text}`) ? { url: 'u' } : { error: 'not_saved' } }, async u => u, 0, may)
    expect(await ask('letters', 'It was Pat.')).toBe(null)
    expect(await ask('letters', 'It was Pat.')).toBe(null)
    may.add('letters|It was Pat.')
    expect(await ask('letters', 'It was Pat.')).toBe('u')
    expect(asked).toHaveLength(2)
  })
  it('never pays twice, and keeps enough back for game night', async () => {
    const asked = [], busy = new Map()
    const record = async (who, text, saved) => { asked.push([text, saved]); return { url: 'u', used: text === 'last' ? 10000 - KEEP + 1 : 10, limit: 10000 } }
    const may = new Set(['jar|one', 'jar|last', 'jar|later']), say = demoRecorder(record, may, busy), other = demoRecorder(record, may, busy)
    await Promise.all([say('jar', 'one'), other('jar', 'one')])
    await say('jar', 'made up'); await say('jar', 'last'); await say('jar', 'later')
    expect(asked).toEqual([['one', false], ['made up', true], ['last', false], ['later', true]])
  })
})
