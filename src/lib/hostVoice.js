// The characters' voices on the TV: Pip and the hosts of the stops. Each one has a
// natural pitch, an easy pace and the clearest English voice this laptop has.
import { narratorBusy } from './narrator.js'

// `like` lists good voices for the character, best first (Mac, Edge and Chrome names).
export const CAST = {
  pip: { pitch: 1.05, rate: 0.96, like: ['Ava', 'Samantha', 'Allison', 'Microsoft Aria', 'Microsoft Jenny', 'Google US English', 'Microsoft Zira'] },
  tales: { pitch: 0.95, rate: 0.94, like: ['Oliver', 'Daniel', 'Microsoft Ryan', 'Google UK English Male', 'Microsoft George', 'Arthur'] },
  jar: { pitch: 1, rate: 0.95, like: ['Serena', 'Kate', 'Moira', 'Microsoft Sonia', 'Microsoft Libby', 'Google UK English Female', 'Karen', 'Microsoft Hazel'] },
  portraits: { pitch: 1, rate: 0.93, like: ['Evan', 'Tom', 'Alex', 'Microsoft Guy', 'Google UK English Male', 'Daniel', 'Microsoft David'] },
  globe: { pitch: 0.92, rate: 0.9, like: ['Nathan', 'Lee', 'Daniel', 'Microsoft Christopher', 'Microsoft Thomas', 'Google UK English Male', 'Microsoft Mark'] },
  carols: { pitch: 0.9, rate: 0.95, like: ['Aaron', 'Alex', 'Daniel', 'Microsoft Eric', 'Google UK English Male', 'Microsoft David'] },
}

// Joke and robot voices that come with a Mac. Some are high-pitched and all are hard to follow.
const NOVELTY = /^(albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|eddy|flo|fred|good news|grandma|grandpa|hysterical|jester|junior|kathy|organ|pipe organ|ralph|reed|rocko|sandy|shelley|superstar|trinoids|whisper|wobble|zarvox)\b|espeak/i
const quality = v => (/premium/i.test(v.name) ? 3 : /enhanced|natural|neural/i.test(v.name) ? 2 : /google/i.test(v.name) ? 1 : 0)

export function pickVoice(voices, who) {
  const good = voices.filter(v => /^en\b/i.test(v.lang.replace('_', '-')) && !NOVELTY.test(v.name))
    .sort((a, b) => quality(b) - quality(a))
  for (const name of CAST[who]?.like ?? []) {
    const v = good.find(x => x.name === name || x.name.startsWith(`${name} `))
    if (v) return v
  }
  return good[0] ?? null
}

// The speech bubble can say "ze"; out loud, a plain word is much easier to follow.
const PLAIN = [[/♪/g, ''], [/\bze\b/g, 'the'], [/\bZe\b/g, 'The'], [/\bzis\b/g, 'this'], [/\bZis\b/g, 'This'], [/bébé/g, 'baby'], [/mon petit/g, 'little one']]
export const sayable = text => PLAIN.reduce((t, [a, b]) => t.replace(a, b), text ?? '').replace(/\s+/g, ' ').trim()

let talking = null
let waiting = []
let timer = null
const synth = () => (typeof window !== 'undefined' && window.speechSynthesis) || null

// How a line takes its turn:
//   'chat'  small talk: skipped if somebody is already talking or about to
//   'queue' waits for the line before it to finish (stories, the roll call)
//   'now'   interrupts, because the game has moved on (the answer)
export function hostSay(who, text, turn = 'chat') {
  const line = sayable(text)
  if (!synth() || !line) return
  if (turn === 'now') hushHost()
  else if (turn === 'chat' && (talking || waiting.length)) return
  waiting.push({ who, line })
  next()
}

// Stop talking and forget what was waiting: the character has left the screen.
export function hushHost() {
  clearTimeout(timer)
  timer = null
  waiting = []
  if (!talking) return
  clearTimeout(talking.guard)
  talking = null
  if (!narratorBusy()) synth()?.cancel()
}

function next() {
  if (talking || !waiting.length || timer) return
  // Grandfather Joe always finishes first.
  if (narratorBusy()) { timer = setTimeout(() => { timer = null; next() }, 200); return }
  const { who, line } = waiting.shift()
  const c = CAST[who]
  const u = new SpeechSynthesisUtterance(line)
  const voice = pickVoice(synth().getVoices(), who)
  if (voice) u.voice = voice
  u.lang = voice?.lang ?? 'en-US'
  u.pitch = c.pitch
  u.rate = c.rate
  const me = talking = { u } // held on to, or some browsers forget to say it has ended
  const done = () => {
    if (talking !== me) return
    clearTimeout(me.guard)
    talking = null
    next()
  }
  u.onend = u.onerror = done
  me.guard = setTimeout(done, 4000 + line.length * 110)
  synth().speak(u)
}

// Browsers load their list of voices in the background; asking early gets it started.
synth()?.getVoices()
