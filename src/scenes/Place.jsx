import { teamArt } from '../lib/challenges.js'
import { stopArt } from '../lib/stopArt.js'
import './finale.css'

// The parts every scene of the finale is made of: an existing painting with a few pieces
// drawn over it.
export const Place = ({ painting, className = '', children, after }) => (
  <div className={`scene-set finale ${className}`}>
    <div className="stage"><div className="stage-paint"><img src={stopArt(painting)} alt="" /></div>{children}</div>
    {after}
  </div>
)
export const Title = ({ kicker, children, className = '' }) => (
  <div className={`finale-title ${className}`}>{kicker && <span>{kicker}</span>}<strong>{children}</strong></div>
)
export const Mascot = ({ team, game, className = '', style }) => <img className={`finale-mascot ${className}`} style={style} src={teamArt(team, game)} alt={team.name} />
