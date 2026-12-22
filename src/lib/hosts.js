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
const SNEAK = [
  'One for the jar… and one for me!',
  'Ooh, I do love a good guess!',
  'Take your time, dears. I am definitely not eating the evidence.',
  'Shh! Nobody tell the jar I had one.',
]
const pick = (list, n) => list[Math.abs(n) % list.length]
export const puffDuring = (q, i) => pick(SNEAK, i)
export function puffReveal(q, winners, guessed = true) {
  if (q.remembering) return `Sweet memories of ${q.remembering.join(' and ')}. The answer is ${q.answer}.`
  if (!winners.length) return guessed ? `It's ${q.answer}! Oh my stars, what wild guesses!` : `It's ${q.answer}! Every last sweet counted!`
  return `It's ${q.answer}! Sweets for ${winners.join(' and ')}!`
}

// Monsieur Flashbulb's lines for Baby, It's Cold Outside. Every baby is magnifique,
// and a portrait of someone we're remembering gets a gentle line and no flash.
const POSE = [
  'Hold still, mon petit… say “cheese”!',
  'Zis little face! Magnifique!',
  'Under ze cloth I go… who could it be?',
  'Such cheeks! Such drama! I adore it!',
]
export const flashOpen = () => 'Bonjour! Welcome to ze Old Photo Studio! Who is zis adorable bébé?'
export const flashDuring = (q, i) => pick(POSE, i)
export function flashReveal(q, name) {
  if (q.remembering) return `Ah… ${name}. A treasured portrait, kept with love.`
  return `It is ${name}! Magnifique!`
}

// Professor Flurry's lines for Snow Globe Memories. He's forgetful and gets far too
// close to everything; someone we're remembering gets a gentle line.
const PEER = [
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

// Maestro Figgy's lines for Whose Favourite?. He sings every clue to a made-up tune,
// slightly off-key; someone we're remembering gets a gentle line instead.
const TRILL = ['La la LAAA', 'Fa-la-dee-dum', 'Tra-la-lee', 'Doo-be-dee-doo']
const HUSH = [
  'Ahem! A little louder, choir… who could it be?',
  'Bravo! Bravissimo! Now… whose is it?',
  'My baton senses a guess coming!',
  'Hold that note… and tap that name!',
]
export const figgyOpen = q => q.fav ? `♪ ${pick(TRILL, q.fav.value.length)}… somebody’s favourite ${q.fav.what}… is ${q.fav.value}! ♪` : '♪ Whose favourite is this? ♪'
export const figgyDuring = (q, i) => pick(HUSH, i)
export function figgyReveal(q, name) {
  if (q.remembering) return `♪ Softly now… it was ${name}’s favourite. We remember. ♪`
  return `♪ It’s ${name}! Bra-VOOO! ♪`
}
