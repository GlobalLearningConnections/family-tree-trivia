import { existsSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { current, isFrozen } from './night.js'
import { UNLOCK_MS, THAW_MS } from './finale.js'

const deck = [{ id: 'q1', stop: 'letters' }, { id: 'q2', stop: 'snowball' }]
const at = (step, settings = {}) => ({ game: { code: 'TESTQ', settings: { winnersChoose: false, ...settings } }, deck, teams: [], live: { step, route: [], maps: false } })
const night = (settings = {}) => current(at(0, settings)).steps

test('the castle is frozen before the game and with no game at all', () => {
  for (const data of [null, undefined, { ...at(0), live: null }, at(0)]) expect(isFrozen(data)).toBe(true)
})

test('it stays frozen through the Golden Key, and is open from the gates to the end', () => {
  const steps = night()
  const open = steps.filter((s, i) => !isFrozen(at(i))).map(s => s.type)
  expect(open).toEqual(['gates', 'northpole', 'awards'])
  const gates = steps.findIndex(s => s.type === 'gates')
  expect(isFrozen(at(gates - 1))).toBe(true) // Back from the gates freezes it again
})

test('the short ending opens it too', () => {
  const settings = { grandFinale: false }
  const steps = night(settings)
  expect(steps.some(s => s.type === 'gates')).toBe(false)
  expect(steps.filter((s, i) => !isFrozen(at(i, settings))).map(s => s.type)).toEqual(['northpole', 'awards'])
})

test('the ice, the lock and the sound are there, and the melting matches its times', () => {
  for (const f of ['art/ice/castle.webp', 'art/ice/lock.webp', 'art/stops/northpole-frozen.jpg', 'sound/ice-breaks.mp3']) expect(existsSync(`public/${f}`)).toBe(true)
  const css = readFileSync('src/components/icecastle.css', 'utf8')
  expect(css).toContain(`shackle-up .35s calc(${UNLOCK_MS / 1000}s`)
  expect(css).toContain(`ice-melt 1.9s calc(${THAW_MS / 1000}s`)
})
