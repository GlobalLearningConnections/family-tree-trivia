// The train rolling up to a stop: it rides through the village, pulls in, the stop's own
// character says welcome, and everyone walks in while they explain the round.
// Times are in ms from the start of the screen, and match scenes/rollup.css.
//
// The run-throughs on each stop's page always play it. So does game night, unless
// settings.trainArrives is switched off: then the round starts with the shorter arrival.
import { HELLO, PUFF_OPEN, PIP_MAIL, PIP_KEY, figgyReveal, flashOpen, tillyOpen } from './hosts.js'
import { ROLL_OPEN, timeline } from './pace.js'
import { ARRIVE_MS } from './sweetShop.js'

export const RIDE_MS = 6000 // the train crossing the village
export const HELLO_MS = 2600 // after pulling in, before the character speaks
const RULES_FROM = 1000 // a moment to start, before the words

export const trainArrives = game => !!game?.preview?.arrive || game?.settings?.trainArrives !== false
// A game that started without it keeps the short arrivals to the end: its characters say
// their hello at the first question instead, and mustn't say it twice.
export const rollsUp = ({ game, deck }) => trainArrives(game) && !deck?.some(q => q.first)

// What each character says as the train pulls in: lines already recorded in their voice.
export const WELCOME = {
  express: [['express', ROLL_OPEN]],
  letters: HELLO.letters, lightup: HELLO.lightup, trim: HELLO.trim, snowball: HELLO.snowball,
  tales: [['tales', 'Oyez, oyez! Gather round, good villagers!']],
  jar: [['jar', PUFF_OPEN]],
  portraits: [['portraits', flashOpen()]],
  globe: [['globe', tillyOpen()]],
  carols: [['carols', figgyReveal(3)]],
  mailbox: [['pip', PIP_MAIL]],
  northpole: [['pip', PIP_KEY]],
}

// How long each character's recording of the rules takes (RULES in hosts.js).
const RULES_MS = { letters: 7500, lightup: 12000, trim: 9200, tales: 10700, jar: 11300, portraits: 8000, globe: 9700, carols: 9200, snowball: 9200 }

export const welcomeTimes = id => timeline(WELCOME[id].map(([, line]) => line), RIDE_MS + HELLO_MS)
// Everyone waits for the character to finish: their recordings can run a little longer than
// sayMs expects, and a slow connection starts them late. Walking in would cut them off.
export const FINISH_MS = 1300
// When everyone walks in, and when the round is ready to begin.
export const insideAt = id => welcomeTimes(id).end + FINISH_MS
export const readyAt = id => insideAt(id) + (id === 'jar' ? ARRIVE_MS : RULES_MS[id] ? RULES_FROM + RULES_MS[id] : 0)

// Where the train is up to: 'ride', 'hello' or 'inside'.
export const arrivalPart = (id, t) => (t < RIDE_MS ? 'ride' : t < insideAt(id) ? 'hello' : 'inside')
