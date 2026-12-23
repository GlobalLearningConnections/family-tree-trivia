import { describe, it, expect } from 'vitest'
import { putPreview, loadGame, claim, join, board, teamPick } from './store.js'
import { current, goTo } from './night.js'
import { fingerprint, nameTaken } from './ops.js'
import { ORION } from './hosts.js'
import { settleTeams, moveTo, crews, allAboard, notJoined, placeOf, beginGame, setStage, alsoTicket, patterAt, PATTER, GUESS, isOpening, INTRO } from './opening.js'
import { choiceAt, chooseStop, mapClock, pickStop, knownAhead, CALL_MS, CHOOSE_MS, LIGHTS_MS, SHOW_MS } from './chooseStop.js'
import { teamArt } from './challenges.js'
import { withBoarding, unboarded } from './teams.js'
import { sayMs } from './pace.js'

const CODE = 'PVSTRT', TICKET = 'abcdefghijklmnopqrstuvwx'
const players = Array.from({ length: 9 }, (_, i) => ({ id: 'p' + i, name: 'Person ' + i, age: 30 + i, ...(i === 8 && { role: 'gm' }) }))
const deck = ['letters', 'lightup', 'jar', 'snowball'].map(stop => ({ id: stop + 1, stop, kind: 'choice', answer: 'a', points: 2, seconds: 30, prompt: '?', options: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }] }))
const teams = [['t1', [0, 1]], ['t2', [2, 3]], ['t3', [4, 5]]].map(([id, m]) => ({ id, name: 'Team ' + id, colour: '#fff', members: m.map(n => 'p' + n) }))
const begin = async (live = {}, more = {}) => putPreview({ game: { code: CODE, settings: {} }, players, links: [], subs: [], teams, deck, live: { step: 0, at: 0, answers: {}, votes: {}, revealed: {}, opening: { stage: 'scan', at: 0, night: 'n', pass: await fingerprint(TICKET) }, ...live }, ...more })
// As the screens see it (useGame).
const load = async () => { const d = await loadGame(CODE); return { ...d, teams: withBoarding(d.teams, d.live) } }

describe('the host’s code', () => {
  it('works once, only with the right ticket, and leaves nothing behind for players to read', async () => {
    await begin()
    expect(JSON.stringify((await load()).live)).not.toContain(TICKET)
    expect(await claim(CODE, 'somebodyelsesticketxxxxx')).toBe(null)
    expect((await load()).live.opening.stage).toBe('scan')
    await claim(CODE, TICKET)
    expect((await load()).live.opening).toMatchObject({ stage: 'mirror' })
    expect((await load()).live.opening.pass).toBeUndefined()
    expect(await claim(CODE, TICKET)).toBe(null)
  })
})

describe('making the teams', () => {
  const data = { players, links: [], teams }
  const everyone = ts => ts.flatMap(t => t.members).sort()
  it('keeps teams that were already made and only places people without one', () => {
    const made = settleTeams(data, 3)
    for (const t of teams) expect(made.find(x => x.id === t.id).members).toEqual(expect.arrayContaining(t.members))
    expect(everyone(made)).toEqual(players.filter(p => p.role !== 'gm').map(p => p.id))
  })
  it('a different number, or someone who can’t come, still leaves everyone on exactly one team', () => {
    expect(everyone(settleTeams(data, 2))).toHaveLength(8)
    expect(settleTeams(data, 2)).toHaveLength(2)
    const less = { ...data, players: players.map(p => (p.id === 'p0' ? { ...p, away: true } : p)) }
    expect(everyone(settleTeams(less, 3))).not.toContain('p0')
    expect(everyone(settleTeams({ ...data, teams: null }, 4))).toHaveLength(8)
  })
  it('never makes more teams than people', () => {
    expect(settleTeams({ ...data, players: players.slice(0, 3), teams: null }, 8)).toHaveLength(3)
  })
  it('moves one person, who stays put when teams are mixed again', () => {
    const moved = moveTo(teams, 'p0', 't3')
    expect(moved.map(t => t.members.length)).toEqual([1, 2, 3])
    expect(settleTeams({ ...data, teams: moved }, 3, { shuffle: true, seed: 5 }).find(t => t.id === 't3').members).toContain('p0')
  })
})

describe('coming aboard', () => {
  it('follows each crew, and the first with a photo and a name is first', async () => {
    await begin({ opening: { stage: 'join', at: 0, night: 'n' } })
    await join(CODE, 'p0'); await join(CODE, 'p2'); await join(CODE, 'p3'); await join(CODE, 'p3', false)
    await board(CODE, 't1', { photo: 'https://x/1.jpg' })
    await board(CODE, 't2', { photo: 'https://x/2.jpg' })
    await board(CODE, 't2', { name: 'Us', mascot: 'owl' })
    const d = await load()
    expect(crews(d).map(c => c.state)).toEqual(['mascot', 'aboard', 'waiting'])
    expect(notJoined(d).map(p => p.id)).toEqual(['p1', 'p3', 'p4', 'p5'])
    expect(placeOf(d, 't2')).toBe(1)
    expect(teamArt(d.teams.find(t => t.id === 't2'), d.game)).toMatch(/owl/)
    expect(await board(CODE, 't1', { name: 'Mine', mascot: 'owl' })).toBe(false)
    expect(nameTaken(d.live, 't1', { name: ' us ' })).toBe(true)
  })
  it('tonight’s names and places aren’t saved as part of the teams', () => {
    const shown = withBoarding(teams, { boarded: { t1: { at: 5, name: 'Us', photo: 'x', mascot: 'owl' } } })
    expect(shown[0]).toMatchObject({ name: 'Us', boardedAt: 5 })
    expect(unboarded(shown)).toEqual(teams)
  })
  it('an empty team doesn’t hold up the train', async () => {
    await begin({ opening: { stage: 'join', at: 0, night: 'n' }, boarded: { t1: { at: 5 }, t2: { at: 6 } } }, { teams: [teams[0], teams[1], { ...teams[2], members: [] }] })
    expect(allAboard(await load())).toBe(true)
  })
  it('starts at how to play, where the first crew can already choose; the choice waits for the map', async () => {
    await begin({ opening: { stage: 'join', at: 0, night: 'n' }, boarded: { t2: { at: 5, name: 'Us', photo: 'x' } } })
    expect(knownAhead(await load())).toEqual([])
    await beginGame(await load())
    await putPreview({ ...await load(), deck })
    let d = await load()
    expect(isOpening(d)).toBe(false)
    expect(d.live.step).toBe(INTRO)
    expect(current(d).step.type).toBe('intro')
    expect(d.live.chooser).toBe('t2')
    expect(allAboard(d)).toBe(true)
    await teamPick(CODE, 't1', 'jar')
    expect((await load()).live.pick).toBe(null)
    await teamPick(CODE, 't2', 'jar')
    await goTo(await load(), INTRO + 1)
    d = await load()
    expect(current(d).step.type).toBe('map')
    expect(choiceAt(d).picked).toBe('jar')
    // Going back never lands in the old lobby.
    await goTo(d, 0)
    expect((await load()).live.step).toBe(INTRO)
  })
})

describe('ten seconds to choose', () => {
  it('picking early changes nothing about when the train leaves', async () => {
    await begin({ step: 4, maps: true, at: 1000, opening: { stage: 'done' }, chooser: 't1' })
    const d = await load(), from = 1000 + CALL_MS
    expect(mapClock(d, from)).toMatchObject({ open: true, left: 10, over: false, picked: null })
    expect(mapClock(d, from + 7500)).toMatchObject({ left: 3 })
    expect(mapClock(d, from + CHOOSE_MS)).toMatchObject({ open: false, over: true, go: false })
    const early = { ...d, live: { ...d.live, pick: 'jar', pickAt: from + 1000 } }
    expect(mapClock(early, from + 2000)).toMatchObject({ open: true, go: false, picked: 'jar' })
    expect(mapClock(early, from + CHOOSE_MS + SHOW_MS).go).toBe(true)
    expect(mapClock({ ...d, live: { ...d.live, more: 10000 } }, from + CHOOSE_MS)).toMatchObject({ open: true, left: 10 })
  })
  it('a choice made before the map skips the countdown, and the lights go out first after a round', async () => {
    await begin({ step: 4, maps: true, at: 1000, opening: { stage: 'done' }, pick: 'jar', pickAt: 500 })
    expect(mapClock(await load(), 1000 + CALL_MS)).toMatchObject({ settled: true, open: false })
    await begin({ step: 4, maps: true, at: 1000, opening: { stage: 'done' } })
    await pickStop(await load(), 'jar'); await chooseStop(await load(), 'jar')
    for (let n = 0; n < 9 && current(await load()).step.type !== 'map'; n++) { const x = await load(); await goTo(x, x.live.step + 1) }
    const d = await load()
    expect(mapClock(d, d.live.at + LIGHTS_MS + CALL_MS - 1)).toMatchObject({ left: 10 })
    expect(d.live.pick).toBe(null)
    expect(d.live.chooser).toBeTruthy()
  })
})

it('Orion never talks over himself, and starts again when he runs out', () => {
  expect(patterAt(0)).toBe(null)
  const first = patterAt(8000)
  expect(first.text).toBe(ORION.gather)
  expect(patterAt(8000 + sayMs(first.text) + 10)).toBe(null)
  const heard = new Set()
  for (let t = 0; t < 600000; t += 250) heard.add(patterAt(t)?.n)
  expect(heard.size).toBeGreaterThan(PATTER.flat().length + 2)
})

it('Orion gives everyone five seconds to guess, and never says he can wait after a joke', () => {
  const said = []
  for (let t = 0; t < 300000; t += 50) { const l = patterAt(t); if (l && !l.guess && said.at(-1)?.n !== l.n) said.push({ ...l, t }) }
  const asked = said.find(l => l.text === ORION.snowmen), told = said[said.indexOf(asked) + 1]
  expect(told.text).toBe(ORION.snowmenA)
  expect(told.t - asked.t - sayMs(asked.text)).toBeGreaterThanOrEqual(GUESS)
  expect(patterAt(told.t - 100)).toMatchObject({ n: asked.n, guess: true })
  PATTER.forEach((p, i) => { if (Array.isArray(p)) expect(ORION[[PATTER[(i + 1) % PATTER.length]].flat()[0]]).not.toMatch(/wait/i) })
})

it('the stage only moves when the host says so', async () => {
  await begin({ opening: { stage: 'mirror', at: 0, night: 'n', os: 'mac' } })
  await setStage(await load(), 'gather')
  expect((await load()).live.opening).toMatchObject({ stage: 'gather', night: 'n', os: 'mac' })
})

describe('a computer and a phone, both remotes', () => {
  const playing = { step: 4, at: 1000, opening: { stage: 'done' } }
  it('the same press on both moves the night on once', async () => {
    await begin(playing)
    const phone = await load(), computer = await load()
    await goTo(phone, phone.live.step + 1)
    await goTo(computer, computer.live.step + 1)
    expect((await load()).live.step).toBe(5)
  })
  it('a remote that fell behind can’t pull the night back', async () => {
    await begin(playing)
    const behind = await load()
    for (let n = 0; n < 3; n++) { const d = await load(); await goTo(d, d.live.step + 1) }
    await goTo(behind, behind.live.step + 1)
    expect((await load()).live.step).toBe(7)
    await begin({ opening: { stage: 'mirror', at: 0, night: 'n' } })
    const old = await load()
    await setStage(old, 'gather'); await setStage(await load(), 'join'); await setStage(old, 'gather')
    expect((await load()).live.opening.stage).toBe('join')
  })
  it('a phone can join in the middle of a game, once, and the game stays where it is', async () => {
    await begin(playing)
    const t = await alsoTicket(CODE), before = await load()
    expect(JSON.stringify(before.live)).not.toContain(t)
    await claim(CODE, t)
    const { also: _, ...rest } = before.live
    expect((await load()).live).toEqual(rest)
    expect((await load()).live.also).toBeUndefined()
  })
})
