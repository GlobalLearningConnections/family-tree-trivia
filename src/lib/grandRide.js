// The grand train ride that opens the night (scenes/GrandRide.jsx). It fills the "how to play"
// screen, in this order:
//   depart   Orion takes the front seat, and the train pulls out of the station
//   tour     past every shop in the village, with everybody waving
//   gates    the locked gates of the North Pole. Then it turns cold, and somebody says hello
//   welcome  Father Christmas greets everyone by name while a feather pen writes them in gold
//   ready    he asks if they're ready, and a golden play button waits for the host
//   rules    he explains the game (live.rulesAt says when the button was pressed)
//   leave    he's gone on the snow, and Orion brings the train back round
// Then the TV goes to the village map by itself. Every part counts from live.at or
// live.rulesAt, so a refresh carries on. settings.grandRide switched off gives Orion's story.
import { setLive, now } from './store.js'
import { current, goTo } from './night.js'
import { joeName } from './joe.js'
import { isAway } from './family.js'
import { isGM } from './teams.js'

export const rideOn = game => game?.settings?.grandRide !== false && !game?.preview
export const isRide = data => !!data?.live && rideOn(data.game) && current(data).step.type === 'intro'

const voice = name => `${import.meta.env.BASE_URL}voice/ride/ride-${name}.mp3`
// What Father Christmas says, and how long each takes (ms).
export const FATHER = {
  hello: { text: 'Hello… there.', src: voice('hello'), ms: 2300 },
  reveal: { text: 'Ha! Did I frighten you? Forgive an old winter soul his entrance. I am Father Christmas. And tonight, my dears, every one of your names is written here, on my oldest scroll.', src: voice('reveal'), ms: 14000 },
  welcome: { text: 'Welcome, one and all. Every last one of you.', src: voice('welcome'), ms: 4100 },
  ready: { text: 'Now then. Are you ready… to hear the rules?', src: voice('ready'), ms: 3700 },
}

// ---- Times (ms from live.at) ----
export const BOARD_AT = 7000 // Orion has said "All aboard" and climbs into the cab
export const PULL_AT = 9000
export const TOUR_AT = 13500
export const TOUR_MS = 38000
export const GATES_AT = TOUR_AT + TOUR_MS
export const COLD_AT = GATES_AT + 11600 // the lanterns dim and the wind gets up
export const HELLO_AT = COLD_AT + 3200
export const GUST_AT = HELLO_AT + 3800 // he comes in on the snow
export const REVEAL_AT = GUST_AT + 1800
export const NAMES_AT = REVEAL_AT + 14600

// ---- Everybody's names ----
// The people who are here, then the ones the family remembers. `say` is how he says it
// (joeName), and `write` is what goes on the scroll. settings.scroll can change both without
// touching anybody's profile: { first: [ids to welcome first], names: { id: 'Grandma Rose' } }.
export function scrollNames(players = [], { first = [], names = {} } = {}) {
  const place = p => (first.includes(p.id) ? first.indexOf(p.id) : first.length)
  const all = players.filter(p => p.name?.trim()).map(p => (names[p.id]?.trim() ? { ...p, name: names[p.id].trim(), joeName: names[p.id].trim() } : p)).sort((a, b) => place(a) - place(b))
  const here = all.filter(p => !p.memorial && !isAway(p)), said = here.map(joeName)
  // Two people with the same first name each get their whole name.
  const say = (p, i) => (said.filter(s => s === said[i]).length > 1 && !p.joeName?.trim() ? p.name.trim() : said[i])
  return {
    here: here.map((p, i) => ({ id: p.id, write: p.name.trim(), say: say(p, i), host: isGM(p) })),
    memory: all.filter(p => p.memorial).map(p => ({ id: p.id, write: p.name.trim(), say: joeName(p) })),
  }
}
const list = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')}, and ${a.at(-1)}`)
const LEADS = ['Welcome,', 'And welcome,', 'Come in from the cold,', 'Merry Christmas,', 'How good to see you,', 'And welcome,', 'Come in, come in,']
const GROUP = 6
// What he says, a few names at a time, so one changed name only changes one recording.
export function nameLines({ players, game }) {
  const { here, memory } = scrollNames(players, game?.settings?.scroll)
  const lines = []
  for (let i = 0; i < here.length; i += GROUP) {
    const names = here.slice(i, i + GROUP), lead = LEADS[(i / GROUP) % LEADS.length]
    lines.push({ names, lead, text: `[warmly, delighted] ${lead} ${list(names.map(n => n.say))}.` })
  }
  if (memory.length) lines.push({ names: memory, memory: true, lead: 'And in loving memory,', text: `[softly, tenderly] And in loving memory... ${list(memory.map(n => n.say))}. [warmly] Here with us tonight, as always.` })
  return lines.map(l => ({ ...l, seconds: paceOf(l) }))
}
const weight = s => 0.5 + s.length * 0.07
const leadOf = l => (l.memory ? 2.4 : 0.4 + l.lead.length * 0.05)
const tailOf = l => (l.memory ? 3.2 : 0.4)
// About how long a line takes, on the slow side.
const paceOf = l => leadOf(l) + l.names.reduce((s, n) => s + weight(n.say), 0) + tailOf(l)

// When he says each name, in seconds. `seconds` is how long the recording really is, and
// `pauses` where it goes quiet: he takes a breath before a name, so each name moves to the
// end of a pause that's close by.
export function nameTimes(line, seconds = line.seconds, pauses = []) {
  const k = seconds / paceOf(line)
  let t = leadOf(line) * k, last = -1
  return line.names.map(n => {
    const near = pauses.filter(p => p > last + 0.25 && Math.abs(p - t) < 0.5).sort((a, b) => Math.abs(a - t) - Math.abs(b - t))[0]
    const at = near ?? Math.max(t, last + 0.3)
    last = at
    t = at + weight(n.say) * k
    return at
  })
}
// Where each quiet gap in a recording ends, in seconds.
export function pausesIn(samples, rate) {
  const n = Math.round(rate * 0.02), ends = []
  let top = 0, quiet = 0
  const loud = []
  for (let i = 0; i + n <= samples.length; i += n) {
    let s = 0
    for (let j = i; j < i + n; j++) s += samples[j] * samples[j]
    loud.push(Math.sqrt(s / n))
    top = Math.max(top, loud.at(-1))
  }
  loud.forEach((v, i) => {
    if (v < top * 0.06) { quiet++; return }
    if (quiet >= 4) ends.push(i * 0.02)
    quiet = 0
  })
  return ends
}

const GAP_MS = 500
// How the names are really going. The TV writes live.roll when he starts on them, with how
// long each recording is, so every screen and the host's phone know where he is. Until then
// it's a guess. Without recordings he says one welcome for everyone, and then the pen writes.
export function rollOf(data) {
  const { roll, at } = data.live, lines = nameLines(data)
  const s = roll?.s?.length === lines.length ? roll.s : lines.map(l => l.seconds)
  let t = (roll?.at ?? at + NAMES_AT + FATHER.welcome.ms + GAP_MS)
  const starts = s.map(sec => { const from = t; t += sec * 1000 + GAP_MS; return from })
  return { lines, starts, seconds: s, ends: t, set: !!roll }
}
// `lengths`: how long each recording is, in seconds, or null where there isn't one.
export function startRoll(data, lengths) {
  const any = lengths.some(Boolean)
  return setLive(data.game.code, { roll: { at: data.live.at + NAMES_AT + (any ? 0 : FATHER.welcome.ms + GAP_MS), s: nameLines(data).map((l, i) => Math.round((lengths[i] ?? l.seconds) * 100) / 100) } })
}
export const readyAt = data => rollOf(data).ends

// ---- The rules ----
// One recording. Each line has its words and the second each word is said (as in lib/story.js).
export const RULES = {
  who: 'father', src: voice('rules'), ends: 61, lead: 700, keepsTime: true,
  lines: [
    ['Then lean in close.', [0.0, 0.3, 0.6, 0.9]],
    ['This village runs on memories.', [2.1, 2.4, 2.8, 3.3, 3.6]],
    ['Your memories.', [5.0, 5.2]],
    ['But tonight a fog has rolled in,', [6.5, 6.7, 7.1, 7.5, 7.8, 8.1, 8.4]],
    ['and they have begun to fade.', [8.7, 9.1, 9.3, 9.4, 9.7, 10.0]],
    ['Only you can bring them back.', [11.1, 11.4, 11.8, 12.1, 12.3, 12.6]],
    ['So, the rules.', [13.5, 14.1, 14.3]],
    ['At every stop, a friend of mine', [16.0, 16.2, 16.6, 16.9, 17.4, 17.6, 17.8]],
    ['will ask about your own family.', [18.1, 18.2, 18.5, 18.8, 19.1, 19.3]],
    ['Anyone on your team can answer,', [20.4, 20.6, 20.9, 21.0, 21.3, 21.5]],
    ['on their own phone.', [21.9, 22.3, 22.5, 22.7]],
    ['Tap Lock in when you all agree.', [23.8, 24.0, 24.3, 24.6, 24.8, 25.0, 25.2]],
    ['And locked… is locked.', [26.1, 26.3, 26.6, 27.2]],
    ['Every right answer writes a glowing line', [28.1, 28.6, 28.9, 29.3, 29.6, 29.8, 30.1]],
    ['on your team’s Memory Scroll.', [30.5, 30.7, 30.9, 31.3, 31.6]],
    ['If a question is about you,', [32.6, 32.7, 32.8, 33.0, 33.3, 33.6]],
    ['your phone falls asleep.', [34.3, 34.5, 34.8, 35.2]],
    ['So not a peep.', [36.3, 36.3, 36.6, 36.8]],
    ['The leaders ride up front, as the Conductors.', [37.6, 37.8, 38.1, 38.5, 38.7, 39.1, 39.5, 39.7]],
    ['And last place? The caboose.', [40.7, 40.9, 41.1, 42.0, 42.1]],
    ['Win a round, and your team', [43.2, 43.4, 43.5, 43.8, 44.2, 44.5]],
    ['chooses where the train goes next.', [44.8, 45.1, 45.4, 45.6, 45.9, 46.2]],
    ['And at midnight, the finest memory keepers of all', [47.2, 47.3, 47.5, 48.4, 48.6, 49.2, 49.6, 50.1, 50.2]],
    ['will win the Golden Key,', [50.5, 50.9, 51.2, 51.4, 51.9]],
    ['and open these very gates.', [52.4, 52.9, 53.3, 53.7, 54.1]],
    ['Now, I must fly.', [54.6, 55.9, 56.1, 56.2]],
    ['Safe travels, my dears.', [57.4, 57.4, 58.0, 58.0]],
    ['Orion! Bring round the train!', [59.1, 59.8, 60.0, 60.3, 60.4]],  ].map(([text, times]) => ({ text, words: text.split(' '), times })),
}
export const LEAVE_AT = 62500 // ms after the button: he goes
export const TRAIN_AT = LEAVE_AT + 1800 // and Orion brings the train round
export const RIDE_DONE = TRAIN_AT + 6200

// Which part of the ride is on now, and how far into it (ms).
export function rideAt(data, at = now()) {
  const { live } = data
  if (live.rulesAt) {
    const r = at - live.rulesAt
    return r < LEAVE_AT ? { part: 'rules', t: r } : { part: 'leave', t: r - LEAVE_AT, done: r >= RIDE_DONE }
  }
  const t = at - live.at, asks = readyAt(data)
  if (t < TOUR_AT) return { part: 'depart', t }
  if (t < GATES_AT) return { part: 'tour', t: t - TOUR_AT }
  if (t < GUST_AT) return { part: 'gates', t: t - GATES_AT, cold: t >= COLD_AT }
  return at < asks ? { part: 'welcome', t: t - GUST_AT } : { part: 'ready', t: at - asks }
}
export const startRules = data => (data.live.rulesAt ? null : setLive(data.game.code, { rulesAt: now() }))
// The host's Next: on to the rules first, and only then to the village.
export const rideNext = data => (isRide(data) && !data.live.rulesAt ? startRules(data) : goTo(data, data.live.step + 1))
