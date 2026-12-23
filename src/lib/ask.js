// The questions people answer before game night, one screen each. Pages: components/Ask.jsx.
import { written, tidy } from './ideas.js'

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

// scene and who: pictures in public/art/ask. tall: how much of the painting the character fills.
export const QUESTIONS = [
  { id: 'birthday', scene: 'trim', who: 'bristle', name: 'Bristle the beaver', short: 'Birthday' },
  { id: 'height', scene: 'trim', who: 'bristle', name: 'Bristle the beaver', short: 'Height' },
  { id: 'favourites', scene: 'light', who: 'wick', name: 'Wick the badger', short: 'Movie and song' },
  { id: 'story', kind: 'letter', scene: 'letters', who: 'hoot', name: 'Postmaster Hoot', short: 'Funny story' },
  { id: 'fib', kind: 'tale', scene: 'tales', who: 'barnaby', name: 'Barnaby the walrus', short: 'Two truths and a fib' },
  { id: 'number', kind: 'number', scene: 'jar', who: 'puff', name: 'Miss Peppermint Puff', short: 'Guess my number' },
  { id: 'baby', photo: 'babyPhoto', scene: 'photo', who: 'flash', name: 'Monsieur Flashbulb', short: 'Baby photo' },
  { id: 'globe', photo: 'globePhoto', scene: 'globe', who: 'tilly', name: 'Tilly Tinker', short: 'Photo of just you' },
]
export const question = id => QUESTIONS.find(q => q.id === id)

// The person's facts of one kind, oldest first.
export const factsOf = (subs, about, kind) => subs.filter(s => s.about === about && s.kind === kind).sort((a, b) => a.at - b.at)

export function answered(q, p, subs) {
  const pr = p.profile ?? {}
  if (q.id === 'birthday') return !!p.birthday || (p.age != null && p.age !== '')
  if (q.id === 'height') return !!pr.height
  if (q.id === 'favourites') return !!(pr.favMovie?.trim() || pr.favSong?.trim())
  if (q.photo) return !!pr[q.photo]
  return factsOf(subs, p.id, q.kind).length > 0
}

// What a question asks for. Only favourites asks two things, and either may be known already.
const has = (part, p) => !!p.profile?.[part]?.trim()
const parts = (q, p, subs) => (q.id === 'favourites' ? ['favMovie', 'favSong'].filter(k => !has(k, p)) : answered(q, p, subs) ? [] : [q.id])

// The questions this person gets: everything the village doesn't know yet. Whatever a game
// master already filled in is left out. `asked` holds the ones put to them before, which
// stay in, so they can go back to an answer they just gave. ask: the parts to ask for.
export function toAsk(p, subs, asked = {}) {
  return QUESTIONS.map(q => {
    const ask = asked[q.id] ?? parts(q, p, subs)
    return { q, ask, done: q.id === 'favourites' ? ask.some(k => has(k, p)) : answered(q, p, subs) }
  }).filter(x => x.ask.length)
}

// Which questions this phone has put to a person, kept so a refresh changes nothing.
const memory = {}
const ASKED = (token, id) => `ftt:asked:${token}:${id}`
export function askedBefore(token, id) {
  const k = ASKED(token, id)
  if (memory[k]) return memory[k]
  try { return JSON.parse(localStorage.getItem(k) || '{}') } catch { return {} }
}
export function rememberAsked(token, id, q, ask) {
  const k = ASKED(token, id), was = askedBefore(token, id)
  if (was[q]) return
  memory[k] = { ...was, [q]: ask }
  try { localStorage.setItem(k, JSON.stringify(memory[k])) } catch { /* private mode */ }
}

// 'YYYY-MM-DD' from what was typed, or '' while it isn't a real date yet.
export function birthdayFrom({ month, day, year }, thisYear = new Date().getFullYear()) {
  const [m, d, y] = [month, day, year].map(Number)
  if (!m || !d || !(y >= 1900 && y <= thisYear)) return ''
  const t = new Date(Date.UTC(y, m - 1, d))
  if (t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d) return ''
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}
export function birthdayParts(v) {
  const [y, m, d] = (v || '').split('-')
  return d ? { month: String(Number(m)), day: String(Number(d)), year: y } : { month: '', day: '', year: '' }
}

export const BLANK = { lines: ['', '', ''], fib: 2 }

// What to save for a fact, or null while a part is missing. A sentence start from a
// suggestion that nobody finished counts as missing.
export function factToSave(kind, d, name) {
  if (kind === 'letter') return written(d.text, name) ? { text: tidy(d.text, name) } : null
  if (kind === 'tale') return d.lines.every(l => written(l, name)) ? { lines: d.lines, fib: d.fib } : null
  return d.question?.trim() && d.answer != null && d.answer !== '' ? { question: d.question, answer: d.answer } : null
}
// Where the two truths and the fib sit in a saved fact, whichever one is the fib.
export const tellOrder = fib => [...[0, 1, 2].filter(i => i !== fib), fib]
