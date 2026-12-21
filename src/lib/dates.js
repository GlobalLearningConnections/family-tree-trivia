// Game night is just a day. The night starts whenever a game master presses Start.
// Older villages may have a time saved too; only the day is used.
export const dayOf = v => (v || '').slice(0, 10)
export function showDay(v, opts = { weekday: 'long', month: 'long', day: 'numeric' }) {
  const d = dayOf(v)
  return d ? new Date(d + 'T12:00').toLocaleDateString([], opts) : ''
}
