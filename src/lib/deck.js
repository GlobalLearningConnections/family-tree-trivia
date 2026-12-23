import { trainArrives } from './arrival.js'
// Builds the night's questions from what the family sent in and their profiles.
import { storyTimes } from './crier.js'
import { readSeconds, helloMs } from './reading.js'
import { STOPS, inGame, LIKELY_PROMPTS } from './challenges.js'
import { ageOf } from './family.js'
import { songsOf } from './songs.js'
import { lineUps, agePairs, isOlder } from './treeOrder.js'

function rng(seed) {
  let s = seed >>> 0 || 7
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32)
}
const shuffle = (a, r) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }

// Three wrong names close in age to the right person, so it's not a giveaway.
export function nameOptions(answerId, players, r, n = 4) {
  const ans = players.find(p => p.id === answerId)
  const a = ageOf(ans) ?? 35
  // Loved ones we've lost are only ever the answer, never a wrong guess.
  const others = shuffle(players.filter(p => p.id !== answerId && !p.memorial), r)
    .map(p => ({ p, d: Math.abs((ageOf(p) ?? 35) - a) + r() * 4 }))
    .sort((x, y) => x.d - y.d)
    .slice(0, n - 1)
    .map(x => x.p)
  return shuffle([ans, ...others], r).map(p => ({ id: p.id, label: p.name }))
}

export function buildDeck({ game, players, links = [], subs, teams = [] }, seed = 1) {
  const r = rng(seed)
  // Their own luck, so a change to one stop never changes what the others ask.
  const townLuck = rng(seed + 9237), treeLuck = rng(seed + 211)
  const living = players.filter(p => !p.memorial)
  const isMem = id => players.find(p => p.id === id)?.memorial
  // A question about someone we've lost carries their name, so the TV can show it gently.
  const remember = ids => ids.filter(isMem).map(id => players.find(p => p.id === id).name)
  const S = game.settings
  // A village saved before a stop was taken out may still have it ticked.
  const on = id => inGame(id) && S.stops?.[id]?.on !== false
  const want = id => Number(S.stops?.[id]?.count ?? STOPS.find(s => s.id === id)?.defaultCount ?? 0)
  const usable = subs.filter(s => s.status !== 'skip' && players.some(p => p.id === s.about))
  const used = new Set()
  const take = (kind, n) => {
    // Spread across people: one each before anyone gets a second.
    const pool = shuffle(usable.filter(s => s.kind === kind && !used.has(s.id)), r)
    const out = [], seen = new Set()
    for (const pass of [0, 1, 2, 3]) for (const s of pool) {
      if (out.length >= n) break
      if (out.includes(s) || (pass === 0 && seen.has(s.about))) continue
      out.push(s); seen.add(s.about)
    }
    out.forEach(s => used.add(s.id))
    return out
  }
  const name = id => players.find(p => p.id === id)?.name ?? '?'
  // Shuffled, and never by luck already in the right order.
  const mixed = ids => { const m = shuffle(ids, treeLuck); return m.join() === ids.join() ? [...m.slice(1), m[0]] : m }
  const sec = S.seconds ?? 30, nsec = S.numberSeconds ?? 60
  let qn = 0
  const Q = (stop, q) => {
    const out = { id: `${stop}-${qn++}`, stop, points: 2, seconds: sec, about: [], ...q }
    const m = remember(out.about ?? [])
    if (m.length) out.remembering = m
    if (['letters', 'lightup', 'trim', 'jar'].includes(stop)) out.seconds += readSeconds(out)
    return out
  }

  const makers = {
    letters: n => take('letter', n).map(s => Q('letters', { kind: 'choice', prompt: isMem(s.about) ? 'Who always used to say this?' : 'Who wrote this letter?', quote: s.data.text, options: nameOptions(s.about, players, r), answer: s.about, about: [s.about] })),
    tales: n => take('tale', n).map(s => {
      const opts = shuffle(s.data.lines.map((t, i) => ({ id: 'l' + i, label: t })), r)
      return Q('tales', { kind: 'choice', prompt: `Which one about ${name(s.about)} is the fib?`, options: opts, answer: 'l' + s.data.fib, about: [s.about],
        // Reading the stories aloud doesn't eat into the time to answer.
        seconds: sec + Math.ceil(storyTimes({ prompt: `Which one about ${name(s.about)} is the fib?`, options: opts }).end / 1000) })
    }),
    jar: n => take('number', n).map(s => Q('jar', { kind: 'number', prompt: isMem(s.about) ? `Remembering ${name(s.about)}: ${s.data.question}` : `${name(s.about)} asks: ${s.data.question}`, answer: Number(s.data.answer), seconds: nsec, about: [s.about] })),
    portraits: n => shuffle(players.filter(p => p.profile?.babyPhoto), r).slice(0, n).map(p => Q('portraits', { kind: 'choice', prompt: 'Who is this baby?', img: p.profile.babyPhoto, options: nameOptions(p.id, players, r), answer: p.id, about: [p.id] })),
    // No longer a stop of its own: clues people already sent are used in Thin Ice.
    recipe: n => take('recipe', n).map(s => Q('recipe', { kind: 'clues', prompt: 'Who do these clues describe?', clues: s.data.clues.slice(0, 4), options: nameOptions(s.about, players, r), answer: s.about, about: [s.about], points: 3, seconds: sec + 15 })),
    // Snow Globe Memories: one clear photo of one person, hidden by snow that clears
    // in four stages. Sooner right answers score more (3, 2, then 1).
    globe: n => shuffle(players.filter(p => p.profile?.globePhoto || p.profile?.photo), r).slice(0, n).map(p => Q('globe', {
      kind: 'clues', prompt: 'Who’s in the snow globe? Tap the name!', img: p.profile.globePhoto || p.profile.photo, globe: true,
      clues: ['Heavy snow', 'Light snow', 'Nearly clear', 'All clear'], options: nameOptions(p.id, players, r), answer: p.id, about: [p.id], points: 3, seconds: sec + 10,
    })),
    // Cardinal Carol-oke: one song per team, no repeats. Teams are set before the night starts.
    carols: () => {
      // Songs set up in the Studio (or from a song pack) go first, so they're the ones teams get.
      const all = shuffle(songsOf(S), r), songs = [...all.filter(x => x.studio), ...all.filter(x => !x.studio)]
      const who = teams.length ? teams : [null]
      return who.slice(0, songs.length).map((t, i) => Q('carols', {
        kind: 'sing', prompt: t ? `${t.name}, sing the next line!` : 'Sing the next line!', team: t?.id ?? null,
        song: songs[i], points: 5, seconds: 240,
      }))
    },
    // Favourites people sent: used in Thin Ice now that Carolers' Corner sings.
    favs: n => {
      const facts = []
      for (const p of players) {
        const pr = p.profile ?? {}
        if (pr.favSong) facts.push([p, `Whose favourite Christmas song is "${pr.favSong}"?`])
        if (pr.favMovie) facts.push([p, `Whose favourite Christmas movie is "${pr.favMovie}"?`])
        if (pr.favFood) facts.push([p, `Whose favourite holiday food is ${pr.favFood}?`])
        if (pr.favTradition) facts.push([p, `Whose favourite tradition is ${pr.favTradition}?`])
      }
      const out = [], seen = new Set()
      for (const [p, prompt] of shuffle(facts, r)) {
        if (out.length >= n) break
        if (seen.has(p.id) && facts.length > n) continue
        seen.add(p.id)
        out.push(Q('ice', { kind: 'choice', prompt, options: nameOptions(p.id, players, r), answer: p.id, about: [p.id] }))
      }
      return out
    },
    lightup: n => {
      const r = townLuck
      const out = [], asked = new Set()
      const ask = (key, statement, truth, about) => {
        if (asked.has(key)) return
        asked.add(key)
        out.push(Q('lightup', { kind: 'choice', prompt: `True or false: ${statement}`, options: [{ id: 'T', label: 'True' }, { id: 'F', label: 'False' }], answer: truth ? 'T' : 'F', points: 1, seconds: 10, about }))
      }
      const askAge = pairs => {
        const [a, others] = shuffle(pairs, r)[0], [b] = shuffle(others, r)
        ask([a.id, b.id].sort().join(), `${a.name} is older than ${b.name}.`, isOlder(a, b), [a.id, b.id])
      }
      const near = agePairs(living, links)
      const withFav = living.filter(p => p.profile?.favMovie || p.profile?.favSong)
      for (let i = 0; i < n * 6 && out.length < n; i++) {
        if (r() < 0.5 && near.length) askAge(near)
        else if (withFav.length > 1) {
          const [a, b] = shuffle(withFav, r)
          const fa = a.profile.favMovie || a.profile.favSong, fb = b.profile.favMovie || b.profile.favSong
          const truth = r() < 0.5 || fa === fb, said = truth ? fa : fb
          ask(`${a.id}:${said}`, `${a.name}'s favourite is "${said}".`, truth, [a.id])
        }
      }
      // Too few of those to fill the usual round: any two people will do.
      const anyone = agePairs(living, links, true)
      for (let i = 0; i < 60 && anyone.length && out.length < Math.min(n, 8); i++) askAge(anyone)
      return out
    },
    trim: n => lineUps({ players, links }, n, a => shuffle(a, treeLuck)).map(({ by, ids }) => Q('trim', {
      kind: 'order', by, prompt: by === 'height' ? 'Hang them tallest at the top to shortest at the bottom.' : 'Hang them oldest at the top to youngest at the bottom.',
      options: mixed(ids).map(id => ({ id, label: name(id) })), answer: ids, points: 1, about: ids,
    })),
    likely: n => shuffle(LIKELY_PROMPTS, r).slice(0, n).map(t => {
      const four = shuffle(living.filter(p => (ageOf(p) ?? 20) >= 10), r).slice(0, 4)
      return Q('likely', { kind: 'poll', prompt: `Who is most likely to ${t}?`, options: four.map(p => ({ id: p.id, label: p.name })), answer: null, points: 1 })
    }).filter(q => q.options.length >= 2),
  }

  const deck = []
  for (const s of STOPS) {
    if (!s.defaultCount || !on(s.id) || !makers[s.id]) continue
    deck.push(...makers[s.id](want(s.id)))
  }
  // Thin Ice: leftovers from any kind, double points.
  if (on('ice')) {
    const n = want('ice')
    const extra = [...makers.letters(n), ...makers.tales(n), ...makers.jar(n), ...makers.recipe(n), ...makers.favs(n)]
    shuffle(extra, r).slice(0, n).forEach(q => deck.push({ ...q, id: `ice-${qn++}`, stop: 'ice', fromStop: q.stop, points: q.points * 2 }))
  }
  if (on('snowball')) {
    const nums = makers.jar(1)
    const aged = living.filter(p => !p.away && ageOf(p) != null)
    const q = nums[0] ?? (aged.length ? Q('jar', { kind: 'number', prompt: `Add up the ages of everyone in the ${game.family} family tonight.`, answer: aged.reduce((t, p) => t + ageOf(p), 0), seconds: nsec }) : null)
    if (q) deck.push({ ...q, id: `snowball-${qn++}`, stop: 'snowball', bet: S.bet !== false, points: 3 })
  }
  // The character says hello before a stop's first question, on top of the time to answer.
  deck.forEach((q, i) => {
    if (deck[i - 1]?.stop === q.stop) return
    // With the train arrivals on, they've said it already, on the platform.
    if (trainArrives(game)) { q.greeted = true; return }
    q.first = true
    q.seconds += Math.ceil(helloMs(q) / 1000)
  })
  return deck
}
