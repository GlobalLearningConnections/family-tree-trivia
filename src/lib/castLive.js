// Lines that mention the family: names, crews, songs and stories. The TV asks for them a
// few screens early, so they're ready in the character's own voice. They're recorded by
// the "joe" server function, kept privately, and never saved in the site.
import { useEffect } from 'react'
import { isHost, recordCast } from './store.js'
import { current } from './night.js'
import { setLiveVoice } from './hostVoice.js'
import { clipFor, sayable } from './castClips.js'
import { levelBlob } from './level.js'
import { flashReveal, flurryReveal, figgyOpen, figgyYourTurn } from './hosts.js'
import { ROLL_OPEN } from './pace.js'

const listNames = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`)
// Pip's roll call: one line per team, the first with a welcome in front.
export function rollLines({ teams, players }) {
  const nm = id => players.find(p => p.id === id)?.name ?? ''
  return teams.map((t, i) => {
    const crew = t.members.filter(id => id !== t.captain).map(nm).filter(Boolean)
    const line = `Captain ${nm(t.captain)}${crew.length ? `, with ${listNames(crew)}` : ''}!`
    return i === 0 ? [ROLL_OPEN, line] : [line]
  })
}

// The family lines in one question. Miss Puff's answer names the winners, so hers is
// asked for when it's needed.
export function familyLines(q, teams) {
  const name = q.options?.find(o => o.id === q.answer)?.label ?? ''
  if (q.stop === 'tales') return q.options.map(o => ['tales', o.label])
  if (q.stop === 'portraits') return [['portraits', flashReveal(q, name)]]
  if (q.stop === 'globe') return [['globe', flurryReveal(q, name)]]
  if (q.stop === 'carols') {
    const tn = teams.find(t => t.id === q.team)?.name ?? 'team'
    return [['carols', figgyOpen(q, tn)], ['carols', figgyYourTurn(tn)]]
  }
  return []
}

const AHEAD = 8 // screens
export function comingUp(data) {
  if (!data?.live || !data.deck) return []
  const { steps } = current(data)
  const i = data.live.step ?? 0
  return steps.slice(i, i + AHEAD).flatMap(s => {
    if (s.type === 'rollcall') return rollLines(data).flat().filter(l => l !== ROLL_OPEN).map(l => ['pip', l])
    if (s.type !== 'q') return []
    return familyLines(data.deck.find(q => q.id === s.q), data.teams)
  })
}

// No point asking again tonight: these don't fix themselves.
const GIVE_UP = new Set(['no_key', 'bad_key', 'credits', 'limit', 'not_allowed', 'not_host', 'preview'])
export function makeAsker(record, load) {
  const have = new Map()
  let off = false
  let line = Promise.resolve() // one at a time
  return (who, text) => {
    const say = sayable(text), id = `${who}|${say}`
    if (have.has(id)) return have.get(id)
    if (off) return null
    const p = line.then(async () => {
      if (off) return null
      const r = await record(who, say)
      if (GIVE_UP.has(r?.error)) off = true
      return r?.url ? await load(r.url) : null
    }).catch(() => null)
    line = p
    have.set(id, p)
    p.then(src => { if (!src) have.delete(id) })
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
  const code = data?.game?.code
  const ready = on && !!code && isHost(code) && !data.game.preview
  useEffect(() => {
    if (!ready) return
    const ask = makeAsker((who, text) => recordCast(code, who, text), download)
    asker = ask
    setLiveVoice(ask)
    return () => { asker = null; setLiveVoice(null) }
  }, [ready, code])
  const lines = ready ? comingUp(data) : []
  const key = lines.map(l => l.join('|')).join('\n')
  useEffect(() => { for (const [who, text] of lines) if (!clipFor(who, text)) asker?.(who, text) }, [key, ready]) // eslint-disable-line react-hooks/exhaustive-deps
}
let asker = null
