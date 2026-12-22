// One place that knows when somebody is talking on the TV: the narrator, a host
// character, or any recorded clip. The background music listens here and dips.
//
// Playing your own clip? One line makes the music dip while it plays:
//   const a = new Audio(url); duckFor(a); a.play()
const clips = new Set()

// Round previews can pause everyone talking (0) or hurry them along (2). Always 1 on the night.
let pace = 1
const held = new Set()
function keepPace(a) {
  if (pace) { a.defaultPlaybackRate = pace; a.playbackRate = pace; return }
  a.addEventListener('playing', () => { if (!pace) { a.pause(); held.add(a) } }, { once: true })
}
export function setPace(p) {
  if (p === pace) return
  pace = p
  if (!p) for (const a of clips) { if (playing(a)) { a.pause(); held.add(a) } }
  else {
    clips.forEach(keepPace)
    for (const a of held) a.play().catch(() => {})
    held.clear()
  }
}

const playing = a => !a.paused && !a.ended && !a.error

// The music dips whenever this <audio> is playing, and comes back when it stops.
// Returns a function that lets go early (rarely needed).
export function duckFor(audio) {
  clips.add(audio)
  if (pace !== 1) keepPace(audio)
  const release = () => { clips.delete(audio) }
  audio.addEventListener('ended', release, { once: true })
  audio.addEventListener('error', release, { once: true })
  return release
}

// Is anyone talking right now? Includes the characters' browser voices.
export function voiceBusy() {
  for (const a of clips) if (playing(a)) return true
  return typeof window !== 'undefined' && !!window.speechSynthesis?.speaking
}
