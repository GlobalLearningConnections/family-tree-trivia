// The characters' voices on the TV: the hosts of the stops. A line plays as a recording when
// there is one: ready-made (public/voice/cast), or made privately for this family
// (castLive.js). Without one the character stays quiet, because the words are always on the
// screen too. The browser's own voice is never used: Alyssa finds it robotic.
import { narratorBusy, onJoe } from './narrator.js'
import { duckFor } from './voice.js'
import { clipFor, clipParts, readerFor, sayable, standIn, assembled } from './castClips.js'

const LIVE_WAIT = 9000 // longest pause while a family line is being recorded
let talking = null
let waiting = []
let timer = null
let live = null // (who, line) => promise of a recording's address, or null
let savedOnly = false // a demo: nothing new gets recorded, so ready-made readers still help out
export const setLiveVoice = (fn, saved = false) => { live = fn; savedOnly = saved }

// How a line takes its turn:
//   'chat'  small talk: skipped if somebody is already talking or about to
//   'queue' waits for the line before it to finish (stories, the roll call)
//   'now'   interrupts, because the game has moved on (the answer)
// A line can come in parts, said one after another. `instead` is a recording of Father
// Christmas asking the plain question, for when the first part has none of its own.
export function hostSay(who, text, turn = 'chat', instead = null) {
  const parts = [text].flat().map(sayable).filter(Boolean).flatMap(l => clipParts(who, l))
  if (!parts.length) return
  if (turn === 'now') hushHost()
  else if (turn === 'chat' && (talking || waiting.length)) return
  for (const [i, line] of parts.entries()) {
    if (!live || savedOnly) who = readerFor(who, line)
    const src = clipFor(who, line), made = src ? null : assembled(who, line)
    if (made) { waiting.push(...made.map(([by, clip]) => ({ who: by, line, src: clip }))); continue }
    waiting.push({ who, line, src, coming: src ? null : live?.(who, line), instead: i ? null : instead })
  }
  next()
}

// One particular recording, with its words: Father Christmas calling from offstage.
export function playLine(who, text, src) {
  waiting.push({ who, line: text, src })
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
  if (item.src) return playClip(me, item.src)
  if (!item.coming) return noRecording(me, item)
  Promise.race([item.coming, new Promise(r => { me.guard = setTimeout(r, LIVE_WAIT) })]).catch(() => null).then(src => {
    if (talking !== me) return
    clearTimeout(me.guard)
    // Joe or the narrator may have started while we waited.
    if (narratorBusy()) { waiting.unshift({ ...item, src, coming: null }); talking = null; return next() }
    if (src) playClip(me, src)
    else noRecording(me, item)
  })
}

// Who can be heard right now, which recording it is and how many seconds in.
// Null when it's quiet. The characters' mouths follow this.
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

function playClip(me, src) {
  const a = new Audio(src)
  duckFor(a)
  me.stop = () => a.pause()
  me.src = src
  me.at = () => (a.paused || a.ended ? null : a.currentTime)
  // It won't play: move on.
  const skip = () => { if (talking === me) { a.pause(); finish(me) } }
  a.onended = () => finish(me)
  a.onerror = skip
  a.onplaying = () => clearTimeout(me.guard)
  me.guard = setTimeout(skip, 6000)
  a.play().catch(skip)
}

// Nothing to play: say something close that is recorded, or else stay quiet.
function noRecording(me, { who, line, instead }) {
  const close = instead ? [['father', instead]] : standIn(who, line) ?? []
  waiting.unshift(...close.map(([by, src]) => ({ who: by, line, src })))
  finish(me)
}
