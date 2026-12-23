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
  trim: [['trim', 'Welcome, welcome to my forest! I trimmed every tree myself, with my own two teeth. Now, let us see if you can put this family in order.']],
  snowball: [['flip', 'Flop. Snowball report.'], ['flop', 'Twelve ready, Flip. I sat on the other two.'], ['flip', 'Outstanding. Nobody panic. One last question.']],
}
// A letter from someone we're remembering has no jolly hello.
export const helloOf = q => (q.first && !(q.stop === 'letters' && q.remembering) ? HELLO[q.stop] ?? [] : [])

// How each round works, said by its own character as everyone walks in: [who, line], in turn.
export const RULES = {
  letters: [['letters', 'Every letter in my post office has lost its name. I will read each one out loud, and you pick who wrote it.']],
  lightup: [['lightup', "I will tell you something about this family. Is it true, or is it false? Be quick, you have only ten seconds. Every right answer lights up the tree in your team's colour."]],
  trim: [['trim', 'I will give you a few names. Put them in order, exactly the way I ask. Then my trees will glide into place, and show you the answer.']],
  tales: [['tales', 'I shall tell you three stories about one person. Two of them are true, and one is a great big fib. Listen closely, and find the fib!']],
  jar: [['jar', 'I will ask you a question, and you guess the number, like the sweets in my jar. The closest team wins. Guess it exactly, and you earn a bonus.']],
  portraits: [['portraits', 'I will show you a baby photo. Look closely at that little face, then tell me which grown-up it is today!']],
  globe: [['globe', 'The snow in my globe clears very slowly. When you know who is inside, tap their name! The sooner you get it right, the more points you win!']],
  carols: [['carols', 'Each team gets a song. Sing along with the words on the screen, and when the singer stops, you keep going! Everybody else gives you one to five stars.']],
  snowball: [['flip', 'Listen up. Midnight. One question. Every team may bet up to five points. Get it right, you win them. Get it wrong, you lose them.']],
}
// Every character says this before their answer, except Figgy, whose answer is the stars.
export const ANSWER = 'And the answer is...'
export const TOWN_TRUE = 'It is true.', TOWN_FALSE = 'It is false.'
export const TREE_TOP = 'From the top.'

// The plain questions, which never change.
export const LETTER_ASK = 'Who wrote this letter?'
export const LETTER_ASK_MEMORY = 'Who always used to say this?'
export const TOWN_ASK = 'True, or false?'
export const PUFF_ASK = 'Make your best guess, dears. The closest team wins.'
export const FLIP_ASK = 'The final question is on the board. Lock in your number.'

// Bristle's question, before he reads out the names.
export const TREE_ASK = 'Put these people in order, with the oldest at the top.'
export const TREE_ASK_HEIGHT = 'Put these people in order, with the tallest at the top. And nobody stand up.'

// Pip keeps the Enchanted Mailbox, and lets the winners into the North Pole.
export const PIP_MAIL = 'Post your scrolls, dear friends. If you remembered well, the North Pole will open.'
// He thinks very hard about who won, then calls everybody in (scenes/Verdict.jsx).
export const PIP_THINK = [
  'Every scroll is in. Quiet please, everyone. This is my serious face.',
  'Hmm. Yes. Hmm. Oh, this one smells of gingerbread.',
  'I have counted on my fingers. I have counted on my toes. I had to borrow some toes.',
  'My goodness. I know who saved Christmas. Everybody, come quickly.',
]
export const PIP_KEY = 'The key fits. The gates of the North Pole are open.'

// Santa's Awards: each stop's own character says who won their round (lib/awards.js). `ms` is
// how long they take to say `lead`, and `none` is for a round where nobody scored.
export const AWARDS = {
  letters: { who: 'letters', ms: 3800, lead: 'Hoo-hoo. The finest letter readers in the village are...', none: 'Nobody knew the handwriting. Back in the mailbag it goes.' },
  lightup: { who: 'lightup', ms: 3000, lead: 'My lamps burn brightest tonight for...', none: 'Not one lamp was lit. We shall sit cosily in the dark.' },
  trim: { who: 'trim', ms: 3100, lead: 'The best tree trimmers in my whole forest are...', none: 'Nobody got the tree right. I will fix it myself, as usual.' },
  tales: { who: 'tales', ms: 4400, lead: 'Oyez, oyez. My tall tales could not fool...', none: 'I fooled every one of you. The prize is mine.' },
  jar: { who: 'jar', ms: 3600, lead: 'The sweetest guessers in my shop are...', none: 'Nobody guessed my sweets. More for me, dears.' },
  portraits: { who: 'portraits', ms: 3400, lead: 'The sharpest eyes in my studio belong to...', none: 'Nobody knew the babies. I blame the bonnets.' },
  globe: { who: 'globe', ms: 2600, lead: 'Nobody sees through a snowstorm like...', none: 'Nobody saw through the snow. I shook it too hard.' },
  carols: { who: 'carols', ms: 3400, lead: 'Bravissimo. The finest voices of the night are...', none: 'Nobody sang. The silence was lovely.' },
  snowball: { who: 'flip', ms: 4000, lead: 'Flop, the envelope. The midnight snowball goes to...', none: 'Nobody caught the snowball. It hit Flop.' },
}
export const AWARD_TIE = 'It is a tie.'
export const AWARD_BIG_TIE = 'It is a tie, and a big one.'

// Conductor Orion, while everybody finds a seat and joins the game (lib/opening.js).
export const ORION = {
  mirror: 'Welcome aboard, dear host. Put your computer up on the television, then press play.',
  gather: 'Gather round, everyone, gather round. Find a seat. Any seat. Not that one, that one is mine.',
  // Each joke is a question and, once everyone has had a guess, its answer (JOKES in opening.js).
  snowmen: 'What do snowmen eat for breakfast?',
  snowmenA: 'Snowflakes.',
  snack: 'I have waited four hundred years for this train to leave. I can wait for one more trip to the snack table.',
  elves: 'What do elves learn first at school?',
  elvesA: 'The elf-abet.',
  seats: 'Take your seats, please. The train will not wait for stragglers. I might. But the train will not.',
  quiet: 'Quiet in the carriages, please. The whole village is listening.',
  phones: 'Phones at the ready, travellers. You will need one for the journey. And mittens.',
  reindeer: 'Why did the reindeer join the railway?',
  reindeerA: 'He was very good at following tracks. That was me. I did that.',
  old: 'What do you call an old snowman?',
  oldA: 'Water.',
  vampire: 'What do you get when you cross a snowman with a vampire?',
  vampireA: 'Frostbite.',
  tree: 'What is a Christmas tree’s favourite sweet?',
  treeA: 'Ornamints.',
  rude: 'What do you call a reindeer with no manners?',
  rudeA: 'Rude-olph.',
  icicle: 'How does a snowman get to work?',
  icicleA: 'By icicle.',
  ginger: 'Why did the gingerbread man go to the doctor?',
  gingerA: 'He was feeling crumby.',
  turkey: 'Why did the turkey join the band?',
  turkeyA: 'Because it had the drumsticks.',
  elfmusic: 'What kind of music do elves like best?',
  elfmusicA: 'Wrap music.',
  train: 'How does a train eat its Christmas dinner?',
  trainA: 'It goes chew, chew.',
  whoosh: 'What goes ho, ho, whoosh, ho, ho, whoosh?',
  whooshA: 'Father Christmas, stuck in a revolving door.',
  join: 'Scan the code to board the train, everyone. Point your phone’s camera at it, then tap your name.',
  room: 'There is still room on the train. Scan the code, find your team, and climb aboard.',
  // The grand train ride (lib/grandRide.js)
  allaboard: 'All aboard! That is everyone. I will take the front seat. Hold on to your mittens!',
  wave: 'Welcome to the Christmas Village. Do wave back. They have been practising all year.',
  gates: 'And here we are. The gates of the North Pole. Locked. Hmm… did it just get colder?',
  again: 'All aboard again! First team on the train, the choice is yours. Where shall we go first?',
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
  if (!winners.length) return guessed ? `${q.answer}! Oh my stars, what wild guesses!` : `${q.answer}! Every last sweet counted!`
  return `${q.answer}! Sweets for ${winners.join(' and ')}!`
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
  return `${name}! Magnificent!`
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
