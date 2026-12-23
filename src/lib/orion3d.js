// The moving 3D Conductor Orion at the start of the night (components/Orion3d.jsx).
// Every clip is a small video with no sound, made from one of his recordings, so his mouth
// already fits the words. tools/orion3d/key.sh makes them. A line without a clip leaves him
// waiting, and a computer that can't show them gets the painted Orion.
import { clipFor } from './castClips.js'
import { ORION } from './hosts.js'
import { STORY } from './story.js'

const at = name => `${import.meta.env.BASE_URL}art/orion3d/${name}.mp4`
export const WALK = at('walk-in')
// Breathing, blinking, looking round the room. Each ends where it begins, and they take turns.
export const IDLES = [at('idle'), at('look-round')]
// What he does while he says each recording: its address => the clip.
// A joke's answer is further on in its question's clip: [the line, the clip, seconds in].
// The jokes: how far into the clip its answer comes.
const ANSWERS = [['snowmen', 2.5], ['elves', 2.75, 'elves-2'], ['reindeer', 2.88, 'reindeer-2'],
  ['old', 2.96], ['vampire', 3.96], ['tree', 3.23], ['rude', 3.41], ['icicle', 2.55],
  ['ginger', 3.12], ['turkey', 2.73], ['elfmusic', 3.12], ['train', 3.02], ['whoosh', 4.92]]
export const TALKS = Object.fromEntries([
  ['gather', 'gather', 0], ['join', 'join-3', 0],
  ...['seats', 'quiet', 'snack', 'phones', 'room', 'allaboard'].map(id => [id, `${id}-2`, 0]),
  ...ANSWERS.flatMap(([id, from, clip = id]) => [[id, clip, 0], [`${id}A`, clip, from]]),
].map(([id, clip, from]) => [clipFor('express', ORION[id]), { src: at(clip), from }]))
export const TALK_CLIPS = [...new Set(Object.values(TALKS).map(t => t.src))]
// The story is one recording in three clips: [when it starts, the clip, where he stands].
// He walks across in the second one, so that one is the whole width.
export const STORY_CLIPS = [
  [0, at('story-1'), 'left'],
  [36.958, at('story-2'), 'across'],
  [41.3, at('story-3'), 'right'],
]
export const STORY_DONE = 49.8

// The clip he should be in right now, how far into it, and where he stands on a wide picture.
// `s` is who's talking, like speaker() (hostVoice.js). `walked` is how many seconds ago he
// came on, or null when he was already there or isn't ready to. `idle` counts his waits.
export function clipAt(s, { walked = null, walkEnds = 0, idle = 0 } = {}) {
  const waiting = { src: IDLES[idle % IDLES.length], seconds: 0, waiting: true }
  if (s?.who === 'express' && s.src === STORY) {
    if (s.seconds >= STORY_DONE) return { ...waiting, place: 'right' }
    const [from, src, place] = STORY_CLIPS.findLast(c => s.seconds >= c[0]) ?? STORY_CLIPS[0]
    return { src, seconds: Math.max(0, s.seconds - from), place, talking: true }
  }
  const talk = s?.who === 'express' && TALKS[s.src]
  if (talk) return { src: talk.src, seconds: s.seconds + talk.from, place: 'left', talking: true }
  if (walked != null && walked < walkEnds) return { src: WALK, seconds: walked, place: 'left' }
  return { ...waiting, place: 'left' }
}

// Each clip is fetched whole before it's used, so it starts at once and can't stop to load,
// and kept, so the next screen has it straight away. The browser's own copy will do however old
// it is, so a clip that changes needs a new name.
const kept = new Map() // address => its file, once it's here
export const clipFile = src => kept.get(src)
export async function fetchClips(srcs, each = () => {}, on = () => true) {
  for (const src of srcs) {
    if (!on()) return
    try {
      if (!kept.has(src)) {
        const r = await fetch(src, { cache: 'force-cache' })
        if (!r.ok) throw new Error(r.status)
        kept.set(src, await r.blob())
      }
      if (on()) each(src)
    } catch (e) { console.warn('Orion 3D', src, e) }
  }
}

// The host's computer collects him before the night begins, while the village map or the
// computer view is up. The TV's page then has him at once, even on slow wifi.
let packing = null
export const packOrion = () => { packing ??= fetchClips([WALK, IDLES[0], ...TALK_CLIPS, IDLES[1], ...STORY_CLIPS.map(c => c[1])]) }
