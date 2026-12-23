import { MASCOTS, mascotOf, mascotArt } from './mascots.js'
// Every village stop. `asks` says what players send in for it (null = the game builds it).
// `out: true` takes a stop out of the whole game: setup, questions, train route and
// run-throughs. Delete that word to bring it back, with its saved settings as they were.
const ALL_STOPS = [
  {
    id: 'express', name: 'The Christmas Eve Express', place: 'Village Train Station', art: 'street',
    kind: 'opening', scored: false,
    what: 'The train pulls in, the how-to-play demo runs and teams are revealed. Between stops, round winners ride up front as the Conductor and last place rides the Caboose.',
  },
  {
    id: 'letters', name: 'Unsigned Letters', place: 'The Post Office', art: 'awning',
    kind: 'who', type: 'Who Said It?', defaultCount: 3,
    what: 'Letters to the North Pole arrived without names. Read the letter and pick who wrote it.',
    asks: 'letter',
  },
  {
    id: 'lightup', name: 'Light Up the Town Tree', place: 'Town Square', art: 'tree',
    kind: 'quick', type: 'Quick-fire', defaultCount: 8,
    what: 'Fast questions, 10 seconds each. Every right answer lights a strand of the tree in your team colour.',
    asks: null,
  },
  {
    id: 'trim', name: 'The Perfect Tree', place: 'The Magical Christmas Tree Forest', art: 'farm',
    kind: 'order', type: 'Put in Order', defaultCount: 3,
    what: 'Put the names in order, from the oldest to the youngest or the tallest to the shortest. Then watch the trees glide into place and show you the answer!',
    asks: null,
  },
  {
    id: 'tales', name: 'Yule Never Believe It', place: 'Market Stalls', art: 'shops',
    kind: 'tale', type: 'True or Fib', defaultCount: 3,
    what: 'Three stories about one person. Two are true, and one is a fib you won’t believe. Find the fib.',
    asks: 'tale',
  },
  {
    id: 'jar', name: 'Peppermint Predictions', place: 'The Sweet Shop', art: 'pink',
    kind: 'number', type: 'Closest Number', defaultCount: 3,
    what: 'Predict the number, like guessing how many sweets are in the jar. Closest team wins, exact gets a bonus.',
    asks: 'number',
  },
  {
    id: 'portraits', name: 'Baby, It’s Cold Outside', place: 'The Old Photo Studio', art: 'green',
    kind: 'who', type: 'Baby Pictures', defaultCount: 3,
    what: 'A baby photo appears. Match the baby to the grown-up.',
    asks: 'babyPhoto',
  },
  {
    id: 'globe', name: 'Snow Globe Memories', place: 'The Toy Shop window', art: 'lamp',
    kind: 'clues', type: 'Who’s in the Snow Globe?', defaultCount: 2,
    what: 'A photo of one family member is hidden in a swirling snow globe. The snow slowly clears. Tap the right name: the sooner you’re right, the more points.',
    asks: 'globePhoto',
  },
  {
    id: 'carols', name: 'Cardinal Carol-oke', place: "Carolers' Corner", art: 'square',
    kind: 'sing', type: 'Cardinal Carol-oke', defaultCount: 1,
    what: 'Each team gets a song. Sing along with the words on the TV, and when the singer drops out, your team keeps singing! Everyone else rates you 1 to 5 stars.',
  },
  {
    id: 'likely', out: true, name: 'Most Likely To', place: 'The Reindeer Stables', art: 'gate',
    kind: 'poll', type: 'Family Poll', defaultCount: 3,
    what: 'Everyone votes who is most likely to... Teams score by guessing what the family picked.',
    asks: null,
  },
  {
    id: 'ice', out: true, name: 'Thin Ice', place: 'The Frozen Pond', art: 'bridge',
    kind: 'mixed', type: 'Double points', defaultCount: 4,
    what: 'The juiciest questions for double points. Wrong answers never cost points.',
    asks: null,
  },
  {
    id: 'snowball', name: 'The Midnight Snowball', place: 'The Clock Tower', art: 'clock',
    kind: 'final', type: 'Final question with a bet', defaultCount: 1,
    what: 'The clock strikes twelve. One last question, and teams can bet up to 5 points.',
    asks: null,
  },
  {
    id: 'mailbox', name: 'The Enchanted Mailbox', place: 'The Village Gate', art: 'gate',
    kind: 'finale', scored: false,
    what: 'Every team adds up its own points, then drops its scroll in the mailbox. Pip decides who saved Christmas.',
  },
  {
    id: 'northpole', name: 'Welcome to the North Pole', place: 'The whole village', art: 'moon',
    kind: 'awards', scored: false,
    what: 'The village becomes the North Pole, then it’s time for Santa’s Awards, where each character says who won their game.',
  },
]

export const STOPS = ALL_STOPS.filter(s => !s.out)
export const inGame = id => STOPS.some(s => s.id === id)

export const RELATIONS = [
  { id: 'married', label: 'married to', mutual: true },
  { id: 'engaged', label: 'engaged to', mutual: true },
  { id: 'dating', label: 'dating', mutual: true },
  { id: 'sibling', label: 'sibling of', mutual: true },
  { id: 'parent', label: 'parent of', mutual: false },
]

// Ready-made team names, each with its own painted mascot.
export const TEAM_NAMES = MASCOTS.map(m => m.name)

// The mascot picture for a team, or for a team name. A crew can pick a mascot and still type
// their own name. A typed name without a mascot gets the wreath.
export const teamMascot = (team, game) => MASCOTS.find(m => m.id === team?.mascot) ?? mascotOf(typeof team === 'string' ? team : team?.name, game)
export function teamArt(team, game) {
  const m = teamMascot(team, game)
  return m ? mascotArt(m) : `${import.meta.env.BASE_URL}art/teams/wreath.svg`
}

export const LIKELY_PROMPTS = [
  'burn the Christmas dinner',
  'open a present early',
  'fall asleep first on Christmas Eve',
  'still be wrapping gifts at midnight',
  'start singing carols in November',
  'cry at a Christmas movie',
]

export function defaultStops() {
  return Object.fromEntries(STOPS.map(s => [s.id, { on: true, count: s.defaultCount ?? 0 }]))
}
