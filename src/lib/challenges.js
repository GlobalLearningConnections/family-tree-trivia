// Every village stop. `asks` says what players send in for it (null = the game builds it).
export const STOPS = [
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
    id: 'trim', name: 'Trim the Perfect Tree', place: 'The Magical Christmas Tree Forest', art: 'farm',
    kind: 'order', type: 'Put in Order', defaultCount: 3,
    what: 'Put four things in order. Then the trees glide into line, spin and show the answer on big ornaments.',
    asks: null,
  },
  {
    id: 'tales', name: 'Tall Tales at the Market', place: 'Market Stalls', art: 'shops',
    kind: 'tale', type: 'True or Tall Tale', defaultCount: 3,
    what: 'Three stories about one person. Two are true, one is a tall tale. Find the fib.',
    asks: 'tale',
  },
  {
    id: 'jar', name: 'The Great Candy Jar', place: 'The Sweet Shop', art: 'pink',
    kind: 'number', type: 'Closest Number', defaultCount: 3,
    what: 'Guess the number like guessing the candy jar. Closest team wins, exact gets a bonus.',
    asks: 'number',
  },
  {
    id: 'portraits', name: 'The Lost Portraits', place: 'The Old Photo Studio', art: 'green',
    kind: 'who', type: 'Baby Pictures', defaultCount: 3,
    what: 'A baby photo appears. Match the baby to the grown-up.',
    asks: 'babyPhoto',
  },
  {
    id: 'recipe', name: 'Recipe for a Relative', place: 'The Gingerbread Bakery', art: 'ginger',
    kind: 'clues', type: 'Clue by clue Guess Who', defaultCount: 2,
    what: 'The baker reads a secret recipe one ingredient at a time. Guess early for more points.',
    asks: 'recipe',
  },
  {
    id: 'globe', name: 'Snow Globe Memories', place: 'The Toy Shop window', art: 'lamp',
    kind: 'photo', type: 'Zoomed-in Photo', defaultCount: 2,
    what: 'A family photo starts zoomed way in and slowly zooms out. Name the moment first.',
    asks: 'memory',
  },
  {
    id: 'carols', name: 'Whose Favourite?', place: "Carolers' Corner", art: 'square',
    kind: 'who', type: 'Whose Favourite?', defaultCount: 3,
    what: 'A favourite song, movie or food appears. Pick whose favourite it is.',
    asks: 'favourites',
  },
  {
    id: 'likely', name: 'Most Likely To', place: 'The Reindeer Stables', art: 'gate',
    kind: 'poll', type: 'Family Poll', defaultCount: 3,
    what: 'Everyone votes who is most likely to... Teams score by guessing what the family picked.',
    asks: null,
  },
  {
    id: 'ice', name: 'Thin Ice', place: 'The Frozen Pond', art: 'bridge',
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
    what: 'Every team posts its Memory Scroll. The mailbox counts them up and drops the Golden Key to the winners.',
  },
  {
    id: 'northpole', name: 'Welcome to the North Pole', place: 'The whole village', art: 'moon',
    kind: 'awards', scored: false,
    what: 'The village becomes the North Pole, and presents are opened one at a time to reveal the winners and prizes.',
  },
]

export const RELATIONS = [
  { id: 'married', label: 'married to', mutual: true },
  { id: 'engaged', label: 'engaged to', mutual: true },
  { id: 'dating', label: 'dating', mutual: true },
  { id: 'sibling', label: 'sibling of', mutual: true },
  { id: 'parent', label: 'parent of', mutual: false },
]

// Ready-made team names, each with its own painted picture in public/art/teams/.
export const TEAM_NAMES = ['The Snow Angels', 'The Jingle Bells', 'The Gingerbread Crew', 'The Reindeer', 'The Snowballs', 'The Mistletoe', 'The Nutcrackers', 'The Candy Canes', 'The Sugarplums', 'The Hot Cocoas', 'The North Stars', 'The Sleigh Riders']

const TEAM_ART = [
  [/snow ?angel|angel/, 'snow-angels'], [/bell/, 'jingle-bells'], [/gingerbread|cookie/, 'gingerbread'],
  [/reindeer|rudolph|antler/, 'reindeer'], [/snowball|snowman|snowflake/, 'snowballs'], [/mistletoe|holly/, 'mistletoe'],
  [/nutcracker|soldier/, 'nutcrackers'], [/candy ?cane/, 'candy-canes'], [/sugar ?plum|sweet|candy/, 'sugarplums'],
  [/cocoa|chocolate|marshmallow/, 'hot-cocoa'], [/star/, 'north-stars'], [/sleigh|sled/, 'sleigh-riders'],
]
// The painted picture for a team name; a name someone typed themselves gets the wreath.
export function teamArt(name) {
  const n = (name ?? '').toLowerCase()
  const hit = TEAM_ART.find(([re]) => re.test(n))
  return `${import.meta.env.BASE_URL}art/teams/${hit ? hit[1] : 'christmas'}.jpg`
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
