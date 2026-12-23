// Changes to a person that touch more than their own row.
import { savePlayer, setTeams } from './store.js'

// Who wrote a fact that a game master filled in for somebody. Never the person's own id:
// a fact they sent themselves takes their name off the family QR code's list.
export const BY_GM = 'gm'

// A game master comes off their team; everyone else keeps their spot.
export function setRole({ game, teams }, p, role) {
  savePlayer(game.code, { id: p.id, role })
  if (role === 'gm' && teams?.some(t => t.members.includes(p.id))) setTeams(game.code, teams.map(t => ({ ...t, members: t.members.filter(m => m !== p.id), fixed: (t.fixed ?? []).filter(m => m !== p.id), captain: t.captain === p.id ? null : t.captain })))
}
