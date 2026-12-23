// Round previews: this village's own people and teams play one stop, on this page only.
// Nothing here is saved to the real village, its scores or its live game. Where the family
// hasn't sent enough in yet, samples fill the gap (previewCast.js). A pretend family can
// play instead: their lines are all recorded, and nobody sees a real answer.
import { goTo } from './night.js'
import { answer } from './store.js'
import { totals, trainOrder } from './score.js'
import { buildDeck } from './deck.js'
import { makeSteps } from './steps.js'
import { grandOn } from './finale.js'
import { freshLive, uid } from './ops.js'
import { putPreview, now } from './store.js'
import { setHostKey, setRole } from './keys.js'
import { STOPS, defaultStops } from './challenges.js'
import { loadStudio, studioStatus, dropDemoSongs } from './studio.js'
import { setNote } from './demoStore.js'
import { installSongPack } from './songPack.js'
import { songsOf } from './songs.js'
import { TEAM_COLOURS } from './teams.js'
import { mascotsFor } from './mascots.js'
import { ownCast } from './previewCast.js'

// Stops that ask what people sent in. A run-through with the family's own facts asks them all,
// the newest first.
const SENT = { letters: 'letter', tales: 'tale', jar: 'number' }
const MOST = 12
const isSample = s => String(s?.id).startsWith('sample')
const sourceOf = (q, subs) => subs.find(s => s.about === q.about?.[0] && (q.quote ? s.data.text === q.quote
  : q.kind === 'number' ? s.kind === 'number' && q.prompt.endsWith(s.data.question)
  : s.kind === 'tale' && q.options.every(o => s.data.lines.includes(o.label))))
const DEMO_SONGS = 'PVDEMO' // our Jingle Bells is kept once, whichever demo plays it
const art = f => `${import.meta.env.BASE_URL}art/mascots/${f}.png`
const FAMILY = [
  ['Grandma Rose', 74, 'gingerbread', 'girl'], ['Grandpa Walter', 77, 'polarbear', 'boy'], ['Aunt Lily', 46, 'sugarplum', 'girl'], ['Uncle Sam', 49, 'nutcracker', 'boy'],
  ['Mom', 41, 'reindeer', 'girl'], ['Dad', 43, 'yeti', 'boy'], ['Ellie', 15, 'penguin', 'girl'], ['Max', 12, 'snowman', 'boy'],
]
const HEIGHTS = ['63 in', '70 in', '65 in', '73 in', '67 in', '71 in', '64 in', '59 in']
const FAVS = [['Home Alone', 'Jingle Bell Rock', 'shortbread'], ['It’s a Wonderful Life', 'Silent Night', 'turkey'], ['Elf', 'Last Christmas', 'gingerbread'], ['The Polar Express', 'Feliz Navidad', 'stuffing'],
  ['Love Actually', 'Santa Baby', 'eggnog'], ['Die Hard', 'Run Rudolph Run', 'ham'], ['Elf', 'All I Want for Christmas Is You', 'candy canes'], ['Home Alone', 'Jingle Bells', 'hot chocolate']]
const LETTERS = ['Don’t forget to leave carrots out for the reindeer!', 'Whoever finds the pickle ornament gets the first present.', 'I’d like a puppy, but I’ll settle for socks.', 'Pass the gravy and nobody gets hurt.']
const TALES = [['I once met Santa at the mall and he sneezed on me', 'I won a gingerbread house contest in grade 4', 'I can ice skate backwards'], ['I’ve never seen Home Alone', 'I fell asleep under the tree one year', 'I can juggle oranges'], ['I knitted a scarf for the dog', 'I got lost in a corn maze', 'I’ve been on a sleigh ride']]
const NUMBERS = [['How many lights are on our tree?', 350], ['How many cookies did we bake last year?', 96], ['How many years have we done Christmas Eve at Grandma’s?', 31]]

export function pretendCast(real) {
  const players = FAMILY.map(([name, age, pic, gender], i) => ({
    id: 'p' + i, token: uid(14), name, age: String(age), birthday: '', phone: '', email: '', gender, role: 'player',
    profile: { photo: art(pic), babyPhoto: art(pic), globePhoto: art(pic), favMovie: FAVS[i][0], favSong: FAVS[i][1], favFood: FAVS[i][2], height: HEIGHTS[i] },
  }))
  let n = 0
  const sub = (kind, about, data) => ({ id: 's' + n++, kind, about, data, status: 'ok', at: now() })
  const subs = [
    ...LETTERS.map((text, i) => sub('letter', 'p' + (i * 2), { text })),
    ...TALES.map((lines, i) => sub('tale', 'p' + (i * 2 + 1), { lines, fib: 1 })),
    ...NUMBERS.map(([question, answer], i) => sub('number', 'p' + (i + 2), { question, answer })),
  ]
  const ms = mascotsFor(real.game)
  const nm = id => ms.find(m => m.id === id)?.name ?? ms[0].name
  const teams = [
    { id: 't1', name: nm('penguin'), members: ['p0', 'p3', 'p4', 'p7'], captain: 'p4', colour: TEAM_COLOURS[2] },
    { id: 't2', name: nm('reindeer'), members: ['p1', 'p2', 'p5', 'p6'], captain: 'p5', colour: TEAM_COLOURS[0] },
  ]
  const pics = Object.fromEntries(teams.map(t => [t.id, t.members.map(id => players.find(p => p.id === id).profile.photo)]))
  return { players, subs, teams, pics, me: 'p7' }
}

export async function makePreview(real, stopId, pretend = false) {
  const own = pretend ? null : ownCast(real)
  // Too few people yet, or nobody's age for the stops made of ages: the pretend family plays.
  return (own && await build(real, stopId, own, true)) || build(real, stopId, pretendCast(real), false)
}

async function build(real, stopId, { players, links = [], subs, teams, pics, me, samples }, own) {
  const code = 'PV' + uid(4).toUpperCase().replace(/[^A-Z0-9]/g, 'X')
  const opening = stopId === 'express'
  const before = playedBefore(stopId)
  if (own && stopId === 'snowball') {
    // Only one question here, so it's the newest.
    const sent = subs.filter(s => s.kind === 'number' && !isSample(s)).sort((a, b) => (b.at ?? 0) - (a.at ?? 0))
    if (sent.length) subs = subs.filter(s => s.kind !== 'number' || s === sent[0])
  }
  const sentIn = own && SENT[stopId] ? subs.filter(s => s.kind === SENT[stopId] && !isSample(s)).length : 0
  const stops = Object.fromEntries(Object.entries(defaultStops()).map(([id, st]) => [id, before.includes(id)
    ? { count: 2, on: true } : { ...st, ...(id === 'lightup' && { count: 4 }), ...(id === stopId && sentIn > st.count && { count: Math.min(MOST, sentIn) }), on: opening ? id === 'letters' : id === stopId }]))
  const settings = { ...real.game.settings, stops, helperControls: true }
  // Carol-oke: songs set up on this laptop if there are any, otherwise our Jingle Bells demo.
  let studioCode = real.game.code
  if (stopId === 'carols') {
    const mine = []
    for (const s of songsOf(real.game.settings)) if (studioStatus(await loadStudio(real.game.code, s.title)).ready) mine.push({ ...s, studio: true })
    if (mine.length) settings.songs = mine.slice(0, 2)
    else {
      const blob = await (await fetch(`${import.meta.env.BASE_URL}demo/jingle-bells-demo.zip`)).blob()
      await dropDemoSongs()
      await installSongPack(DEMO_SONGS, [new File([blob], 'jingle-bells-demo.zip')])
      settings.songs = [{ title: 'Jingle Bells (demo)', artist: 'Made for the game', link: '', pause: '', studio: true }, { title: 'Jingle Bells (demo)', artist: '', link: '', pause: '', studio: true }]
      studioCode = DEMO_SONGS
    }
  }
  const game = { ...real.game, code, createdAt: now(), settings, studioCode, preview: { of: real.game.code, stop: stopId, arrive: true, me, own, samples: !!samples?.[stopId] || (['snowball', 'mailbox', 'northpole'].includes(stopId) && Object.keys(samples ?? {}).length > 0) } }
  let deck = buildDeck({ game, players, links, subs, teams }, 7)
  if (own && (SENT[stopId] || stopId === 'snowball')) {
    // A made-up fact is marked, so nobody pays to have it recorded (castLive.js).
    const rank = new Map(deck.filter(q => q.stop === stopId).map(q => { const s = sourceOf(q, subs); return [q.id, isSample(s) ? -1 : s?.at ?? 0] }))
    const ours = deck.filter(q => q.stop === stopId).sort((a, b) => rank.get(b.id) - rank.get(a.id)).map(({ greeted: _, ...q }, i) => ({ ...q, ...(i === 0 && { greeted: true }), ...(rank.get(q.id) === -1 && { sample: true }) }))
    deck = deck.map(q => (q.stop === stopId ? ours.shift() : q))
  }
  if (STOPS.find(s => s.id === stopId)?.defaultCount && !deck.some(q => q.stop === stopId)) return null
  const steps = makeSteps(deck, grandOn(game))
  const start = startStep(steps, stopId)
  const photos = Object.fromEntries(await Promise.all(teams.map(async t => [t.id, await crewPhoto(pics[t.id])])))
  game.preview.start = start
  game.preview.end = endStep(steps, stopId)
  game.preview.photos = photos
  const live = freshLive(now())
  // The opening, the mailbox and the North Pole have no arrival screen of their own.
  if (steps[start].type !== 'stop') live.arriving = true
  // Past the opening, both teams are already aboard the train.
  if (!opening) live.boarded = Object.fromEntries(teams.map((t, k) => [t.id, { name: t.name, at: now() - 1000 * (teams.length - k), photo: photos[t.id] }]))
  playEarlier(live, deck.filter(q => before.includes(q.stop)), deck, teams, players)
  const doc = { game, players, links, subs, teams, deck, live }
  putPreview(doc)
  await goTo(doc, start)
  setHostKey(code, uid(16)); setRole(code, 'main')
  setNote('ftt:me:' + code, me)
  return code
}

// The stops that were already played when this one begins, so the train rolls in with real
// scores on it. The mailbox and the North Pole need a whole night behind them.
export function playedBefore(stopId) {
  const scored = STOPS.filter(s => s.defaultCount).map(s => s.id)
  if (['mailbox', 'northpole'].includes(stopId)) return scored.filter(id => id !== 'carols')
  const prev = scored[scored.indexOf(stopId) - 1]
  return prev ? [prev] : []
}

// A run starts with the train rolling up to the stop (lib/arrival.js).
export function startStep(steps, stopId) {
  if (stopId === 'express') return 0
  return Math.max(0, steps.findIndex(s => s.stop === stopId))
}
// The last screen of a run. The opening ends with how to play, before the first stop.
export const endStep = (steps, stopId) => (stopId === 'express' ? steps.findIndex(s => s.type === 'stop') - 1 : steps.findLastIndex(s => s.stop === stopId))

// A team's answer, right or wrong.
export function answerFor(q, right) {
  if (q.kind === 'number') return Number(q.answer) + (right ? 0 : Math.max(2, Math.round(q.answer * 0.1)))
  if (q.kind === 'order') return right ? [...q.answer] : [q.answer[0], q.answer[2], q.answer[1], ...q.answer.slice(3)]
  if (q.kind === 'choice' || q.kind === 'clues') return right ? q.answer : q.options.find(o => o.id !== q.answer).id
  return undefined
}
// Who each pretend person votes for: mostly the same person, or 3 to 5 stars for a song.
export const voteFor = (q, i) => (q.kind === 'sing' ? String(3 + ((i + 1) % 3)) : q.options[i % 3 === 0 ? 1 : 0].id)

function playEarlier(live, done, deck, teams, players) {
  const first = done[0]?.stop
  done.forEach((q, n) => {
    live.revealed[q.id] = true
    if (['poll', 'sing'].includes(q.kind)) live.votes[q.id] = Object.fromEntries(players.map((p, i) => [p.id, voteFor(q, i)]))
    else live.answers[q.id] = Object.fromEntries(teams.map((t, k) => [t.id, { value: answerFor(q, k === 0 ? q.stop !== first || done.length < 4 : (n + k) % 2 === 1), locked: true, at: live.at }]))
    if (q.stop !== done[n + 1]?.stop) live.history.push({ stop: q.stop, order: trainOrder(totals(deck, live, teams).sum, teams).map(t => t.id) })
  })
}

// A pretend crew photo: the team's painted characters together in the snow.
async function crewPhoto(pics) {
  try {
    const load = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src })
    const [bg, ...crew] = await Promise.all([`${import.meta.env.BASE_URL}art/stops/letters-1.jpg`, ...pics.slice(0, 4)].map(load))
    const c = document.createElement('canvas'); c.width = 480; c.height = 360
    const x = c.getContext('2d')
    x.drawImage(bg, 0, bg.height * 0.1, bg.height * 0.8 * 4 / 3, bg.height * 0.8, 0, 0, 480, 360)
    crew.forEach((im, i) => { const h = 250, w = h * im.width / im.height; x.drawImage(im, 75 + i * 110 - w / 2, 350 - h, w, h) })
    return c.toDataURL('image/jpeg', 0.8)
  } catch { return null }
}

// The team whose phone is on show, and everyone else.
export const ourTeamOf = data => data.teams.find(t => t.members.includes(data.game.preview.me)) ?? data.teams[0]
export const theOthers = data => data.teams.filter(t => t !== ourTeamOf(data))

// The other teams answer by themselves, so the reveal has someone to score.
export async function pretendAnswer(data, q) {
  if (!q || ['poll', 'sing'].includes(q.kind)) return
  for (const [k, t] of theOthers(data).entries()) {
    if (data.live?.answers?.[q.id]?.[t.id]) continue
    await answer(data.game.code, q.id, t.id, answerFor(q, k % 3 === 0 && q.kind !== 'number' && q.kind !== 'order'))
  }
}
