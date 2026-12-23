// Starting game night, the old way (Teams, step 6). The village map's station uses lib/opening.js.
import { buildDeck } from './deck.js'
import { startNight } from './store.js'
import { playing } from './family.js'
import { isGM } from './teams.js'

// What still needs doing before the game can start.
export function readiness(data) {
  const teams = data.teams ?? []
  const questions = buildDeck(data).length
  const noCaptain = teams.filter(t => !t.captain).length
  const empty = teams.filter(t => !t.members.length).length
  // Coming, but not on a team: perhaps they couldn't come and now they can.
  const loose = teams.length ? playing(data.players ?? []).filter(p => !isGM(p) && !teams.some(t => t.members.includes(p.id))) : []
  return { questions, noCaptain, empty, loose, ready: teams.length > 0 && questions > 0 && empty === 0 }
}

export const startOver = data => startNight(data.game.code, buildDeck(data, Date.now() % 100000))
