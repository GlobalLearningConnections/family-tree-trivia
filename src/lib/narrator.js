// The storybook narrator: a warm, old-fashioned British voice that reads out what's
// on the TV. The lines are recorded ahead of time (public/voice/narrator), so they
// sound the same on every laptop. One line plays at a time.
import { duckFor } from './voice.js'

const BASE = import.meta.env.BASE_URL
const V = 2
let audio = null
let last = ''
let joe = null // the sound board line being said now
let queued = null // a screen's line, waiting for it to finish

export const LINES = new Set(['lobby', 'boarding', 'intro', 'reveal', 'train', 'mailbox', 'key', 'northpole', 'awards',
  'stop-letters', 'stop-lightup', 'stop-trim', 'stop-tales', 'stop-jar', 'stop-portraits', 'stop-globe', 'stop-carols', 'stop-likely', 'stop-ice', 'stop-snowball',
  'q-letters', 'q-letters-mem', 'q-lightup', 'q-trim', 'q-tales', 'q-jar', 'q-portraits', 'q-globe', 'q-likely', 'q-ice', 'q-snowball'])

export const narratorOn = game => game?.settings?.narrator !== false

// Which line goes with a TV screen. Carol-oke questions have music instead.
export function lineFor(step, q) {
  if (!step) return null
  if (step.type === 'stop') return 'stop-' + step.stop
  if (step.type === 'q') {
    if (!q || q.kind === 'sing') return null
    if (q.stop === 'letters' && q.remembering?.length) return 'q-letters-mem'
    return 'q-' + q.stop
  }
  if (step.type === 'reveal') return q?.kind === 'sing' ? null : 'reveal'
  return step.type
}

// Play a line once for this screen. `id` keeps a refresh or re-render from repeating it.
export function narrate(key, id) {
  if (!key || !LINES.has(key) || id === last) return
  last = id
  if (joe) { queued = key; return }
  playLine(key)
}

function playLine(key) {
  stopNarrator()
  audio = new Audio(`${BASE}voice/narrator/${key}.mp3?v=${V}`)
  audio.volume = 1
  duckFor(audio)
  audio.play().catch(() => { /* sound not unlocked yet */ })
}

export function stopNarrator() {
  queued = null
  if (joe) return // turning the narrator off, or leaving a screen, doesn't cut off the sound board
  if (audio) { audio.pause(); audio = null }
}
export const narratorBusy = () => !!joe || (!!audio && !audio.paused && !audio.ended)

// ---- Grandfather Joe's sound board ----
// Says a line right now, over whatever the narrator or a host was saying. A new screen's
// line waits until he's done. If the recording won't play, the browser's voice says it.
export function sayJoe({ src, text }) {
  const next = queued
  stopJoe()
  stopNarrator()
  queued = next
  if ('speechSynthesis' in window) window.speechSynthesis.cancel()
  const me = joe = { timer: null }
  const done = () => {
    if (joe !== me) return
    clearTimeout(me.timer)
    joe = null
    const k = queued
    queued = null
    if (k) playLine(k)
  }
  const browserVoice = () => {
    if (joe !== me || me.browser) return
    me.browser = true
    clearTimeout(me.timer)
    if (audio) { audio.pause(); audio = null }
    if (!('speechSynthesis' in window) || !text) return done()
    const u = new SpeechSynthesisUtterance(text)
    const voices = window.speechSynthesis.getVoices()
    u.voice = voices.find(v => /en[-_]GB/i.test(v.lang) && /daniel|george|ryan|arthur|male/i.test(v.name) && !/female/i.test(v.name)) ?? voices.find(v => /en[-_]GB/i.test(v.lang)) ?? null
    u.rate = 0.9; u.pitch = 0.8
    u.onend = u.onerror = done
    window.speechSynthesis.speak(u)
    // Some browsers never say when they've finished.
    me.timer = setTimeout(done, 4000 + text.length * 110)
  }
  if (!src) return browserVoice()
  const a = audio = new Audio(src)
  duckFor(a)
  a.onended = done
  a.onerror = browserVoice
  a.onplaying = () => clearTimeout(me.timer)
  me.timer = setTimeout(browserVoice, 7000)
  a.play().catch(e => (e?.name === 'NotAllowedError' ? done() : browserVoice()))
}

export function stopJoe() {
  if (!joe) return
  clearTimeout(joe.timer)
  if (joe.browser) window.speechSynthesis.cancel()
  joe = null
  queued = null
  if (audio) { audio.pause(); audio = null }
}

// A host character's line waits politely until the narrator has finished.
let pending = null
export function hostSay(u) {
  if (!('speechSynthesis' in window)) return
  if (!joe) window.speechSynthesis.cancel()
  if (pending) { clearInterval(pending); pending = null }
  if (!narratorBusy()) { window.speechSynthesis.speak(u); return }
  pending = setInterval(() => {
    if (narratorBusy()) return
    clearInterval(pending); pending = null
    window.speechSynthesis.speak(u)
  }, 250)
}
