// Starting game night, shared by the Teams page and the train station on the village map.
import { buildDeck } from './deck.js'
import { startNight, isRunning } from './store.js'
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

// Asks the database first, so a game somebody already started on another device is
// never wiped. Says whether it started one or found one running.
export async function startFresh(data) {
  if (await isRunning(data.game.code)) return 'running'
  await startOver(data)
  return 'started'
}
