// A village's own people, teams and facts, ready to play a round preview. Pure: it reads
// the village and never changes it. What the family sent in comes first, and samples fill
// up to the usual number of questions.
import { isGM, makeTeams, pickCaptain, withBoarding } from './teams.js'
import { mascotsFor, mascotOf, mascotArt } from './mascots.js'
import { STOPS } from './challenges.js'

const LETTERS = ['Don’t forget to leave carrots out for the reindeer!', 'Whoever finds the pickle ornament gets the first present.', 'I’d like a puppy, but I’ll settle for socks.']
const TALES = [['I once met Santa at the mall and he sneezed on me', 'I won a gingerbread house contest in grade 4', 'I can ice skate backwards'], ['I’ve never seen Home Alone', 'I fell asleep under the tree one year', 'I can juggle oranges'], ['I knitted a scarf for the dog', 'I got lost in a corn maze', 'I’ve been on a sleigh ride']]
const NUMBERS = [['How many lights are on our tree?', 350], ['How many cookies did we bake last year?', 96], ['How many presents are under our tree?', 31]]
const SAMPLES = {
  letter: LETTERS.map(text => ({ text })),
  tale: TALES.map(lines => ({ lines, fib: 1 })),
  number: NUMBERS.map(([question, answer]) => ({ question, answer })),
}
const usual = id => STOPS.find(s => s.id === id)?.defaultCount ?? 0

export function ownCast(real) {
  const ids = new Set(real.players.map(p => p.id))
  // No phone numbers, emails or invite links in the copy.
  const players = real.players.map(p => ({ ...p, token: 'preview-' + p.id, phone: p.phone ? '-' : '', email: '', profile: { ...p.profile } }))
  const living = players.filter(p => !p.memorial && p.name?.trim())
  const playing = living.filter(p => !p.away && !isGM(p))
  if (playing.length < 4) return null

  // Their real teams once they've been made, otherwise fair ones just for this.
  let teams = withBoarding(real.teams, real.live)?.map(t => ({ id: t.id, name: t.name, colour: t.colour, members: t.members.filter(m => ids.has(m)), captain: t.captain })).filter(t => t.members.length)
  if (!teams || teams.length < 2) teams = makeTeams(players, real.links, Math.max(2, Math.min(8, Math.round(playing.length / 4))), 7)
  // Captains pick a mascot on the night. Here, teams without one get the next that's free.
  const mascots = mascotsFor(real.game)
  const taken = new Set(teams.map(t => mascotOf(t.name, real.game)?.id).filter(Boolean))
  const free = mascots.filter(m => !taken.has(m.id))
  const pics = {}
  teams = teams.map(t => {
    const m = mascotOf(t.name, real.game)
    const name = m || !/^(team \d+)?$/i.test(t.name?.trim() ?? '') ? t.name : (free.shift()?.name ?? t.name)
    const captain = t.members.includes(t.captain) ? t.captain : pickCaptain(t, players) ?? t.members[0]
    const face = m ?? mascotOf(name, real.game) ?? mascots[0]
    pics[t.id] = t.members.map((_, k) => mascotArt(face, k))
    return { ...t, name, captain }
  })
  const ours = teams[0]
  const me = ours.members.find(m => m !== ours.captain) ?? ours.members[0]

  // Samples are about people who are here, never somebody the family is remembering, and
  // start with those who haven't sent anything.
  const samples = {}
  const subs = (real.subs ?? []).filter(s => s.status !== 'skip' && ids.has(s.about)).map(s => ({ ...s }))
  const sent = new Set(subs.map(s => s.about))
  const about = [...living].sort((a, b) => sent.has(a.id) - sent.has(b.id))
  let n = 0
  for (const [kind, stop] of [['letter', 'letters'], ['tale', 'tales'], ['number', 'jar']]) {
    const short = usual(stop) - subs.filter(s => s.kind === kind).length
    for (let i = 0; i < short; i++) {
      samples[stop] = true
      subs.push({ id: 'sample' + n, kind, about: about[n++ % about.length].id, data: SAMPLES[kind][i % SAMPLES[kind].length], status: 'ok', at: 0 })
    }
  }
  const has = { portraits: p => p.profile.babyPhoto, globe: p => p.profile.globePhoto || p.profile.photo }
  for (const [stop, key] of [['portraits', 'babyPhoto'], ['globe', 'globePhoto']]) {
    const short = usual(stop) - players.filter(has[stop]).length
    const without = living.filter(p => !has[stop](p))
    for (let i = 0; i < short && without[i]; i++) {
      samples[stop] = true
      without[i].profile[key] = mascotArt(mascots[(i * 5 + (stop === 'globe' ? 2 : 0)) % mascots.length])
    }
  }
  return { players, links: real.links ?? [], subs, teams, pics, me, samples }
}
