// The words of whoever is talking on the TV, in time with their voice, like Orion's story
// (lib/story.js). Ready-made recordings know when each word is said (wordTimes.json, made by
// tools/captions). A family line recorded during the game is timed from how loud each moment
// of it is. components/Captions.jsx draws them.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { speaker, quietLine } from './hostVoice.js'
import { narratorSpeaks, narratorSays } from './narrator.js'
import { levelsOf, STEP } from './mouth.js'
import { sayMs } from './pace.js'
import TIMES from './wordTimes.json'

export const captionsOn = game => game?.settings?.captions !== false

const EARLY = 0.05 // seconds a word lights ahead of the voice, so it's never behind
// These have their words on the screen already, written for them.
const OWN = /^(story\/|ride\/ride-(rules|hello|ready)$)/

// ".../voice/cast/jar-31.mp3?v=1" => "cast/jar-31". Null for a family line.
export const clipKey = src => /\/voice\/([\w-]+\/[\w-]+)\.mp3/.exec(src ?? '')?.[1] ?? null
export const wordsOf = text => (text ?? '').replace(/\[[^\]]*\]/g, ' ').replace(/♪/g, ' ').split(/\s+/).filter(Boolean)
const kept = new Map()
export function readyWords(key) {
  if (!kept.has(key)) {
    const [text, times] = TIMES[key] ?? []
    kept.set(key, text ? { words: wordsOf(text), times } : null)
  }
  return kept.get(key)
}

// Shares a recording out between its words: long words take longer, nothing is said while
// it's quiet, and a comma or full stop falls in the longest quiet moment near it.
const LOUD = 0.12
const weight = w => 1.5 + w.replace(/[^\p{L}\p{N}]/gu, '').length
export function guessTimes(words, levels, step = STEP) {
  const loud = levels.map(l => l >= LOUD)
  const first = loud.indexOf(true), end = loud.lastIndexOf(true) + 1
  if (first < 0) return words.map((_, i) => (i * levels.length * step) / words.length)
  const gaps = [] // where each quiet stretch ends, and how long it was
  for (let i = first, quiet = 0; i < end; i++) {
    if (!loud[i]) { quiet++; continue }
    if (quiet >= 2) gaps.push({ at: i, from: i - quiet, quiet })
    quiet = 0
  }
  const total = words.reduce((t, w) => t + weight(w), 0), speaking = loud.filter(Boolean).length
  // Each phrase starts after the best quiet moment for it, in order.
  const starts = [[0, first]]
  let before = 0
  words.forEach((w, i) => {
    before += weight(w)
    if (i === words.length - 1 || !/[.,!?…:;]["”’)]*$/.test(w)) return
    let n = 0, want = first
    while (want < end && n < (before / total) * speaking) if (loud[want++]) n++
    const best = gaps.filter(g => g.at > starts.at(-1)[1] && Math.abs(g.at - want) * step < 1.2).sort((a, b) => (b.quiet - Math.abs(b.at - want) * 0.6) - (a.quiet - Math.abs(a.at - want) * 0.6))[0]
    if (best) starts.push([i + 1, best.at])
  })
  const times = []
  starts.forEach(([from, at], k) => {
    const [to, stop] = starts[k + 1] ?? [words.length, end], part = words.slice(from, to)
    const all = part.reduce((t, w) => t + weight(w), 0), sound = loud.slice(at, stop).filter(Boolean).length
    let done = 0, i = at, n = 0
    for (const w of part) {
      while (i < stop - 1 && (n < (done / all) * sound || !loud[i])) if (loud[i++]) n++
      times.push(i * step)
      done += weight(w)
    }
  })
  return times
}
const guessed = new Map()

// Who is being heard, what they're saying, and how many of its words have been said.
export function captionNow() {
  const s = speaker() ?? narratorSpeaks()
  if (!s) {
    // A line nobody has a recording of is still shown, at a reading pace.
    const q = quietLine() ?? narratorSays()
    if (!q?.line || q.since == null) return null
    const words = wordsOf(q.line)
    return { id: `quiet|${q.line}`, who: q.who, words, said: Math.min(words.length, 1 + Math.floor(((Date.now() - q.since) / (sayMs(q.line) - 600)) * words.length)) }
  }
  const key = clipKey(s.src)
  if (key && OWN.test(key)) return null
  let clip = key && readyWords(key)
  if (!clip) {
    const line = s.line ?? narratorSays()?.line, words = wordsOf(line)
    if (!words.length) return null
    const id = `${s.src}|${line}`, levels = levelsOf(s.src)
    if (levels && !guessed.has(id)) guessed.set(id, guessTimes(words, levels))
    clip = { words, times: guessed.get(id) ?? words.map((_, i) => i * 0.36) }
  }
  return { id: s.src, key, who: s.who, words: clip.words, said: clip.times.filter(t => s.seconds + EARLY >= t).length }
}

// ---- Cutting a long line into pieces that fit ----
// At the end of a sentence or a comma where it can be, and otherwise into even pieces.
const ENDS = /[.!?…]["”’)]*$/
export function pieces(words, most) {
  const len = ws => ws.join(' ').length, parts = []
  let phrase = []
  words.forEach((w, i) => {
    phrase.push(w)
    if (i < words.length - 1 && !/[.,!?…:;]["”’)]*$/.test(w)) return
    const n = Math.ceil(len(phrase) / most), size = len(phrase) / n
    let piece = []
    for (const x of phrase) {
      if (piece.length && (len([...piece, x]) > most || (n > 1 && len(piece) >= size - x.length / 2))) { parts.push(piece); piece = [] }
      piece.push(x)
    }
    parts.push(piece)
    phrase = []
  })
  const out = []
  for (const p of parts) {
    // The start of a new sentence isn't left hanging on the end of the last one.
    const hangs = out.length && ENDS.test(out.at(-1).at(-1)) && !ENDS.test(p.at(-1))
    if (out.length && !hangs && len([...out.at(-1), ...p]) <= most) out[out.length - 1] = [...out.at(-1), ...p]
    else out.push(p)
  }
  let from = 0
  return out.map(ws => { const piece = { from, words: ws }; from += ws.length; return piece })
}

// ---- Words that are already on the set ----
// A question on a sign, a letter or a scroll lights up where it's written (Lit in
// components/Captions.jsx), and isn't shown a second time as a caption.
const plain = w => w.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '')
const find = (small, big) => {
  for (let i = 0; small.length && i + small.length <= big.length; i++) if (small.every((w, j) => w === big[i + j])) return i
  return -1
}
// How many of `mine` have been said, counting from the first, when `heard` is being said.
// Null when they've nothing to do with each other. [from, to) are the ones being read.
export function litIn(mine, heard, said) {
  const a = mine.map(plain), b = heard.map(plain)
  let at = find(b, a)
  if (at >= 0) return { from: at, to: at + said, covers: [0, b.length] }
  at = find(a, b)
  return at < 0 ? null : { from: 0, to: Math.max(0, Math.min(a.length, said - at)), covers: [at, at + a.length] }
}

let state = null // what captionNow last said, with `shown`: it's already on the set
const listeners = new Set(), onSet = new Set()
const isShown = c => {
  const covered = new Set()
  for (const words of onSet) {
    const l = litIn(words, c.words, 0)
    if (l) for (let i = l.covers[0]; i < l.covers[1]; i++) covered.add(i)
  }
  return covered.size === c.words.length
}
export function lookAtCaption() {
  const c = captionNow()
  if (c) c.shown = isShown(c)
  if (c?.id === state?.id && c?.said === state?.said && c?.shown === state?.shown) return
  state = c
  for (const l of listeners) l()
}
let running = 0
export function followVoices() {
  let id
  running++
  const look = () => { id = requestAnimationFrame(look); lookAtCaption() }
  look()
  // The next screen's captions start at once, so this only counts if there are none.
  return () => { cancelAnimationFrame(id); setTimeout(() => running--, 1000); state = null; for (const l of listeners) l() }
}
const subscribe = fn => { listeners.add(fn); return () => listeners.delete(fn) }
export const useCaption = () => useSyncExternalStore(subscribe, () => state)

// Which of these words are being read out right now: { from, to }, or null.
export function useLit(text) {
  const words = useRef([text, wordsOf(text)])
  if (words.current[0] !== text) words.current = [text, wordsOf(text)]
  const mine = words.current[1]
  useEffect(() => { onSet.add(mine); return () => { onSet.delete(mine) } }, [mine])
  const key = useSyncExternalStore(subscribe, () => {
    const l = state && litIn(mine, state.words, state.said)
    return l && l.to > l.from ? `${l.from}|${l.to}` : ''
  })
  const [from, to] = key.split('|').map(Number)
  return { words: mine, lit: key ? { from, to } : null }
}
// The same for a line that's only on the screen to be said: how many of its words have been.
// They stay lit afterwards. If nobody says it, or
// captions are switched off, it's all lit.
export function useSaid(text) {
  const { words, lit } = useLit(text)
  const best = useRef(0)
  const [late, setLate] = useState(false)
  if (lit) best.current = Math.max(best.current, lit.to)
  useEffect(() => { const t = setTimeout(() => setLate(true), 2500); return () => clearTimeout(t) }, [])
  return { words, said: !running || (late && !best.current) ? words.length : best.current }
}
