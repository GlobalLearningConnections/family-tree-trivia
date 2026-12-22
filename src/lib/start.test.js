import { describe, it, expect, vi, beforeEach } from 'vitest'

const store = vi.hoisted(() => ({ isRunning: vi.fn(), startNight: vi.fn() }))
vi.mock('./store.js', () => store)
vi.mock('./deck.js', () => ({ buildDeck: d => d.deckMade }))
import { readiness, startFresh, startOver } from './start.js'

const game = (teams, deckMade = ['q1']) => ({ game: { code: 'YZAB2' }, teams, deckMade })
const full = [{ captain: 'a', members: ['a'] }, { captain: null, members: ['b'] }]

describe('starting game night', () => {
  beforeEach(() => { vi.resetAllMocks() })
  it('needs teams, people on every team, and questions', () => {
    expect(readiness(game(full))).toEqual({ questions: 1, noCaptain: 1, empty: 0, loose: [], ready: true })
    expect(readiness(game(undefined)).ready).toBe(false)
    expect(readiness(game([...full, { captain: null, members: [] }])).ready).toBe(false)
    expect(readiness(game(full, [])).ready).toBe(false)
  })
  it('names anyone coming who isn’t on a team, but not game masters or people who can’t come', () => {
    const players = [{ id: 'a' }, { id: 'b' }, { id: 'c', name: 'Cam' }, { id: 'd', role: 'gm' }, { id: 'e', away: true }, { id: 'f', memorial: true }]
    expect(readiness({ ...game(full), players }).loose.map(p => p.name)).toEqual(['Cam'])
  })
  it('starts when nothing is running', async () => {
    store.isRunning.mockResolvedValue(false)
    expect(await startFresh(game(full))).toBe('started')
    expect(store.startNight).toHaveBeenCalledWith('YZAB2', ['q1'])
  })
  it('never touches a game that another device already started', async () => {
    store.isRunning.mockResolvedValue(true)
    expect(await startFresh(game(full))).toBe('running')
    expect(store.startNight).not.toHaveBeenCalled()
  })
  it('starts nothing when it cannot check', async () => {
    store.isRunning.mockRejectedValue(new Error('offline'))
    await expect(startFresh(game(full))).rejects.toThrow('offline')
    expect(store.startNight).not.toHaveBeenCalled()
  })
  it('starts over only when asked to', async () => {
    await startOver(game(full))
    expect(store.isRunning).not.toHaveBeenCalled()
    expect(store.startNight).toHaveBeenCalledOnce()
  })
})
