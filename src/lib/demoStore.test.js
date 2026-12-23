import { describe, it, expect, vi } from 'vitest'
import { sweepOldDemos, isDemo, getNote, setNote } from './demoStore.js'
import { isDemoSong } from './studio.js'

const box = init => {
  const m = new Map(Object.entries(init))
  return { m, get length() { return m.size }, key: i => [...m.keys()][i] ?? null, getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) }
}

describe('where demos are kept', () => {
  it('clears old demos out of a full browser and nothing else', () => {
    const keep = { 'ftt:host:ABCDE': 'key', 'ftt:host:PVABC': 'a village that starts with PV', 'ftt:gmrole:ABCDE': 'main', 'ftt:me:ABCDE': 'p1', 'ftt:login': '{}', 'ftt:outbox:host:ABCDE': '[1]', 'ftt:hosted': '[]' }
    const s = box({ ...keep, 'ftt:games': JSON.stringify({ PVAB12: { big: 1 }, ABCDE: { mine: 1 } }), 'ftt:host:PVAB12': 'x', 'ftt:gmrole:PVAB12': 'main', 'ftt:me:PVAB12': 'p2' })
    sweepOldDemos(s)
    expect(Object.fromEntries(s.m)).toEqual({ ...keep, 'ftt:games': '{"ABCDE":{"mine":1}}' })
  })
  it('knows a demo from a village, and a demo’s songs from the family’s', () => {
    expect([isDemo('PVAB12'), isDemo('PVABC'), isDemo('ABCDE'), isDemo(undefined)]).toEqual([true, false, false, false])
    expect([isDemoSong('PVAB12:jingle bells (demo)'), isDemoSong('PVABC:silent night'), isDemoSong('ABCDE:silent night')]).toEqual([true, false, false])
  })
  it('plays a demo without touching what the browser keeps, even when it’s full', async () => {
    const full = () => { throw new Error('exceeded the quota') }
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: full, removeItem: () => {} })
    const s = await import('./store-local.js')
    s.putGame({ game: { code: 'PVAB12' }, players: [], live: { step: 0 } })
    await s.setLive('PVAB12', { step: 4 })
    expect(s.liveNow('PVAB12').step).toBe(4)
    setNote('ftt:host:PVAB12', 'key')
    expect(getNote('ftt:host:PVAB12')).toBe('key')
    vi.unstubAllGlobals()
  })
})
