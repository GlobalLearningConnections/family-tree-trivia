// The data store the pages use. Online (Supabase) when the site is built with a
// database address, otherwise everything stays in this browser (tests, trying it out).
import * as local from './store-local.js'
import * as remote from './store-remote.js'
import { setHostKey, captureHostLink, rememberGame } from './keys.js'
import { isDemo } from './demoStore.js'
import { watching } from './watch.js'
export { isHost, gameMasterLink, gmRole, canDrive, onPhone } from './keys.js'
export { now } from './clock.js'

export const online = !!import.meta.env.VITE_SUPABASE_URL
const B = online ? remote : local
captureHostLink()
// The link can also arrive in a tab that already has the site open. Only the part after # changes
// then, so nothing reloads. This listens before the router does, so the page finds the key.
if (typeof window !== 'undefined') window.addEventListener('popstate', captureHostLink)

// Preview games (6-character codes starting PV) live only on the page showing them (demoStore.js), never online,
// so trying out a round can't touch a real village.
export const isPreview = isDemo
const by = code => (isPreview(code) ? local : B)
export const putPreview = doc => local.putGame(doc)
export const previewLive = code => local.liveNow(code)

export const subscribe = fn => { const a = B.subscribe(fn), b = B === local ? null : local.subscribe(fn); return () => { a(); b?.() } }
export async function createGame(g) {
  const r = await B.createGame(g)
  setHostKey(r.code, r.hostKey)
  rememberGame({ code: r.code, ...g })
  return r
}

export const loadGame = code => by(code).loadGame(code)
export const peek = code => (online && !isPreview(code) ? remote.peek(code) : undefined)
// Does this device's key open the village? 'ok', 'wrong', 'offline' (couldn't ask yet) or 'loading'.
export const keyState = code => (online && !isPreview(code) ? remote.keyState(code) : local.has(code) ? 'ok' : 'wrong')
export const loadByToken = token => B.loadByToken(token)
export const peekInvite = token => (online ? remote.peekInvite(token) : undefined)

export const updateGame = (code, ...a) => by(code).updateGame(code, ...a)
export const savePlayer = (code, ...a) => by(code).savePlayer(code, ...a)
export const saveProfile = (code, ...a) => by(code).saveProfile(code, ...a)
export const removePlayer = (code, ...a) => by(code).removePlayer(code, ...a)
export const addLink = (code, ...a) => by(code).addLink(code, ...a)
export const removeLink = (code, ...a) => by(code).removeLink(code, ...a)
export const saveSub = (code, ...a) => by(code).saveSub(code, ...a)
export const removeSub = (code, ...a) => by(code).removeSub(code, ...a)
export const setTeams = (code, ...a) => by(code).setTeams(code, ...a)
export const startNight = (code, ...a) => by(code).startNight(code, ...a)
// Tonight's questions, without starting the game over.
export const saveDeck = (code, ...a) => by(code).saveDeck(code, ...a)
export const swapQuestion = (code, ...a) => by(code).swapQuestion(code, ...a)
export const planRound = (code, ...a) => by(code).planRound(code, ...a)
// Is game night going right now? Asks the database, not this screen's copy.
export const isRunning = code => by(code).isRunning(code)

export const meProfile = (...a) => B.meProfile(...a)
export const meSub = (...a) => B.meSub(...a)
export const meRemoveSub = (...a) => B.meRemoveSub(...a)
export const uploadPhoto = (...a) => B.uploadPhoto(...a)
export const saveState = key => B.saveState(key)

// A frame that only watches never moves the game.
export const setLive = (code, ...a) => watching ? Promise.resolve() : by(code).setLive(code, ...a)
// Moves the night on from the screen this remote was looking at. If the host's other remote
// already moved it, nothing happens.
export const moveLive = (code, ...a) => watching ? Promise.resolve() : by(code).moveLive(code, ...a)
// One player's own line, for the host's computer to help with (lib/phoneLine.js). Never saved.
export const openLine = (code, ...a) => by(code).openLine(code, ...a)
export const answer = (code, ...a) => by(code).answer(code, ...a)
// The host's one-time code: gives back the game master key, or null if it's been used.
export const claim = (code, ...a) => by(code).claim(code, ...a)
export const join = (code, ...a) => by(code).join(code, ...a)
export const teamPick = (code, ...a) => by(code).teamPick(code, ...a)
export const vote = (code, ...a) => by(code).vote(code, ...a)
export const placeBet = (code, ...a) => by(code).placeBet(code, ...a)
export const say = (code, ...a) => by(code).say(code, ...a)
export const recordJoe = (code, ...a) => by(code).recordJoe(code, ...a)
export const recordCast = (code, ...a) => by(code).recordCast(code, ...a)
export const joeStatus = code => by(code).joeStatus(code)
export const adjustScore = (code, ...a) => by(code).adjustScore(code, ...a)
export const board = (code, ...a) => by(code).board(code, ...a)
