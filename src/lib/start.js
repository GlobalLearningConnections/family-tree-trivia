// Starting game night, shared by the Teams page and the train station on the village map.
import { buildDeck } from './deck.js'
import { startNight, isRunning } from './store.js'

// What still needs doing before the game can start.
export function readiness(data) {
  const teams = data.teams ?? []
  const questions = buildDeck(data).length
  const noCaptain = teams.filter(t => !t.captain).length
  const empty = teams.filter(t => !t.members.length).length
  return { questions, noCaptain, empty, ready: teams.length > 0 && questions > 0 && empty === 0 }
}

export const startOver = data => startNight(data.game.code, buildDeck(data, Date.now() % 100000))

// Asks the database first, so a game somebody already started on another device is
// never wiped. Says whether it started one or found one running.
export async function startFresh(data) {
  if (await isRunning(data.game.code)) return 'running'
  await startOver(data)
  return 'started'
}
