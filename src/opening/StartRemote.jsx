// What the host sees after scanning the code on the computer: one golden button that turns
// this phone into the remote. The code works once (claim in lib/store.js).
import { useState } from 'react'
import { useParams, useNavigate, Navigate } from 'react-router-dom'
import { useGame } from '../lib/useGame.js'
import { openingOf } from '../lib/opening.js'
import { claim, isHost } from '../lib/store.js'
import { setHostKey, setRole, onPhone } from '../lib/keys.js'
import { hostSay } from '../lib/hostVoice.js'
import { ORION } from '../lib/hosts.js'
import AskScreen from '../components/AskScreen.jsx'
import GoldPlay, { Sparkles } from './GoldPlay.jsx'

export default function StartRemote() {
  const { ticket } = useParams(), code = useParams().code.toUpperCase()
  const nav = useNavigate()
  // A second remote joins a game that's already going, so there's nothing to set up.
  const live = useGame(code)?.live, joining = !!live && openingOf({ live })?.stage !== 'scan'
  const [had] = useState(() => isHost(code))
  const [state, setState] = useState('ready') // ready, busy, used, offline
  async function play() {
    // In the tap itself, or an iPhone keeps him quiet.
    if (!joining) hostSay('express', ORION.mirror, 'now')
    setState('busy')
    try {
      const key = await claim(code, ticket)
      if (!key) return setState(isHost(code) ? 'mine' : 'used')
      setHostKey(code, key)
      setRole(code, 'main')
      nav(`/gm/${code}${onPhone() ? `?me=${key}` : ''}`, { replace: true })
    } catch (e) { console.warn(e); setState('offline') }
  }
  // Coming back to this page later on the host's own phone: straight to the remote.
  if (state === 'mine') return <Navigate to={`/gm/${code}`} replace />
  if (state === 'used') return (
    <AskScreen key="used" scene="station" who="orion" name="Conductor Orion" look="tall mid" title="This code was already used">
      <p>On the computer, press “New code”. Then scan the new one.</p>
      <p>Here to play? Your code comes up on the TV soon.</p>
    </AskScreen>
  )
  return (
    <AskScreen key="ready" scene="station" who="orion" name="Conductor Orion" look="tall mid magic" title="You’re the host!" actions={<GoldPlay label={state === 'busy' ? 'One moment…' : 'Play'} disabled={state === 'busy'} onClick={play} />}>
      <Sparkles />
      <p>{joining ? 'This phone becomes a remote too. The computer keeps working.' : had ? 'This phone is your remote for the night.' : 'This phone becomes your remote for the night.'}</p>
      {state === 'offline' && <p role="alert" className="ask-saved">That didn’t go through. Check your internet and press play again.</p>}
    </AskScreen>
  )
}
