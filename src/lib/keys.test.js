import { describe, it, expect } from 'vitest'
import { readHostLink } from './keys.js'

const KEY = 'abcdefghjk2345678923'
const main = { page: 'gm', code: 'YZAB2', key: KEY, role: 'main' }

describe('game master links', () => {
  it('knows the main game master’s phone, in new links and ones already sent', () => {
    expect(readHostLink(`#/gm/YZAB2?me=${KEY}`)).toEqual(main)
    expect(readHostLink(`#/gm/YZAB2?k=${KEY}&me=1`)).toEqual(main)
  })
  it('knows a helper', () => {
    expect(readHostLink(`#/gm/YZAB2?k=${KEY}`)).toEqual({ ...main, role: 'second' })
  })
  it('copes with what message apps do to a link', () => {
    expect(readHostLink(`#/gm/YZAB2%3Fme%3D${KEY}`)).toEqual(main)
    expect(readHostLink(`#/gm/YZAB2?me=${KEY}.`)).toEqual(main)
    expect(readHostLink(`#/gm/yzab2?me=${KEY}`)).toEqual(main)
  })
  it('ignores addresses without a key', () => {
    for (const h of ['', '#/', '#/gm/YZAB2', '#/gm/YZAB2?me=1', '#/gm/YZAB2?k=short', `#/play/YZAB2?k=${KEY}`, `#/gm/PVAB2C?k=${KEY}`]) expect(readHostLink(h)).toBe(null)
  })
})
