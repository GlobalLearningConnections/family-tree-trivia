import { it, expect } from 'vitest'
import { merge } from './phoneLine.js'

it('keeps whichever was typed last, wherever it was typed', () => {
  const mine = new Map([['a|n|name', { v: 'Elves', at: 5 }]])
  expect(merge(mine, { 'a|n|name': { v: 'El', at: 4 } })).toBe(false)
  expect(mine.get('a|n|name').v).toBe('Elves')
  expect(merge(mine, { 'a|n|name': { v: 'Elves!', at: 6 }, 'a|n|mascot': { v: null, at: 1 } })).toBe(true)
  expect(mine.get('a|n|name').v).toBe('Elves!')
  expect(merge(mine, undefined)).toBe(false)
})
