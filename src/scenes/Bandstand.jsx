import { Stage, Fit } from './Stage.jsx'

// Cardinal Carol-oke: the words of the song are on a giant page of the songbook, up on the
// bandstand stage. The song itself runs exactly as before (Studio, in Tv.jsx).
export default function Bandstand({ q, reveal, after, song, team }) {
  return (
    <Stage q={q} stop="carols" paintings={[['carols-3', true]]} hosted after={after}>
      <div className={`song-page ${reveal ? 'answered' : ''}`}>
        <Fit max={0.03} className="song-team">{reveal ? `🎵 ${q.song.title}` : q.prompt}</Fit>
        {song}
      </div>
      {team && <i className="song-ribbon" style={{ background: team.colour }} />}
    </Stage>
  )
}
