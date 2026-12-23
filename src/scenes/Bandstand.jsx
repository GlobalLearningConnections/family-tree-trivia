import { Stage, Fit } from './Stage.jsx'
import { mascotOf, mascotArt } from '../lib/mascots.js'
import { teamArt } from '../lib/challenges.js'
import './bandstand.css'

// Cardinal Carol-oke, like a night at the musical theatre: the song's name is on a lit sign
// over the stage, the singing team's mascots are the chorus, and the words run along the
// bottom in big letters. The song itself runs in Studio (Tv.jsx).
export default function Bandstand({ q, reveal, after, song, team, crew }) {
  const m = mascotOf(team?.name, crew?.game)
  // One mascot for each person singing, as long as they fit on the stage.
  const n = Math.max(3, Math.min(5, team?.members?.length ?? 3))
  return (
    <Stage q={q} stop="carols" paintings={[['carols-3', true]]} hosted className={`sing-stage ${reveal ? 'answered' : ''}`} after={after}>
      <div className="song-sign"><Fit as="h2" max={0.044}>{q.song.title}</Fit></div>
      {team && (
        <div className="chorus" style={{ '--n': n }} role="img" aria-label={team.name}>
          {Array.from({ length: n }, (_, i) => (
            <div key={i} className="singer" style={{ '--i': i }}><img src={m ? mascotArt(m, i) : teamArt(team.name, crew?.game)} alt="" /></div>
          ))}
        </div>
      )}
      <div className="surtitles">{song}</div>
    </Stage>
  )
}
