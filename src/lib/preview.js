// Round previews: a pretend family plays one stop, in this browser only. Nothing here
// is saved to the real village, its scores or its live game.
import { goTo } from './night.js'
import { answer } from './store.js'
import { buildDeck } from './deck.js'
import { makeSteps } from './steps.js'
import { freshLive, uid } from './ops.js'
import { putPreview, now } from './store.js'
import { setHostKey, setRole } from './keys.js'
import { defaultStops } from './challenges.js'
import { loadStudio, studioStatus } from './studio.js'
import { installSongPack } from './songPack.js'
import { songsOf } from './songs.js'
import { mascotsFor } from './mascots.js'

const art = f => `${import.meta.env.BASE_URL}art/mascots/${f}.png`
const FAMILY = [
  ['Grandma Rose', 74, 'gingerbread', 'girl'], ['Grandpa Walter', 77, 'polarbear', 'boy'], ['Aunt Lily', 46, 'sugarplum', 'girl'], ['Uncle Sam', 49, 'nutcracker', 'boy'],
  ['Mom', 41, 'reindeer', 'girl'], ['Dad', 43, 'yeti', 'boy'], ['Ellie', 15, 'penguin', 'girl'], ['Max', 12, 'snowman', 'boy'],
]
const FAVS = [['Home Alone', 'Jingle Bell Rock', 'shortbread'], ['It’s a Wonderful Life', 'Silent Night', 'turkey'], ['Elf', 'Last Christmas', 'gingerbread'], ['The Polar Express', 'Feliz Navidad', 'stuffing'],
  ['Love Actually', 'Santa Baby', 'eggnog'], ['Die Hard', 'Run Rudolph Run', 'ham'], ['Elf', 'All I Want for Christmas Is You', 'candy canes'], ['Home Alone', 'Jingle Bells', 'hot chocolate']]
const LETTERS = ['Don’t forget to leave carrots out for the reindeer!', 'Whoever finds the pickle ornament gets the first present.', 'I’d like a puppy, but I’ll settle for socks.', 'Pass the gravy and nobody gets hurt.']
const TALES = [['I once met Santa at the mall and he sneezed on me', 'I won a gingerbread house contest in grade 4', 'I can ice skate backwards'], ['I’ve never seen Home Alone', 'I fell asleep under the tree one year', 'I can juggle oranges'], ['I knitted a scarf for the dog', 'I got lost in a corn maze', 'I’ve been on a sleigh ride']]
const NUMBERS = [['How many lights are on our tree?', 350], ['How many cookies did we bake last year?', 96], ['How many years have we done Christmas Eve at Grandma’s?', 31]]

export async function makePreview(real, stopId) {
  const code = 'PV' + uid(4).toUpperCase().replace(/[^A-Z0-9]/g, 'X')
  const players = FAMILY.map(([name, age, pic, gender], i) => ({
    id: 'p' + i, token: uid(14), name, age: String(age), birthday: '', phone: '', email: '', gender, role: 'player',
    profile: { photo: art(pic), babyPhoto: art(pic), globePhoto: art(pic), favMovie: FAVS[i][0], favSong: FAVS[i][1], favFood: FAVS[i][2] },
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
    { id: 't1', name: nm('penguin'), members: ['p0', 'p3', 'p4', 'p7'], captain: 'p4' },
    { id: 't2', name: nm('reindeer'), members: ['p1', 'p2', 'p5', 'p6'], captain: 'p5' },
  ]
  const opening = stopId === 'express'
  const stops = Object.fromEntries(Object.entries(defaultStops()).map(([id, st]) => [id, { ...st, on: opening ? id === 'letters' : id === stopId }]))
  const settings = { ...real.game.settings, stops, helperControls: true }
  // Carol-oke: songs set up on this laptop if there are any, otherwise our Jingle Bells demo.
  let studioCode = real.game.code
  if (stopId === 'carols') {
    const mine = []
    for (const s of songsOf(real.game.settings)) if (studioStatus(await loadStudio(real.game.code, s.title)).ready) mine.push({ ...s, studio: true })
    if (mine.length) settings.songs = mine
    else {
      const blob = await (await fetch(`${import.meta.env.BASE_URL}demo/jingle-bells-demo.zip`)).blob()
      await installSongPack(code, [new File([blob], 'jingle-bells-demo.zip')])
      settings.songs = [{ title: 'Jingle Bells (demo)', artist: 'Made for the game', link: '', pause: '', studio: true }, { title: 'Jingle Bells (demo)', artist: '', link: '', pause: '', studio: true }]
      studioCode = code
    }
  }
  const game = { ...real.game, code, createdAt: now(), settings, studioCode, preview: { of: real.game.code, stop: stopId } }
  const deck = buildDeck({ game, players, subs, teams }, 7)
  const steps = makeSteps(deck)
  const step = opening ? 1 : Math.max(0, steps.findIndex(s => s.stop === stopId))
  const live = freshLive(now())
  // Past the opening, both teams are already aboard the train.
  if (!opening) live.boarded = { t1: { name: teams[0].name, at: now() - 2000 }, t2: { name: teams[1].name, at: now() - 1000 } }
  const doc = { game, players, links: [], subs, teams, deck, live }
  putPreview(doc)
  await goTo(doc, step)
  setHostKey(code, uid(16)); setRole(code, 'main')
  try { localStorage.setItem('ftt:me:' + code, 'p7') } catch { /* private mode */ }
  return code
}

// The other team answers by itself, so the reveal has someone to score.
export async function pretendAnswer(data, q) {
  if (!q || data.live?.answers?.[q.id]?.t2) return
  let v
  if (q.kind === 'choice' || q.kind === 'clues') v = q.answer
  else if (q.kind === 'number') v = Number(q.answer) + 7
  else if (q.kind === 'order') v = [...q.answer].reverse()
  if (v !== undefined) await answer(data.game.code, q.id, 't2', v)
}
