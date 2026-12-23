// Lines that mention the family: names, crews, songs and stories. The TV asks for them a
// few screens early, so they're ready in the character's own voice. They're recorded by
// the "joe" server function, kept privately, and never saved in the site.
import { useEffect, useLayoutEffect } from 'react'
import { isHost, recordCast, recordJoe } from './store.js'
import { current } from './night.js'
import { knownAhead } from './chooseStop.js'
import { setLiveVoice } from './hostVoice.js'
import { clipFor, sayable, assembled } from './castClips.js'
import { levelBlob } from './level.js'
import { flashReveal, tillyReveal, figgyOpen, figgyYourTurn, puffReveal } from './hosts.js'
import { winnersOf } from './score.js'
import { timeLeft } from './steps.js'
import { ROLL_OPEN } from './pace.js'
import { awardNames } from './awards.js'
import { readingOf } from './reading.js'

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
  const name = q.options?.find(o => o.id === q.answer)?.label ?? ''
  if (q.stop === 'tales') return q.options.map(o => ['tales', o.label])
  if (q.stop === 'portraits') return [['portraits', flashReveal(q, name)]]
  if (q.stop === 'globe') return [['globe', tillyReveal(q, name)]]
  if (q.stop === 'carols') {
    const tn = teams.find(t => t.id === q.team)?.name ?? 'team'
    return [['carols', figgyOpen(q, tn)], ['carols', figgyYourTurn(tn)]].filter(([w, l]) => !assembled(w, sayable(l)))
  }
  return []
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
  return puffAhead(data, step, open).concat(knownAhead(data).slice(0, AHEAD).flatMap(s => {
    if (s.type === 'rollcall') return rollLines(data).flat().filter(l => l !== ROLL_OPEN).map(l => ['express', l])
    if (s.type !== 'q') return []
    return familyLines(data.deck.find(q => q.id === s.q), data.teams)
  }))
}

// No point asking again tonight: these don't fix themselves.
const GIVE_UP = new Set(['no_key', 'bad_key', 'credits', 'limit', 'not_allowed', 'not_host', 'preview'])
// Anything else, like a dropped connection, gets another go.
const TRIES = 3
export function makeAsker(record, load, wait = 1200) {
  const have = new Map()
  let off = false
  let line = Promise.resolve() // one at a time
  return (who, text) => {
    const say = sayable(text), id = `${who}|${say}`
    if (have.has(id)) return have.get(id)
    if (off) return null
    let missing = false
    const p = line.then(async () => {
      for (let n = 1; !off; n++) {
        const r = await record(who, say)
        if (GIVE_UP.has(r?.error)) off = true
        if (r?.error === 'not_saved') { missing = true; return null }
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

export function useCastLive(data, on) {
  // A demo with the family's own facts plays whatever has been recorded for their village,
  // and never records anything new.
  const demo = data?.game?.preview
  const code = demo ? (demo.own ? demo.of : null) : data?.game?.code
  const ready = on && !!code && isHost(code)
  const saved = !!demo
  // Before the screen's own effects, so a line on the very first screen can use it too.
  useLayoutEffect(() => {
    if (!ready) return
    const ask = makeAsker((who, text) => (who === 'father' ? recordJoe(code, text, saved) : recordCast(code, who, text, saved)), download)
    asker = ask
    setLiveVoice(ask, saved)
    return () => { asker = null; setLiveVoice(null) }
  }, [ready, code, saved])
  const lines = ready ? comingUp(data) : []
  const key = lines.map(l => l.join('|')).join('\n')
  useEffect(() => { for (const [who, text] of lines) if (!clipFor(who, text)) asker?.(who, text) }, [key, ready]) // eslint-disable-line react-hooks/exhaustive-deps
}
let asker = null
