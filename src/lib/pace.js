// About how long a line takes to say out loud, a little on the generous side, so the
// screen moves on after a character has finished and not in the middle of a sentence.
export const sayMs = text => 900 + (text ?? '').length * 72

// When each line starts, one after another, and when the last one is done.
export function timeline(lines, firstAt, minGap = 0) {
  const starts = []
  let t = firstAt
  for (const l of lines) { starts.push(t); t += Math.max(minGap, sayMs(l)) }
  return { starts, end: t }
}
// How many have started by now.
export const startedBy = (starts, t) => starts.filter(s => t >= s).length

export const ROLL_OPEN = 'Welcome aboard, dear travellers. The stars have saved a seat for each of you.'
