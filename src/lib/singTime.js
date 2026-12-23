// The timing of the sing-along: which line is up, which word is lit, and where the bell
// is between two words. Only sums here, so it can be tested without a screen or a song.
export const LEAD = 0.6 // a line comes up this long before it is sung, if the last one is over
const HOP = 0.55 // a hop never takes longer than this, so the bell rests on a long note

export const wordsOf = line => line.text.split(/\s+/).filter(Boolean)

// Each word's start time: from the song pack if it has them, otherwise spread evenly.
export function wordTimes(lines, k) {
  const l = lines[k], n = wordsOf(l).length
  if (l.words?.length === n) return l.words.map(w => w.t)
  const next = lines[k + 1]?.t ?? l.t + n * 0.5
  const span = Math.max(0.4, Math.min(next - l.t - 0.3, n * 0.5))
  return Array.from({ length: n }, (_, i) => l.t + (span * i) / n)
}

// When a line comes up: early enough to read it, but never while the last word is starting.
export function showAt(lines, k) {
  const t = lines[k].t
  if (k === 0 || lines[k - 1].t == null) return t - LEAD
  const last = wordTimes(lines, k - 1).at(-1)
  return Math.min(t - 0.05, Math.max(t - LEAD, last + 0.35))
}

export function lineAt(lines, pos) {
  let k = -1
  lines.forEach((l, i) => { if (l.t != null && pos >= showAt(lines, i)) k = i })
  return k
}

// The word being sung (-1 before the first), and the hop: from word `from` to word `to`,
// `f` of the way. The bell lands exactly as a word starts. from = -1 is dropping in.
export function bellAt(times, pos) {
  let w = -1
  times.forEach((t, i) => { if (pos >= t) w = i })
  if (w === times.length - 1) return { w, from: w, to: w, f: 1 }
  const to = w + 1, gap = w < 0 ? LEAD : times[to] - times[w]
  const hop = Math.min(HOP, Math.max(0.01, gap))
  return { w, from: w, to, f: Math.max(0, Math.min(1, 1 - (times[to] - pos) / hop)) }
}

// The game master's nudge for a TV or speaker that plays late, in seconds.
export const NUDGE_STEP = 0.05
export const nudgeOf = game => {
  const v = Number(game?.settings?.carolNudge ?? 0)
  return Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) : 0
}
export const nudged = (game, dir) => Math.round((nudgeOf({ settings: { carolNudge: nudgeOf(game) + dir * NUDGE_STEP } })) * 100) / 100
