// The shared game clock. Timers on the TV, phones and game master panel all count
// from the database's clock, so a phone whose clock is a bit off still ends on time.
let offset = 0
export const now = () => Math.round(Date.now() + offset)
export function syncClock(serverNow, sentAt, gotAt) {
  if (typeof serverNow === 'number') offset = serverNow - (sentAt + gotAt) / 2
}
