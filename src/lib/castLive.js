// Lines that mention the family: names, crews, songs and stories. The TV asks for them a
// few screens early, so they're ready in the character's own voice. They're recorded by
// the "joe" server function, kept privately, and never saved in the site.
import { useEffect, useLayoutEffect, useRef } from 'react'
import { isHost, recordCast } from './store.js'
import { current } from './night.js'
import { knownAhead } from './chooseStop.js'
import { setLiveVoice } from './hostVoice.js'
import { clipFor, sayable, assembled } from './castClips.js'
import { levelBlob } from './level.js'
import { figgyOpen, figgyYourTurn, puffReveal } from './hosts.js'
import { winnersOf } from './score.js'
import { timeLeft } from './steps.js'
import { ROLL_OPEN } from './pace.js'
import { awardNames } from './awards.js'
import { readingOf, answerOf } from './reading.js'
import { demoShared } from './demoStore.js'

const listNames = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`)
// Conductor Orion's roll call: one line per team, the first with a welcome in front.
export function rollLines({ teams, players, game }) {
  const nm = id => players.find(p => p.id === id)?.name ?? ''
  return teams.map((t, i) => {
    const crew = t.members.filter(id => id !== t.captain).map(nm).filter(Boolean)
    const line = `Captain ${nm(t.captain)}${crew.length ? `, with ${listNames(crew)}` : ''}!`
    // In a run-through he has just said his welcome as the train pulled in.
    return i === 0 && !game?.preview?.arrive ? [ROLL_OPEN, line] : [line]
  })
}

// The family lines in one question. Miss Puff's answer names the winners, so hers waits
// until every team has locked in or the time is up (puffAhead).
export function familyLines(q, teams) {
  const r = readingOf(q)
  return [...(r?.parts.map(p => [r.who, p]) ?? []), ...replies(q, teams)]
}
function replies(q, teams) {
  if (q.stop === 'tales') return q.options.map(o => ['tales', o.label])
  if (q.stop === 'carols') {
    const tn = teams.find(t => t.id === q.team)?.name ?? 'team'
    return [['carols', figgyOpen(q, tn)], ['carols', figgyYourTurn(tn)]].filter(([w, l]) => !assembled(w, sayable(l)))
  }
  const r = answerOf(q)
  return r?.parts.map(p => [r.who, p]) ?? []
}

export function puffAhead(data, step, q) {
  if (step.type !== 'q' || q?.stop !== 'jar') return []
  const ans = data.live.answers?.[q.id] ?? {}
  if (!data.teams.every(t => ans[t.id]?.locked) && timeLeft(data.live) !== 0) return []
  return [['jar', puffReveal(q, winnersOf(q, ans, data.teams), Object.values(ans).some(a => a.locked))]]
}

const AHEAD = 8 // screens
export function comingUp(data) {
  if (!data?.live || !data.deck) return []
  const { step, q: open } = current(data)
  // From the Golden Key on, nothing can change who won what.
  if (['key', 'gates', 'northpole', 'awards'].includes(step.type)) return awardNames(data)
  // A run-through that was over goes back for a fact that has just come in (newFacts.js).
  const late = data.game?.preview?.own && step.type === 'train' ? data.deck.filter(q => q.stop === step.stop && !data.live.revealed?.[q.id]).flatMap(q => familyLines(q, data.teams)) : []
  return puffAhead(data, step, open).concat(late, knownAhead(data).slice(0, AHEAD).flatMap(s => {
    if (s.type === 'rollcall') return rollLines(data).flat().filter(l => l !== ROLL_OPEN).map(l => ['express', l])
    if (s.type !== 'q') return []
    return familyLines(data.deck.find(q => q.id === s.q), data.teams)
  }))
}

// No point asking again tonight: these don't fix themselves.
const GIVE_UP = new Set(['no_key', 'bad_key', 'credits', 'limit', 'not_allowed', 'not_host', 'preview'])
// Anything else, like a dropped connection, gets another go.
const TRIES = 3
// `may` holds the lines a run-through may record. A name in a made-up fact can turn up later in a
// real one, so a line that wasn't saved is asked for again once it's in there.
export function makeAsker(record, load, wait = 1200, may = null) {
  const have = new Map(), absent = new Set()
  let off = false
  let line = Promise.resolve() // one at a time
  return (who, text) => {
    const say = sayable(text), id = `${who}|${say}`
    if (absent.has(id) && may?.has(id)) { absent.delete(id); have.delete(id) }
    if (have.has(id)) return have.get(id)
    if (off) return null
    let missing = false
    const p = line.then(async () => {
      for (let n = 1; !off; n++) {
        const r = await record(who, say)
        if (GIVE_UP.has(r?.error)) off = true
        if (r?.error === 'not_saved') { missing = true; absent.add(id); return null }
        const src = r?.url ? await load(r.url).catch(() => null) : null
        if (src || off || n >= TRIES) return src
        await new Promise(done => setTimeout(done, wait))
      }
      return null
    }).catch(() => null)
    line = p
    have.set(id, p)
    p.then(src => { if (!src && !missing) have.delete(id) })
    return p
  }
}
// Downloaded ahead, so it starts at once even if the wifi hiccups, and brought level with
// Grandfather Joe.
const download = async url => {
  const res = await fetch(url)
  return res.ok ? URL.createObjectURL(await levelBlob(await res.blob())) : null
}

// The lines a run-through may have recorded: what the family really sent, never a made-up
// fact or a pretend team. The person who answers a made-up letter is real, so their name is
// worth having. They're kept with the village, so game night has them for free.
export function demoLines(data) {
  const { step, q } = current(data)
  const real = x => x && x.stop === data.game.preview.stop && x.kind !== 'sing' && !x.sample
  const named = x => x.sample && x.stop === 'letters' && x.stop === data.game.preview.stop
  return [...data.deck.filter(real).flatMap(x => familyLines(x, data.teams)), ...data.deck.filter(named).flatMap(x => replies(x, data.teams)), ...(real(q) ? puffAhead(data, step, q) : [])]
}
// Run-throughs stop recording here, so there's always enough left for game night.
export const KEEP = 2000
// The TV of a run-through that was just started again may ask for a line that's still being
// recorded for the last one. They share it, so it's never paid for twice.
export function demoRecorder(record, may, busy) {
  let low = false
  return (who, text) => {
    const id = `${who}|${text}`, saved = low || !may.has(id)
    if (busy.has(id)) return busy.get(id)
    const p = Promise.resolve(record(who, text, saved)).then(r => {
      if (r?.limit != null && r.limit - r.used < KEEP) low = true
      return r
    }).finally(() => busy.delete(id))
    busy.set(id, p)
    return p
  }
}

export function useCastLive(data, on) {
  const demo = data?.game?.preview
  const code = demo ? (demo.own ? demo.of : null) : data?.game?.code
  const ready = on && !!code && isHost(code)
  const may = useRef(new Set())
  const isDemo = !!demo
  // Before the screen's own effects, so a line on the very first screen can use it too.
  useLayoutEffect(() => {
    if (!ready) return
    const record = (who, text, saved) => recordCast(code, who, text, saved)
    const ask = makeAsker(isDemo ? demoRecorder(record, may.current, demoShared('recording:' + code, () => new Map())) : record, download, 1200, isDemo ? may.current : null)
    asker = ask
    setLiveVoice(ask)
    return () => { asker = null; setLiveVoice(null) }
  }, [ready, code, isDemo])
  const lines = ready ? comingUp(data) : []
  const ours = ready && demo && data.deck && data.live ? demoLines(data).map(([who, l]) => `${who}|${sayable(l)}`) : []
  // Before anything on this screen is said.
  useLayoutEffect(() => { for (const l of ours) may.current.add(l) })
  const key = lines.map(l => l.join('|')).join('\n')
  useEffect(() => { for (const [who, text] of lines) if (!clipFor(who, text)) asker?.(who, text) }, [key, ready]) // eslint-disable-line react-hooks/exhaustive-deps
}
let asker = null
