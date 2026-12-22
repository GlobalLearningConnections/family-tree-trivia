// The characters who host the village stops. Change a name here and it changes
// everywhere: on the TV, in the speech bubbles and on the voice button.
export const HOSTS = {
  tales: { name: 'Barnaby Bellweather', short: 'Barnaby' },
  jar: { name: 'Miss Peppermint Puff', short: 'Miss Puff' },
  portraits: { name: 'Monsieur Flashbulb', short: 'Flashbulb' },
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
