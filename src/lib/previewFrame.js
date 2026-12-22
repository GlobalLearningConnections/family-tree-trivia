// The TV and phones inside a round preview are the real pages in small frames. This gives
// the preview page a handle to pause them, speed them up and hear when somebody is talking.
// On the night the pages aren't in frames, so none of this is there.
import { setWarp } from './clock.js'
import { setPace, voiceBusy } from './voice.js'
import { audioCtx, audioOn } from './mixer.js'

if (typeof window !== 'undefined' && window.self !== window.top) {
  const voice = window.speechSynthesis
  let rate = 1, muted = false
  if (voice) {
    const speak = voice.speak.bind(voice)
    voice.speak = u => { if (rate > 1) u.rate *= rate; speak(u) }
  }
  window.fttPreview = {
    talking: voiceBusy,
    // rate 0 holds everything still, 1 is the real pace.
    set(warp) {
      setWarp(warp)
      const r = warp ? warp.rate : 1
      // Animations keep up too, including ones that only just started.
      if (r > 1 || rate > 1) for (const a of document.getAnimations()) if (r && a.playbackRate !== r) a.playbackRate = r
      if (r === rate) return
      const was = rate
      rate = r
      setPace(r)
      document.documentElement.classList.toggle('pv-held', r === 0)
      if (r === 0) { voice?.pause(); if (audioOn()) { muted = true; audioCtx().suspend() } }
      else if (was === 0) { voice?.resume(); if (muted) { muted = false; audioCtx().resume() } }
    },
  }
}
