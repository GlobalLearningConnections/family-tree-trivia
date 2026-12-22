// One place that knows when somebody is talking on the TV: the narrator, a host
// character, or any recorded clip. The background music listens here and dips.
//
// Playing your own clip? One line makes the music dip while it plays:
//   const a = new Audio(url); duckFor(a); a.play()
const clips = new Set()

const playing = a => !a.paused && !a.ended && !a.error

// The music dips whenever this <audio> is playing, and comes back when it stops.
// Returns a function that lets go early (rarely needed).
export function duckFor(audio) {
  clips.add(audio)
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
