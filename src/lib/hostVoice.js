// The characters' voices on the TV: the hosts of the stops. Each one has a
// natural pitch and an easy pace. A line plays as a recording when there is one: ready-made
// (public/voice/cast), or made privately for this family (castLive.js). Otherwise the
// clearest English voice on this laptop says it.
import { narratorBusy, onJoe } from './narrator.js'
import { duckFor } from './voice.js'
import { clipFor, clipParts, readerFor, sayable } from './castClips.js'

// `like` lists good voices for the character, best first (Mac, Edge and Chrome names).
export const CAST = {
  pip: { pitch: 1.05, rate: 0.96, like: ['Ava', 'Samantha', 'Allison', 'Microsoft Aria', 'Microsoft Jenny', 'Google US English', 'Microsoft Zira'] },
  tales: { pitch: 0.95, rate: 0.94, like: ['Oliver', 'Daniel', 'Microsoft Ryan', 'Google UK English Male', 'Microsoft George', 'Arthur'] },
  jar: { pitch: 1, rate: 0.95, like: ['Serena', 'Kate', 'Moira', 'Microsoft Sonia', 'Microsoft Libby', 'Google UK English Female', 'Karen', 'Microsoft Hazel'] },
  portraits: { pitch: 1, rate: 0.93, like: ['Evan', 'Tom', 'Alex', 'Microsoft Guy', 'Google UK English Male', 'Daniel', 'Microsoft David'] },
  globe: { pitch: 1.1, rate: 0.98, like: ['Ava', 'Samantha', 'Microsoft Jenny', 'Microsoft Aria', 'Google US English', 'Microsoft Zira'] },
  father: { pitch: 0.85, rate: 0.9, like: ['Daniel', 'Arthur', 'Microsoft Ryan', 'Microsoft George', 'Google UK English Male'] }, // Father Christmas, when he reads a question
  express: { pitch: 0.88, rate: 0.9, like: ['Daniel', 'Oliver', 'Microsoft George', 'Google UK English Male'] },
  letters: { pitch: 0.92, rate: 0.9, like: ['Nathan', 'Lee', 'Daniel', 'Microsoft Christopher', 'Google UK English Male'] },
  lightup: { pitch: 0.95, rate: 0.9, like: ['Arthur', 'Daniel', 'Microsoft Ryan', 'Google UK English Male'] },
  trim: { pitch: 0.9, rate: 0.95, like: ['Lee', 'Tom', 'Daniel', 'Microsoft Guy', 'Google UK English Male'] },
  flip: { pitch: 0.95, rate: 1, like: ['Evan', 'Alex', 'Daniel', 'Microsoft Eric', 'Google UK English Male'] },
  flop: { pitch: 1.1, rate: 0.98, like: ['Aaron', 'Tom', 'Daniel', 'Microsoft Guy', 'Google UK English Male'] },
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

const LIVE_WAIT = 9000 // longest pause while a family line is being recorded
let talking = null
let waiting = []
let timer = null
let live = null // (who, line) => promise of a recording's address, or null
const synth = () => (typeof window !== 'undefined' && window.speechSynthesis) || null
export const setLiveVoice = fn => { live = fn }

// How a line takes its turn:
//   'chat'  small talk: skipped if somebody is already talking or about to
//   'queue' waits for the line before it to finish (stories, the roll call)
//   'now'   interrupts, because the game has moved on (the answer)
// A line can come in parts, said one after another.
export function hostSay(who, text, turn = 'chat') {
  const parts = [text].flat().map(sayable).filter(Boolean).flatMap(l => clipParts(who, l))
  if (!parts.length) return
  if (turn === 'now') hushHost()
  else if (turn === 'chat' && (talking || waiting.length)) return
  for (const line of parts) {
    if (!live) who = readerFor(who, line)
    const src = clipFor(who, line)
    waiting.push({ who, line, src, coming: src ? null : live?.(who, line) })
  }
  next()
}

// Stop talking and forget what was waiting: the character has left the screen.
export function hushHost() {
  clearTimeout(timer)
  timer = null
  waiting = []
  cutOff()
}
function cutOff() {
  if (!talking) return
  const me = talking
  talking = null
  clearTimeout(me.guard)
  me.stop?.()
}
// Grandfather Joe can step in at any time. Whatever was waiting carries on after him.
onJoe(() => { cutOff(); next() })

function next() {
  if (talking || !waiting.length || timer) return
  // Grandfather Joe always finishes first.
  if (narratorBusy()) { timer = setTimeout(() => { timer = null; next() }, 200); return }
  const item = waiting.shift()
  const me = talking = { who: item.who, line: item.line }
  if (item.src) return playClip(me, item, item.src)
  if (!item.coming) return browserSay(me, item)
  Promise.race([item.coming, new Promise(r => { me.guard = setTimeout(r, LIVE_WAIT) })]).catch(() => null).then(src => {
    if (talking !== me) return
    clearTimeout(me.guard)
    // Joe or the narrator may have started while we waited.
    if (narratorBusy()) { waiting.unshift({ ...item, src, coming: null }); talking = null; return next() }
    if (src) playClip(me, item, src)
    else browserSay(me, item)
  })
}

// Who can be heard right now, which recording it is (null for the browser's voice) and how
// many seconds in. Null when it's quiet. The characters' mouths follow this.
export function speaker() {
  const seconds = talking?.at?.()
  return seconds == null ? null : { who: talking.who, src: talking.src, line: talking.line, seconds }
}

function finish(me) {
  if (talking !== me) return
  clearTimeout(me.guard)
  talking = null
  next()
}

function playClip(me, item, src) {
  const a = new Audio(src)
  duckFor(a)
  me.stop = () => a.pause()
  me.src = src
  me.at = () => (a.paused || a.ended ? null : a.currentTime)
  const instead = () => {
    if (talking !== me || me.swapped) return
    me.swapped = true
    clearTimeout(me.guard)
    a.pause()
    browserSay(me, item)
  }
  a.onended = () => finish(me)
  a.onerror = instead
  a.onplaying = () => clearTimeout(me.guard)
  me.guard = setTimeout(instead, 6000)
  a.play().catch(e => (e?.name === 'NotAllowedError' ? finish(me) : instead()))
}

function browserSay(me, { who, line }) {
  if (!synth()) return finish(me)
  const c = CAST[who]
  const u = me.u = new SpeechSynthesisUtterance(line) // held on to, or some browsers forget to say it has ended
  const voice = pickVoice(synth().getVoices(), who)
  if (voice) u.voice = voice
  u.lang = voice?.lang ?? 'en-US'
  u.pitch = c.pitch
  u.rate = c.rate
  me.stop = () => { if (!narratorBusy()) synth()?.cancel() }
  u.onend = u.onerror = () => finish(me)
  me.guard = setTimeout(() => finish(me), 4000 + line.length * 110)
  const from = Date.now()
  me.src = null
  me.at = () => (synth()?.paused ? null : (Date.now() - from) / 1000)
  synth().speak(u)
}

// Browsers load their list of voices in the background; asking early gets it started.
synth()?.getVoices()
