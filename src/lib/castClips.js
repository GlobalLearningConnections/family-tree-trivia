// The characters' ready-made recordings: every line that never mentions the family.
// Files are public/voice/cast/<id>.mp3, and the id comes from the words themselves, so a
// reworded line falls back to another voice until it's recorded again.
import { ORION, RULES, ANSWER, TOWN_TRUE, TOWN_FALSE, TREE_TOP, TREE_ASK, TREE_ASK_HEIGHT, LETTER_ASK, LETTER_ASK_MEMORY, TOWN_ASK, PUFF_ASK, FLIP_ASK, BABY_ASK, GLOBE_ASK, SNEAK, POSE, PEER, CHEER, flashOpen, tillyOpen, figgyOpen, figgyYourTurn, figgyReveal, PUFF_OPEN, PUFF_GASP, HELLO, PIP_MAIL, PIP_THINK, PIP_KEY, AWARDS, AWARD_TIE, AWARD_BIG_TIE, GOOSE, GOOSE_SKIP } from './hosts.js'
import { OPEN, FIB, GENTLE, ASK, taleLine } from './crier.js'
import { ROLL_OPEN } from './pace.js'
import { MASCOTS } from './mascots.js'

// Lines put together from short clips. Every character has every mascot's name recorded.
// Each is a list of [who, address].
const teamNames = (who, list) => {
  const names = list.split(' and ').map(name => clipFor(who, `${name}.`))
  return names.length <= 3 && names.every(Boolean) ? names.map(src => [who, src]) : null
}
const says = (who, ...words) => words.map(w => [who, clipFor(who, w)])

// Figgy calls up each team this way on the night too, so more songs never cost more.
export function assembled(who, line) {
  if (who !== 'carols') return null
  const [, open, turn] = /^Ahem! (.+), your song is|^Now YOU, (.+)! Sing/.exec(line) ?? []
  const team = teamNames(who, open ?? turn ?? '')
  if (!team) return null
  return open ? [...says('carols', 'Ahem!'), ...team, ...says('carols', 'Music, please…')] : [...team, ...says('carols', 'Sing the next line!')]
}

// What a character says when a line with a name in it has no recording: in a run-through with
// your own family, or if recording fails on the night. Null keeps them quiet.
export function standIn(who, line) {
  if (who === 'tales' && /^Which one about .+ is the fib\?$/.test(line)) return says('tales', ASK)
  if (who === 'portraits' && /^(?!Ah…).+! Magnificent!$/.test(line)) return says('portraits', 'Magnificent!')
  if (who === 'globe' && /^Look! It’s /.test(line)) return says('globe', 'Look!')
  if (who === 'jar' && /^\S+! .+ wild guesses!$/.test(line)) return says('jar', 'Oh my stars, what wild guesses!')
  if (who === 'jar' && /^\S+! (Sweets|Every)/.test(line)) return [...says('jar', 'Every last sweet counted!'), ...teamNames('jar', /Sweets for (.+)!$/.exec(line)?.[1] ?? '') ?? []]
  if (who === 'carols' && /your song is/.test(line)) return says('carols', 'Ahem!', 'Music, please…')
  if (who === 'carols' && /^Now YOU, /.test(line)) return says('carols', 'Sing the next line!')
  return null
}

const HOSTED = {
  express: [ROLL_OPEN, ...Object.values(ORION)],
  pip: [PIP_MAIL, ...PIP_THINK, PIP_KEY],
  goose: [...GOOSE, GOOSE_SKIP],
  ...Object.values(HELLO).flat().reduce((all, [who, line]) => ({ ...all, [who]: [...all[who] ?? [], line] }), {}),
  tales: [...OPEN, ...FIB, GENTLE, ASK, ...[0, 1, 2].map(i => taleLine({ label: '' }, i)[0])],
  letters: [...HELLO.letters.map(([, line]) => line), LETTER_ASK, LETTER_ASK_MEMORY],
  lightup: [...HELLO.lightup.map(([, line]) => line), TOWN_ASK, TOWN_TRUE, TOWN_FALSE],
  flip: [...HELLO.snowball.filter(([who]) => who === 'flip').map(([, line]) => line), FLIP_ASK],
  jar: [PUFF_OPEN, PUFF_GASP, PUFF_ASK, ...SNEAK],
  trim: [...HELLO.trim.map(([, line]) => line), TREE_ASK, TREE_ASK_HEIGHT, TREE_TOP],
  portraits: [flashOpen(), BABY_ASK, 'Magnificent!', ...POSE],
  globe: [tillyOpen(), GLOBE_ASK, 'Look!', ...PEER],
  carols: ['Ahem!', 'Music, please…', 'Sing the next line!', ...CHEER, ...[5, 4, 3, 1].map(figgyReveal)],
}

// Every award line, with every mascot's name in every voice, so an award costs nothing.
const AWARD_LINES = Object.values(AWARDS).map(({ who, lead, none }) => [who, [lead, none, AWARD_TIE, AWARD_BIG_TIE, ...MASCOTS.map(m => `${m.name}.`)]])
const RULE_LINES = Object.values(RULES).flat().map(([who, line]) => [who, [line]])
const ANSWERS = ['letters', 'lightup', 'trim', 'tales', 'jar', 'portraits', 'globe', 'flip'].map(who => [who, [ANSWER]])
export const LINES = [...AWARD_LINES, ...RULE_LINES, ...ANSWERS].reduce((all, [who, lines]) => ({ ...all, [who]: [...all[who] ?? [], ...lines] }), HOSTED)

// The run-throughs' pretend family (preview.js), so a run-through uses the real voices too
// and costs nothing to watch. A long line can be made of these, sentence by sentence.
const PENGUINS = 'The Penguins', REINDEERS = 'The Reindeers'
// Miss Puff asks these, and Flip asks one of them at midnight.
const NUMBERS = ['Mom asks: How many years have we done Christmas Eve at Grandma’s?', 'Aunt Lily asks: How many lights are on our tree?', 'Uncle Sam asks: How many cookies did we bake last year?']
const COUNTS = ['31!', '350!', '96!']
const FAMILY = ['Grandma Rose', 'Grandpa Walter', 'Aunt Lily', 'Uncle Sam', 'Mom', 'Dad', 'Ellie', 'Max']
const song = title => ({ song: { title } })
export const PRETEND = {
  express: ['Captain Mom, with Grandma Rose, Uncle Sam and Max!', 'Captain Dad, with Grandpa Walter, Aunt Lily and Ellie!'],
  tales: ['I won a gingerbread house contest in grade 4', 'I once met Santa at the mall and he sneezed on me', 'I can ice skate backwards', 'I knitted a scarf for the dog', 'I’ve been on a sleigh ride', 'I got lost in a corn maze', 'I can juggle oranges', 'I’ve never seen Home Alone', 'I fell asleep under the tree one year', ...['Grandpa Walter', 'Dad', 'Uncle Sam'].map(n => `Which one about ${n} is the fib?`)],
  letters: [...['Grandma Rose', 'Aunt Lily', 'Mom', 'Ellie'].map(n => `It was ${n}.`), 'Don’t forget to leave carrots out for the reindeer!', 'Whoever finds the pickle ornament gets the first present.', 'I’d like a puppy, but I’ll settle for socks.', 'Pass the gravy and nobody gets hurt.'],
  lightup: ['Grandpa Walter\'s favourite is "The Polar Express".', 'Mom\'s favourite is "Love Actually".', 'Uncle Sam is older than Dad.', 'Aunt Lily\'s favourite is "Home Alone".'],
  flip: [...NUMBERS, ...COUNTS],
  jar: [...COUNTS, ...[PENGUINS, REINDEERS, `${PENGUINS} and ${REINDEERS}`].map(t => `Sweets for ${t}!`), 'Oh my stars, what wild guesses!', 'Every last sweet counted!', ...NUMBERS],
  trim: FAMILY.map(n => `${n}.`),
  portraits: FAMILY.map(n => `${n}!`),
  globe: FAMILY.map(n => `It’s ${n}!`),
  carols: [figgyOpen(song('Jingle Bells'), PENGUINS), figgyOpen(song('Jingle Bells'), REINDEERS), figgyOpen(song('It’s Beginning to Look a Lot Like Christmas'), PENGUINS), figgyYourTurn(PENGUINS), figgyYourTurn(REINDEERS)],
}

// The speech bubble can say "ze"; out loud, a plain word is much easier to follow.
const PLAIN = [[/♪/g, ''], [/ \(demo\)/g, ''], [/\bze\b/g, 'the'], [/\bZe\b/g, 'The'], [/\bzis\b/g, 'this'], [/\bZis\b/g, 'This'], [/bébé/g, 'baby'], [/mon petit/g, 'little one']]
export const sayable = text => PLAIN.reduce((t, [a, b]) => t.replace(a, b), text ?? '').replace(/\s+/g, ' ').trim()

export const clipId = (who, text) => `${who}-${sayable(text).toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').slice(0, 60).replace(/^-|-$/g, '')}`

// What has been recorded so far. Bump V after recording a line again.
export const RECORDED = new Set([
  ...[...AWARD_LINES, ...RULE_LINES, ...ANSWERS].flatMap(([who, lines]) => lines.map(l => clipId(who, l))),
  ...PIP_THINK.map(l => clipId('pip', l)),
  'carols-ah-a-brave-and-bold-performance-bravo-for-trying',
  'carols-ahem',
  'carols-ahem-the-penguins-your-song-is-its-beginning-to-look-a-lot-l',
  'carols-ahem-the-penguins-your-song-is-jingle-bells-music-please',
  'carols-ahem-the-reindeers-your-song-is-jingle-bells-music-please',
  'carols-bravissimo-five-stars-i-may-weep',
  'carols-bravo-now-audience-how-many-stars',
  'carols-everyone-else-rate-them-1-to-5-stars-on-your-phone',
  'carols-lovely-the-village-is-humming-along',
  'carols-magnifico-what-a-choir',
  'carols-music-please',
  'carols-my-baton-is-trembling-stars-please',
  'carols-now-you-the-penguins-sing-the-next-line',
  'carols-now-you-the-reindeers-sing-the-next-line',
  'carols-sing-the-next-line',
  'express-captain-dad-with-grandpa-walter-aunt-lily-and-ellie',
  'express-captain-mom-with-grandma-rose-uncle-sam-and-max',
  'express-gather-round-everyone-gather-round-find-a-seat-any-seat-not',
  'express-i-have-waited-four-hundred-years-for-this-train-to-leave-i-c',
  'express-take-your-seats-please-the-train-will-not-wait-for-straggler',
  'express-quiet-in-the-carriages-please-the-whole-village-is-listening',
  'express-phones-at-the-ready-travellers-you-will-need-one-for-the-jou',
  'express-why-did-the-reindeer-join-the-railway',
  'express-he-was-very-good-at-following-tracks-that-was-me-i-did-that',
  'express-scan-the-code-to-board-the-train-everyone-point-your-phones',
  'express-there-is-still-room-on-the-train-scan-the-code-find-your-tea',
  'express-all-aboard-that-is-everyone-i-will-take-the-front-seat-hold',
  'express-welcome-to-the-christmas-village-do-wave-back-they-have-been',
  'express-and-here-we-are-the-gates-of-the-north-pole-locked-hmm-did-i',
  'express-all-aboard-again-first-team-on-the-train-the-choice-is-yours',
  'express-splendid-work-crew-you-are-aboard',
  'express-welcome-aboard-dear-host-put-your-computer-up-on-the-televis',
  'express-welcome-aboard-dear-travellers-the-stars-have-saved-a-seat-f',
  'express-what-do-elves-learn-first-at-school',
  'express-the-elf-abet',
  'express-what-do-snowmen-eat-for-breakfast',
  'express-snowflakes',
  'express-what-do-you-call-an-old-snowman',
  'express-water',
  'express-what-do-you-get-when-you-cross-a-snowman-with-a-vampire',
  'express-frostbite',
  'express-what-is-a-christmas-trees-favourite-sweet',
  'express-ornamints',
  'express-what-do-you-call-a-reindeer-with-no-manners',
  'express-rude-olph',
  'express-how-does-a-snowman-get-to-work',
  'express-by-icicle',
  'express-why-did-the-gingerbread-man-go-to-the-doctor',
  'express-he-was-feeling-crumby',
  'express-why-did-the-turkey-join-the-band',
  'express-because-it-had-the-drumsticks',
  'express-what-kind-of-music-do-elves-like-best',
  'express-wrap-music',
  'express-how-does-a-train-eat-its-christmas-dinner',
  'express-it-goes-chew-chew',
  'express-what-goes-ho-ho-whoosh-ho-ho-whoosh',
  'express-father-christmas-stuck-in-a-revolving-door',
  'flip-31',
  'flip-350',
  'flip-96',
  'flip-aunt-lily-asks-how-many-lights-are-on-our-tree',
  'flip-flop-snowball-report',
  'flip-mom-asks-how-many-years-have-we-done-christmas-eve-at-grandm',
  'flip-outstanding-nobody-panic-one-last-question',
  'flip-the-final-question-is-on-the-board-lock-in-your-number',
  'flip-uncle-sam-asks-how-many-cookies-did-we-bake-last-year',
  'flop-twelve-ready-flip-i-sat-on-the-other-two',
  'globe-come-in-come-in-somebody-you-love-is-hiding-inside-my-snow-g',
  'globe-is-that-a-nose-or-a-snowflake-get-closer',
  'globe-its-aunt-lily',
  'globe-its-dad',
  'globe-its-ellie',
  'globe-its-grandma-rose',
  'globe-its-grandpa-walter',
  'globe-its-max',
  'globe-its-mom',
  'globe-its-uncle-sam',
  'globe-look',
  'globe-somebody-you-love-is-hiding-inside-my-snow-globe-can-you-see',
  'globe-the-snow-is-settling-can-you-see-who-it-is',
  'goose-oh-my-feathers-somebody-let-the-secret-out-you-silly-goose-l',
  'goose-oh-silly-goose-lets-start-a-new-question',
  'goose-oh-silly-goose-well-skip-that-one-on-we-go',
  'goose-tut-tut-tut-no-shouting-out-the-answers-silly-goose-lets-sta',
  'jar-31',
  'jar-350',
  'jar-96',
  'jar-aunt-lily-asks-how-many-lights-are-on-our-tree',
  'jar-every-last-sweet-counted',
  'jar-make-your-best-guess-dears-the-closest-team-wins',
  'jar-mom-asks-how-many-years-have-we-done-christmas-eve-at-grandm',
  'jar-oh-my-stars-what-wild-guesses',
  'jar-one-for-the-jar-and-one-for-me',
  'jar-ooh-a-team-has-locked-in-how-exciting',
  'jar-ooh-i-do-love-a-good-guess',
  'jar-shh-nobody-tell-the-jar-i-had-one',
  'jar-sweets-for-the-penguins',
  'jar-sweets-for-the-penguins-and-the-reindeers',
  'jar-sweets-for-the-reindeers',
  'jar-take-your-time-dears-i-am-definitely-not-eating-the-evidence',
  'jar-uncle-sam-asks-how-many-cookies-did-we-bake-last-year',
  'jar-welcome-to-my-sweet-shop-dears-time-for-peppermint-predictio',
  'letters-dont-forget-to-leave-carrots-out-for-the-reindeer',
  'letters-hoo-hoo-a-letter-with-no-name-on-it-now-who-could-have-writt',
  'letters-id-like-a-puppy-but-ill-settle-for-socks',
  'letters-it-was-aunt-lily',
  'letters-it-was-ellie',
  'letters-it-was-grandma-rose',
  'letters-it-was-mom',
  'letters-pass-the-gravy-and-nobody-gets-hurt',
  'letters-who-always-used-to-say-this',
  'letters-who-wrote-this-letter',
  'letters-whoever-finds-the-pickle-ornament-gets-the-first-present',
  'lightup-aunt-lilys-favourite-is-home-alone',
  'lightup-gather-round-my-friends-every-right-answer-lights-another-li',
  'lightup-grandpa-walters-favourite-is-the-polar-express',
  'lightup-it-is-false',
  'lightup-it-is-true',
  'lightup-moms-favourite-is-love-actually',
  'lightup-true-or-false',
  'lightup-uncle-sam-is-older-than-dad',
  'pip-post-your-scrolls-dear-friends-if-you-remembered-well-the-no',
  'pip-the-key-fits-the-gates-of-the-north-pole-are-open',
  'portraits-aunt-lily',
  'portraits-dad',
  'portraits-ellie',
  'portraits-grandma-rose',
  'portraits-grandpa-walter',
  'portraits-hold-still-little-one-say-cheese',
  'portraits-magnificent',
  'portraits-max',
  'portraits-mom',
  'portraits-now-who-is-this-adorable-baby',
  'portraits-oh-look-at-this-little-face-simply-magnificent',
  'portraits-such-cheeks-such-drama-i-adore-it',
  'portraits-uncle-sam',
  'portraits-under-the-cloth-i-go-who-could-it-be',
  'portraits-welcome-to-the-old-photo-studio-now-who-is-this-adorable-bab',
  'tales-ding-ding-the-fib-has-been-found',
  'tales-fibbery-pure-unbelievable-fibbery',
  'tales-ha-a-fib-so-big-it-needs-its-own-sleigh',
  'tales-hear-ye-hear-ye-three-tales-one-fib',
  'tales-hear-ye-two-are-true-one-is-pure-tinsel',
  'tales-i-can-ice-skate-backwards',
  'tales-i-can-juggle-oranges',
  'tales-i-fell-asleep-under-the-tree-one-year',
  'tales-i-got-lost-in-a-corn-maze',
  'tales-i-knitted-a-scarf-for-the-dog',
  'tales-i-once-met-santa-at-the-mall-and-he-sneezed-on-me',
  'tales-i-won-a-gingerbread-house-contest-in-grade-4',
  'tales-ive-been-on-a-sleigh-ride',
  'tales-ive-never-seen-home-alone',
  'tales-oyez-oyez-gather-round-good-villagers',
  'tales-tale-number-1',
  'tales-tale-number-2',
  'tales-tale-number-3',
  'tales-that-one-was-stuffed-fuller-than-a-christmas-stocking',
  'tales-two-true-memories-and-one-little-fib-what-a-joy-to-remember',
  'tales-which-one-about-dad-is-the-fib',
  'tales-which-one-about-grandpa-walter-is-the-fib',
  'tales-which-one-about-uncle-sam-is-the-fib',
  'tales-which-one-is-the-fib',
  'tales-yule-never-believe-it-because-it-was-never-true',
  'trim-aunt-lily',
  'trim-dad',
  'trim-ellie',
  'trim-from-the-top',
  'trim-grandma-rose',
  'trim-grandpa-walter',
  'trim-max',
  'trim-mom',
  'trim-put-these-people-in-order-with-the-oldest-at-the-top',
  'trim-put-these-people-in-order-with-the-tallest-at-the-top-and-no',
  'trim-uncle-sam',
  'trim-welcome-welcome-to-my-forest-i-trimmed-every-tree-myself-wit',
])
const V = 1
export const clipFor = (who, text, have = RECORDED) => {
  const id = clipId(who, text)
  return have.has(id) ? `${import.meta.env.BASE_URL}voice/cast/${id}.mp3?v=${V}` : null
}

// A line as recordings: whole if there is one, or its sentences if they're all recorded.
export function clipParts(who, text, have = RECORDED) {
  if (clipFor(who, text, have)) return [text]
  const parts = text.split(/(?<=[.!?…])\s+/)
  return parts.length > 1 && parts.every(p => clipFor(who, p, have)) ? parts : [text]
}
