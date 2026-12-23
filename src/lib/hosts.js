// The characters who host the village stops. Change a name here and it changes
// everywhere: on the TV, in the speech bubbles and on the voice button.
export const HOSTS = {
  tales: { name: 'Barnaby Bellweather', short: 'Barnaby' },
  jar: { name: 'Miss Peppermint Puff', short: 'Miss Puff' },
  portraits: { name: 'Monsieur Flashbulb', short: 'Flashbulb' },
  globe: { name: 'Tilly Tinker', short: 'Tilly' },
  carols: { name: 'Maestro Figgy', short: 'Figgy' },
  express: { name: 'Conductor Orion', short: 'Orion' },
  letters: { name: 'Postmaster Hoot', short: 'Hoot' },
  lightup: { name: 'Wick the lamplighter', short: 'Wick' },
  trim: { name: 'Bristle the tree keeper', short: 'Bristle' },
  snowball: { name: 'Flip and Flop', short: 'Flip and Flop' },
  mailbox: { name: 'Pip the elf', short: 'Pip' },
}

// What a stop's character says before its first question: [who, line], in turn. The other
// characters say hello in their own boxes on the TV.
export const HELLO = {
  letters: [['letters', 'Hoo-hoo! A letter with no name on it. Now, who could have written this?']],
  lightup: [['lightup', 'Gather round, my friends. Every right answer lights another little flame.']],
  trim: [['trim', 'Welcome to my forest! I trimmed every tree myself, with my own two teeth. Now, who is the oldest, and who is the youngest?']],
  snowball: [['flip', 'Flop. Snowball report.'], ['flop', 'Twelve ready, Flip. I sat on the other two.'], ['flip', 'Outstanding. Nobody panic. One last question.']],
}
// A letter from someone we're remembering is opened gently, by Father Christmas.
export const helloOf = q => (q.first && !(q.stop === 'letters' && q.remembering) ? HELLO[q.stop] ?? [] : [])

// Bristle's question, before he reads out the names.
export const TREE_ASK = 'Put these people in order, with the oldest at the top.'

// Pip keeps the Enchanted Mailbox, and lets the winners into the North Pole.
export const PIP_MAIL = 'Post your scrolls, dear friends. If you remembered well, the North Pole will open.'
export const PIP_KEY = 'The key fits. The gates of the North Pole are open.'

// Conductor Orion, while everybody finds a seat and joins the game (lib/opening.js).
export const ORION = {
  mirror: 'Welcome aboard, dear host. Put your computer up on the television, then press play.',
  gather: 'Gather round, everyone, gather round. Find a seat. Any seat. Not that one, that one is mine.',
  snowmen: 'What do snowmen eat for breakfast? Snowflakes. I will wait.',
  snack: 'I have waited four hundred years for this train to leave. I can wait for one more trip to the snack table.',
  elves: 'What do elves learn first at school? The elf-abet.',
  join: 'Settle in now, we are ready. If you have a phone, point its camera at the code, and follow along.',
  aboard: 'Splendid work, crew. You are aboard.',
}

// Silly Goose, when somebody shouts out an answer (lib/goose.js). The first is said the first
// time, and so on. The last is for when there's no other question to swap in.
export const GOOSE = [
  "Oh, silly goose! Let's start a new question.",
  "Oh, my feathers. Somebody let the secret out, you silly goose! Let's start a new question.",
  "Tut, tut, tut. No shouting out the answers, silly goose! Let's start a new question.",
]
export const GOOSE_SKIP = "Oh, silly goose! We'll skip that one. On we go."

// Miss Puff's lines for Peppermint Predictions. She teases the guesses and the jar,
// never the person, and a question about someone we're remembering gets a gentle line.
export const SNEAK = [
  'One for the jar… and one for me!',
  'Ooh, I do love a good guess!',
  'Take your time, dears. I am definitely not eating the evidence.',
  'Shh! Nobody tell the jar I had one.',
]
const pick = (list, n) => list[Math.abs(n) % list.length]
export const PUFF_OPEN = 'Welcome to my sweet shop, dears! Time for Peppermint Predictions!'
export const PUFF_GASP = 'Ooh! A team has locked in! How exciting!'
export const puffDuring = (q, i) => pick(SNEAK, i)
export function puffReveal(q, winners, guessed = true) {
  if (q.remembering) return `Sweet memories of ${q.remembering.join(' and ')}. The answer is ${q.answer}.`
  if (!winners.length) return guessed ? `It's ${q.answer}! Oh my stars, what wild guesses!` : `It's ${q.answer}! Every last sweet counted!`
  return `It's ${q.answer}! Sweets for ${winners.join(' and ')}!`
}

// Monsieur Flashbulb's lines for Baby, It's Cold Outside. Every baby is magnificent,
// and a portrait of someone we're remembering gets a gentle line and no flash.
export const POSE = [
  'Hold still, little one… say “cheese”!',
  'Oh, look at this little face! Simply magnificent!',
  'Under the cloth I go… who could it be?',
  'Such cheeks! Such drama! I adore it!',
]
export const BABY_ASK = 'Now, who is this adorable baby?'
export const flashOpen = () => `Welcome to the Old Photo Studio! ${BABY_ASK}`
export const flashDuring = (q, i) => pick(POSE, i)
export function flashReveal(q, name) {
  if (q.remembering) return `Ah… ${name}. A treasured portrait, kept with love.`
  return `It is ${name}! Magnificent!`
}

// Tilly Tinker's lines for Snow Globe Memories. She's a very excited little toymaker;
// someone we're remembering gets a gentle line.
export const PEER = [
  'Is that a nose? Or a snowflake? Get closer!',
  'The snow is settling! Can you see who it is?',
]
export const GLOBE_ASK = 'Somebody you love is hiding inside my snow globe! Can you see who it is?'
export const tillyOpen = () => 'Come in, come in! Somebody you love is hiding inside my snow globe!'
export const tillyDuring = (q, stage) => PEER[stage > 1 ? 1 : 0]
export function tillyReveal(q, name) {
  if (q.remembering) return `Ah… it’s ${name}. A memory we keep safe, right here in the globe.`
  return `Look! It’s ${name}!`
}

// Maestro Figgy's lines for Cardinal Carol-oke. He conducts every song with great
// drama; his jokes are about the singing, and always cheer the team on.
export const CHEER = [
  'Bravo! Now, audience… how many stars?',
  'Everyone else: rate them 1 to 5 stars on your phone!',
  'My baton is trembling! Stars, please!',
]
export const figgyOpen = (q, teamName) => `♪ Ahem! ${teamName}, your song is “${q.song.title}”! Music, please… ♪`
export const figgyYourTurn = teamName => `♪ Now YOU, ${teamName}! Sing the next line! ♪`
export const figgyDuring = (q, i) => CHEER[i % CHEER.length]
export function figgyReveal(points) {
  if (points >= 5) return '♪ BRAVISSIMO! Five stars! I may weep! ♪'
  if (points >= 4) return '♪ Magnifico! What a choir! ♪'
  if (points >= 3) return '♪ Lovely! The village is humming along! ♪'
  return '♪ Ah, a brave and bold performance! Bravo for trying! ♪'
}
