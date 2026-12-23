import { useParams, Link } from 'react-router-dom'
import { useInvite } from '../lib/useGame.js'
import { meProfile, meSub, meRemoveSub } from '../lib/store.js'
import { inGame } from '../lib/challenges.js'
import { factsOf } from '../lib/ask.js'
import SaveStatus from '../components/SaveStatus.jsx'
import Garland from '../components/Garland.jsx'
import Ask from '../components/Ask.jsx'
import { PhotoPick, KindSection, memoryKinds } from '../components/FactFields.jsx'

export default function Me() {
  const { token } = useParams()
  const data = useInvite(token)
  if (data === undefined) return <div className="scene" />
  const mine = token.startsWith('my:')
  if (!data && mine) return <div className="scene"><div className="wrap"><div className="paper">We couldn't open your profile. <Link to="/family">Log in and pick your name</Link></div></div></div>
  if (!data && token.startsWith('qr:')) return <div className="scene"><div className="wrap"><div className="paper">We couldn't open your page. Scan the family's QR code again and tap your name.</div></div></div>
  if (!data) return <div className="scene"><div className="wrap"><div className="paper">This invite link isn't working. Ask whoever sent it for a fresh one.</div></div></div>
  const { game, me, subs } = data
  if (me.memorial) return <MemoryPage token={token} game={game} p={me} subs={subs.filter(s => s.about === me.id)} />
  return <Ask token={token} data={data} />
}

// The page for someone the family has lost, opened by a game master from Invites.
function MemoryPage({ token, game, p, subs }) {
  const pr = p.profile ?? {}
  const save = patch => meProfile(token, p.id, patch)
  const setP = k => e => save({ profile: { [k]: e.target.value } })
  return (
    <div className="scene">
      <div className="lights" aria-hidden="true"><Garland count={44} strip /></div>
      <div className="wrap" style={{ maxWidth: 720 }}>
        <h1>✦ Remembering {p.name}</h1>
        <SaveStatus token={token} />
        <p style={{ textShadow: '0 2px 8px #000' }}>{p.name} is part of the {game.family} Christmas Village. Anything you add here becomes a gentle question in {p.name}'s honour, and the TV shows "In loving memory of {p.name}" with it. {p.name} isn't on a team. Everything is optional and saves as you type.</p>
        <div className="paper memory-box">
          <h2>{inGame('ice') ? `${p.name}'s favourites` : `Photos of ${p.name}`}</h2>
          {/* Someone we're remembering has their favourites asked about only in Thin Ice. */}
          {inGame('ice') && <>
            <p className="muted small">For Thin Ice.</p>
            <div className="grid2">
              <div><label htmlFor="fs">Favourite Christmas song</label><input id="fs" value={pr.favSong ?? ''} onChange={setP('favSong')} /></div>
              <div><label htmlFor="fm">Favourite Christmas movie</label><input id="fm" value={pr.favMovie ?? ''} onChange={setP('favMovie')} /></div>
              <div><label htmlFor="ff">Favourite holiday food</label><input id="ff" value={pr.favFood ?? ''} onChange={setP('favFood')} /></div>
              <div><label htmlFor="ft">Favourite tradition</label><input id="ft" value={pr.favTradition ?? ''} onChange={setP('favTradition')} /></div>
            </div>
          </>}
          <div className="grid2" style={{ marginTop: 8 }}>
            <PhotoPick code={game.code} id="ph" label={`A photo of ${p.name}`} value={pr.photo} onPick={v => save({ profile: { photo: v } })} />
            <PhotoPick code={game.code} id="pbaby" shape="oval" label="A baby photo (for Baby, It’s Cold Outside)" value={pr.babyPhoto} onPick={v => save({ profile: { babyPhoto: v } })} />
            <PhotoPick code={game.code} id="pglobe" label={`One clear photo of just ${p.name}, funny or from long ago (for Snow Globe Memories)`} value={pr.globePhoto} onPick={v => save({ profile: { globePhoto: v } })} />
          </div>
        </div>
        <div className="paper memory-box">
          <h2>Memories of {p.name}</h2>
          {memoryKinds(p.name).map(k => <KindSection key={k.id} draftKey={`fact:${token}:${p.id}:${k.id}`} k={k} lost={p.name} max={game.settings.factsPerPerson ?? 3} mine={factsOf(subs, p.id, k.id)}
            onSave={(id, data) => meSub(token, { id, kind: k.id, about: p.id, by: p.id, data })} onRemove={id => meRemoveSub(token, id)} />)}
        </div>
      </div>
    </div>
  )
}
