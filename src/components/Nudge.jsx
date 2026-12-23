// The host's Nudge, for any team at any time. On the team's phones it buzzes, jingles and
// glows for two seconds, over whatever is on the screen and without getting in its way.
import { useEffect, useState } from 'react'
import { nudge } from '../lib/opening.js'
import { audioCtx } from '../lib/mixer.js'
import './nudge.css'

const FRESH = 6000 // a nudge older than this missed its moment
export const nudgedNow = (data, teamId, now) => data.live?.nudge?.team === teamId && now - data.live.nudge.at < 2500

// On the players' phones.
export function Nudged({ data, team, now }) {
  const n = data.live?.nudge, mine = !!n && n.team === team?.id && now - n.at < FRESH
  const [on, setOn] = useState(null)
  // A phone only lets a page make sound once it's been touched, so every touch keeps it ready.
  useEffect(() => {
    const wake = () => { try { const c = audioCtx(); if (c.state !== 'running') c.resume().catch(() => {}) } catch { /* no sound here */ } }
    const kinds = ['pointerup', 'click', 'keydown']
    kinds.forEach(k => window.addEventListener(k, wake, true))
    return () => kinds.forEach(k => window.removeEventListener(k, wake, true))
  }, [])
  useEffect(() => {
    if (!mine) return
    setOn(n.at)
    try { navigator.vibrate?.([250, 120, 250, 120, 400]) } catch { /* not allowed */ }
    jingle()
  }, [mine, n?.at])
  useEffect(() => {
    if (!on) return
    const t = setTimeout(() => setOn(null), 2000)
    return () => clearTimeout(t)
  }, [on])
  return on && <div key={on} className="nudge-glow" role="alert"><span>Your team is needed!</span></div>
}

// Sleigh bells, made here. Played this way an iPhone keeps them quiet when it's on silent.
function jingle() {
  try {
    const c = audioCtx()
    if (c.state !== 'running') return
    const out = c.createGain()
    out.gain.value = 0.5
    out.connect(c.destination)
    const ring = (at, notes, loud) => notes.forEach(f => [[1, 1], [2.76, 0.45], [5.4, 0.2]].forEach(([k, v]) => {
      const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at
      o.frequency.value = f * k
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(loud * v, t + 0.004)
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.55 / k + 0.12)
      o.connect(g).connect(out)
      o.start(t); o.stop(t + 0.75)
    }))
    ring(0, [1319], 0.4); ring(0.17, [1319], 0.4); ring(0.34, [1319], 0.45)
    ring(0.75, [1319], 0.4); ring(0.92, [1568], 0.4); ring(1.09, [1047], 0.4); ring(1.3, [1175], 0.35); ring(1.43, [1319, 1047], 0.45)
  } catch (e) { console.warn(e) }
}

// On the host's remotes: one button for each team.
export function NudgeRow({ data, now }) {
  const teams = data.teams.filter(t => t.members.length)
  if (!teams.length) return null
  return (
    <div className="nudge-row" role="group" aria-label="Nudge a team">
      <strong>Nudge a team</strong>
      {teams.map(t => { const did = nudgedNow(data, t.id, now); return <button key={t.id} type="button" style={{ '--team': t.colour }} disabled={did} onClick={() => nudge(data.game.code, t.id)}>{did ? 'Nudged!' : t.name}</button> })}
    </div>
  )
}
