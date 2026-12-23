// The moving 3D Conductor Orion at the start of the night (components/Orion3d.jsx).
// Every clip is a small video with no sound, made from one of his recordings, so his mouth
// already fits the words. tools/orion3d/key.sh makes them. A line without a clip leaves him
// waiting, and a computer that can't show them gets the painted Orion.
import { clipFor } from './castClips.js'
import { ORION } from './hosts.js'

const at = name => `${import.meta.env.BASE_URL}art/orion3d/${name}.mp4`
export const WALK = at('walk-in')
export const IDLE = at('idle') // breathing, blinking, looking round; it ends where it begins
// What he does while he says each recording: its address => the clip.
export const TALKS = Object.fromEntries([
  [clipFor('express', ORION.gather), at('gather')],
])

// The clip he should be in right now, and how far into it. `s` is speaker() (hostVoice.js).
// `walked` is how many seconds ago he came on, or null when he was
// already there or isn't ready to.
export function clipAt(s, { walked = null, walkEnds = 0 } = {}) {
  const talk = s?.who === 'express' && TALKS[s.src]
  if (talk) return { src: talk, seconds: s.seconds }
  if (walked != null && walked < walkEnds) return { src: WALK, seconds: walked }
  return { src: IDLE, seconds: 0 }
}
