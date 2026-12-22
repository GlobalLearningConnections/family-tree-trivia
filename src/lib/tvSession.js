// The TV laptop: one click starts the show. That click lets the browser play sound
// and talk, fills the screen and keeps the laptop awake. A refresh needs one more click.
import { unlockAudio } from './mixer.js'

let started = false
let lock = null
export const showStarted = () => started

async function keepAwake() {
  try { if ('wakeLock' in navigator && document.visibilityState === 'visible') lock = await navigator.wakeLock.request('screen') } catch { /* not allowed here */ }
}

export async function startShow() {
  started = true
  try { await unlockAudio() } catch { /* no audio */ }
  try { if ('speechSynthesis' in window) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; window.speechSynthesis.speak(u) } } catch { /* no voice */ }
  try { if (!document.fullscreenElement && window.self === window.top) await document.documentElement.requestFullscreen?.() } catch { /* fine */ }
  await keepAwake()
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && (!lock || lock.released)) keepAwake() })
}
export const awake = () => !!lock && !lock.released
