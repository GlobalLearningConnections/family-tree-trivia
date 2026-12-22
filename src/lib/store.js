// The data store the pages use. Online (Supabase) when the site is built with a
// database address, otherwise everything stays in this browser (tests, trying it out).
import * as local from './store-local.js'
import * as remote from './store-remote.js'
import { setHostKey, captureHostLink, hostedGames, rememberGame } from './keys.js'
export { isHost, gameMasterLink, gmRole, canDrive } from './keys.js'
export { now } from './clock.js'

export const online = !!import.meta.env.VITE_SUPABASE_URL
const B = online ? remote : local
captureHostLink()

export const subscribe = fn => B.subscribe(fn)
export async function createGame(g) {
  const r = await B.createGame(g)
  setHostKey(r.code, r.hostKey)
  rememberGame({ code: r.code, ...g })
  return r
}
export const myGames = () => hostedGames()

export const loadGame = code => B.loadGame(code)
export const peek = code => (online ? remote.peek(code) : undefined)
export const loadByToken = token => B.loadByToken(token)
export const peekInvite = token => (online ? remote.peekInvite(token) : undefined)

export const updateGame = (...a) => B.updateGame(...a)
export const savePlayer = (...a) => B.savePlayer(...a)
export const removePlayer = (...a) => B.removePlayer(...a)
export const addLink = (...a) => B.addLink(...a)
export const removeLink = (...a) => B.removeLink(...a)
export const saveSub = (...a) => B.saveSub(...a)
export const removeSub = (...a) => B.removeSub(...a)
export const setTeams = (...a) => B.setTeams(...a)
export const startNight = (...a) => B.startNight(...a)

export const meProfile = (...a) => B.meProfile(...a)
export const meSub = (...a) => B.meSub(...a)
export const meRemoveSub = (...a) => B.meRemoveSub(...a)
export const uploadPhoto = (...a) => B.uploadPhoto(...a)
export const saveState = key => B.saveState(key)

export const setLive = (...a) => B.setLive(...a)
export const answer = (...a) => B.answer(...a)
export const vote = (...a) => B.vote(...a)
export const placeBet = (...a) => B.placeBet(...a)
export const adjustScore = (...a) => B.adjustScore(...a)
export const board = (...a) => B.board(...a)
