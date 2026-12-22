// The characters who host the village stops. Change a name here and it changes
// everywhere: on the TV, in the speech bubbles and on the voice button.
export const HOSTS = {
  tales: { name: 'Barnaby Bellweather', short: 'Barnaby' },
  jar: { name: 'Miss Peppermint Puff', short: 'Miss Puff' },
  portraits: { name: 'Monsieur Flashbulb', short: 'Flashbulb' },
  globe: { name: 'Professor Flurry', short: 'Flurry' },
  carols: { name: 'Maestro Figgy', short: 'Figgy' },
}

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
export const flashOpen = () => 'Welcome to the Old Photo Studio! Now, who is this adorable baby?'
export const flashDuring = (q, i) => pick(POSE, i)
export function flashReveal(q, name) {
  if (q.remembering) return `Ah… ${name}. A treasured portrait, kept with love.`
  return `It is ${name}! Magnificent!`
}

// Professor Flurry's lines for Snow Globe Memories. He's forgetful and gets far too
// close to everything; someone we're remembering gets a gentle line.
export const PEER = [
  'Hmm… is that a nose? Or a snowflake? Let me get closer…',
  'Oh! The snow is settling! I can almost see who it is!',
  'Now where did I put my… oh, they’re on my face.',
  'Nearly clear now! Tap that name, quick as a snowflake!',
]
export const flurryOpen = () => 'Hoo-hoo! Welcome to my toy shop! Who’s hiding in the snow globe?'
export const flurryDuring = (q, stage) => PEER[Math.min(PEER.length - 1, stage)]
export function flurryReveal(q, name) {
  if (q.remembering) return `Ah… it’s ${name}. A memory we keep safe, right here in the globe.`
  return `Hoo! It’s ${name}! I knew it all along… probably!`
}

// Maestro Figgy's lines for Cardinal Carol-oke. He conducts every song with great
// drama; his jokes are about the singing, and always cheer the team on.
export const CHEER = [
  'Everyone else: rate them 1 to 5 stars on your phone!',
  'Bravo! Now, audience… how many stars?',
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
