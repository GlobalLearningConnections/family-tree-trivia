// The storybook narrator: a warm, old-fashioned British voice that reads out what's
// on the TV. The lines are recorded ahead of time (public/voice/narrator), so they
// sound the same on every laptop. One line plays at a time.
import { duckFor } from './voice.js'

const BASE = import.meta.env.BASE_URL
const V = 2
let audio = null
let last = ''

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
  stopNarrator()
  audio = new Audio(`${BASE}voice/narrator/${key}.mp3?v=${V}`)
  audio.volume = 1
  duckFor(audio)
  audio.play().catch(() => { /* sound not unlocked yet */ })
}

export function stopNarrator() {
  if (audio) { audio.pause(); audio = null }
}
export const narratorBusy = () => !!audio && !audio.paused && !audio.ended

// A host character's line waits politely until the narrator has finished.
let pending = null
export function hostSay(u) {
  if (!('speechSynthesis' in window)) return
  window.speechSynthesis.cancel()
  if (pending) { clearInterval(pending); pending = null }
  if (!narratorBusy()) { window.speechSynthesis.speak(u); return }
  pending = setInterval(() => {
    if (narratorBusy()) return
    clearInterval(pending); pending = null
    window.speechSynthesis.speak(u)
  }, 250)
}
