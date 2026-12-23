// Facts that arrive while a run-through is open on a stop's page. Each one joins the round
// as the next question, so nothing being said or shown is ever interrupted. A fact that was
// changed, skipped or taken out changes with it, as long as it hasn't been asked yet.
// Pure: it never touches the real village.
import { ownCast } from './previewCast.js'
import { spareQuestions, askedKey } from './goose.js'
import { makeSteps } from './steps.js'
import { ops } from './ops.js'
import { readSeconds } from './reading.js'

export const SETTLE_MS = 12000 // people save as they type, so wait until they've stopped
// At the other stops a fact changes the whole line-up, so it shows the next time round.
const JOINS = ['letters', 'tales', 'jar', 'portraits', 'globe', 'lightup']
export const joins = stop => JOINS.includes(stop)

// What a question asks and its answer. If either changes, it's a different question.
export const signOf = q => [askedKey(q), q.options?.find(o => o.id === q.answer)?.label ?? q.answer, q.img ?? ''].join('|')

// Everything the family has sent that this stop could ask: [{ sign, q }].
export function factPool(real, stop, seed = 7) {
  const cast = ownCast(real)
  if (!cast) return []
  const sent = { ...real, teams: cast.teams, links: real.links ?? [], subs: (real.subs ?? []).filter(s => s.status !== 'skip'), deck: [] }
  if (stop === 'lightup') return favourites(real)
  if (stop === 'trim') return real.players.filter(p => !p.memorial).map(p => ({ sign: [p.id, p.name, p.age, p.birthday, p.profile?.height].join('|') }))
  if (!joins(stop) && stop !== 'snowball') return []
  return spareQuestions(sent, stop === 'snowball' ? 'jar' : stop, seed).map(q => ({ sign: signOf(q), q }))
}

// Wick's question about somebody's new favourite: about half are true.
function favourites({ players }) {
  const with1 = players.filter(p => !p.memorial && (p.profile?.favMovie || p.profile?.favSong))
  const fav = p => p.profile.favMovie || p.profile.favSong
  return with1.map((p, i) => {
    const other = [...p.id].reduce((t, c) => t + c.charCodeAt(0), 0) % 2 ? with1.find((x, k) => k !== i && fav(x) !== fav(p)) : null
    const q = { stop: 'lightup', kind: 'choice', prompt: `True or false: ${p.name}'s favourite is "${fav(other ?? p)}".`, options: [{ id: 'T', label: 'True' }, { id: 'F', label: 'False' }], answer: other ? 'F' : 'T', points: 1, about: [p.id] }
    return { sign: `${p.id}|${p.name}|${fav(p)}`, q: { ...q, seconds: 10 + readSeconds(q) } }
  })
}

// The ones that weren't there before and have stopped changing. `seen` remembers when each
// was first noticed.
export function arrivals(pool, known, seen, at) {
  const now = new Set(pool.map(p => p.sign))
  for (const s of seen.keys()) if (!now.has(s)) seen.delete(s)
  return pool.filter(({ sign }) => {
    if (known.has(sign)) return false
    if (!seen.has(sign)) seen.set(sign, at)
    return at - seen.get(sign) >= SETTLE_MS
  })
}

// Still to be asked in this round.
const waits = (doc, q) => q.stop === doc.game.preview.stop && !doc.live.revealed?.[q.id]
// Where to carry on when the round was over and something new has come in, or -1.
export const carryOn = doc => { const q = doc.deck.find(x => waits(doc, x)); return q ? makeSteps(doc.deck, true).findIndex(s => s.type === 'q' && s.q === q.id) : -1 }

// The run-through with the new questions next, or null if nothing changes.
export function joinIn(doc, real, pool, fresh, id) {
  const { stop } = doc.game.preview
  const here = makeSteps(doc.deck, true)[doc.live.step]
  const ahead = doc.deck.filter(q => waits(doc, q) && q.id !== here?.q)
  const signs = new Set(pool.map(p => p.sign))
  // Wick also asks about ages, which aren't in the pool, so his are left alone.
  const kept = ahead.filter(q => q.sample || stop === 'lightup' || signs.has(signOf(q)))
  const to = [...fresh.map(({ q }, k) => ({ ...q, id: `${stop}-${id}${k}` })), ...kept]
  if (!fresh.length && kept.length === ahead.length) return null
  // Never leave the round with nothing to ask.
  if (!to.length && ahead.length === doc.deck.filter(q => q.stop === stop).length) return null
  const next = structuredClone(doc)
  ops.planRound(stop, ahead.map(q => q.id), to)(next)
  const cast = ownCast(real)
  if (cast) next.players = [...cast.players, ...doc.players.filter(p => !cast.players.some(x => x.id === p.id))]
  const steps = makeSteps(next.deck, true)
  next.game.preview.end = steps.findLastIndex(s => s.stop === stop)
  // The same screen stays up, even if the new question goes in before it.
  next.live.step = steps.findIndex(s => s.type === here.type && s.stop === here.stop && s.q === here.q)
  return next
}
