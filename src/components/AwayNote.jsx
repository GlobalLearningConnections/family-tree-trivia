import { isAway } from '../lib/family.js'
import { teamLabel } from '../lib/teams.js'

// Tells a game master who can't come, and what that changed on the teams.
export default function AwayNote({ data }) {
  const { players, teams } = data
  const away = players.filter(isAway)
  if (!away.length) return null
  const change = p => {
    const i = teams?.findIndex(t => t.id === p.spot?.team) ?? -1
    if (i < 0) return null
    const label = teamLabel(teams[i], i)
    if (!p.spot.captain) return `now off ${label}`
    const cap = players.find(x => x.id === teams[i].captain)
    return cap ? `was captain of ${label}. ${cap.name} is captain now` : `was captain of ${label}, which needs a new captain`
  }
  // A team whose only phone can't come has nothing to answer on.
  const quiet = (teams ?? []).filter(t => away.some(p => p.spot?.team === t.id) && t.members.length > 0 && t.members.every(m => players.find(p => p.id === m)?.noPhone))
  return (
    <div className="away-note" role="status">
      <strong>Can't come:</strong>
      <ul>{away.map(p => <li key={p.id}><strong>{p.name}</strong>{change(p) && ` (${change(p)})`}</li>)}</ul>
      {quiet.map(t => <p key={t.id} className="warn-line" style={{ marginBottom: 0 }}>{teamLabel(t, teams.indexOf(t))} has no phone to answer on now. Move someone with a phone onto it.</p>)}
    </div>
  )
}
