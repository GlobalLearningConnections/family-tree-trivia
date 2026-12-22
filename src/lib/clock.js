// The shared game clock. Timers on the TV, phones and game master panel all count
// from the database's clock, so a phone whose clock is a bit off still ends on time.
let offset = 0
// A round preview can hold or speed up its own clock: { at, from, rate }. Never set on the night.
let warp = null
export const now = () => Math.round(warp ? warp.at + (Date.now() - warp.from) * warp.rate : Date.now() + offset)
export function syncClock(serverNow, sentAt, gotAt) {
  if (typeof serverNow === 'number') offset = serverNow - (sentAt + gotAt) / 2
}
export const setWarp = w => { warp = w }
export const clockHeld = () => warp?.rate === 0
