// The village map on the TV between rounds (lib/chooseStop.js). The building everyone just
// left flickers and goes dark, then the winning team is asked where to go. The host's tap
// lights up their choice.
import { useEffect, useState } from 'react'
import { STOPS, teamArt } from '../lib/challenges.js'
import { choiceAt, mapClock, LIGHTS_MS, PULL_IN_MS } from '../lib/chooseStop.js'
import { KEEPERS, BUILDINGS, MAP_ART, DARK_PAD, placeOf, pieceOf, signOf, darkArt, iceOnMap } from '../lib/villageMap.js'
import { LAST_STOP } from '../lib/steps.js'
import { Said } from '../components/Captions.jsx'
import Keeper from '../components/Keeper.jsx'
import IceCastle, { ICE_SIGN } from '../components/IceCastle.jsx'
import { ORION } from '../lib/hosts.js'
import { hostSay, hushHost } from '../lib/hostVoice.js'
import { narratorOn } from '../lib/narrator.js'
import './storytime.css'
import '../village.css'
import './villagenight.css'

export const OUT_MS = LIGHTS_MS // the lights going out, before the team is called

const ASK = {
  boarded: ['were first aboard!', 'Where to first?'],
  first: ['go first!', 'Where to first?'],
  won: ['won that round!', 'Where to next?'],
  tie: ['choose!', 'A tie goes to the team furthest back on the train'],
  nobody: ['choose!', 'No points that round, so the back of the train picks'],
}

export default function VillageNight({ data, t }) {
  // The lights go out once. After a refresh they're simply out.
  const [out] = useState({ '--out': `${Math.round(1000 - t)}ms` })
  const { done, just, choices, picked, chooser, final } = choiceAt(data)
  const next = STOPS.find(s => s.id === picked)
  const clock = mapClock(data)
  // After the train ride it opens close up on the station, where the train is waiting.
  const pullIn = !!data.live.pullIn && !just, station = pullIn && t < PULL_IN_MS
  const [late] = useState(`${-Math.round(t)}ms`)
  useEffect(() => {
    if (!station || !narratorOn(data.game)) return
    const wait = setTimeout(() => hostSay('express', ORION.again, 'queue'), 1000)
    return () => { clearTimeout(wait); hushHost() }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const asked = station ? false : !just || t >= OUT_MS
  const played = STOPS.find(s => s.id === just)
  const [who, ask] = ASK[chooser?.why] ?? []
  return (
    <div className="night-map">
      <img className="night-far" src={MAP_ART} alt="" />
      <div className="night-head" key={asked ? picked ?? 'ask' : 'out'}>
        {station ? null
          : !asked ? <div><strong>Lights out at {played?.name}</strong></div>
          : !choices.length ? <div><strong>The whole village has gone dark…</strong></div>
          : final ? <div><strong>The clock strikes midnight…</strong><span>One last stop: {next?.name}</span></div>
          : <>
            {chooser && choices.length > 1 && <img src={teamArt(chooser.team, data.game)} alt="" />}
            {clock.open && <b className={`night-clock ${clock.left <= 3 ? 'hurry' : ''}`} aria-label={`${clock.left} seconds left`}>{clock.left}</b>}
            {next ? <div><strong>Next stop: {next.name}!</strong></div>
              : <div><strong><em style={{ '--team': chooser.team.colour }}>{chooser.team.name}</em> {who}</strong><span>{ask}</span></div>}
          </>}
      </div>
      {station && <p className="story-line station-line"><Said text={ORION.again} /></p>}
      <div className={`night-frame${pullIn ? ' from-station' : ''}`} style={{ '--late': late }}>
        <div className="vmap-town night-town">
          <img className="vmap-art" src={MAP_ART} alt="" />
          {STOPS.filter(s => done.includes(s.id)).map(s => <img key={s.id} className={`night-dark ${s.id === just ? 'going-out' : ''}`} style={{ ...placeOf(s.id, DARK_PAD), ...(s.id === just && out) }} src={darkArt(s.id)} alt="" />)}
          {STOPS.filter(s => choices.includes(s.id) || done.includes(s.id) || (s.id === LAST_STOP && data.deck.some(q => q.stop === LAST_STOP))).map(s => {
            const open = choices.includes(s.id)
            return (
              <div key={s.id} className={`vmap-spot night-spot ${open ? 'open' : done.includes(s.id) ? 'done' : 'later'} ${asked && picked === s.id ? 'picked' : ''}`} style={placeOf(s.id)}>
                <span className="vmap-building"><i style={pieceOf(s.id)} /></span>
                <span className="vmap-sign" style={signOf(s.id)}>{open || done.includes(s.id) ? s.name : 'Opens at midnight'}</span>
              </div>
            )
          })}
          <div className="vmap-spot night-spot later" style={placeOf('northpole')}>
            <span className="vmap-building"><IceCastle style={iceOnMap()} /></span>
            <span className="vmap-sign" style={signOf('northpole')}>{ICE_SIGN}</span>
          </div>
          {STOPS.filter(s => KEEPERS[s.id] && BUILDINGS[s.id] && !done.includes(s.id)).map((s, i) => <Keeper key={s.id} stop={s} i={i} />)}
        </div>
      </div>
    </div>
  )
}
