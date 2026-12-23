// The landscape paintings for each stop, shown on its page and when the train arrives
// on game night. Files live in public/art/stops/<stop id>-<n>.jpg. A stop with none yet
// uses its close-up from the village paintings.
import { STOPS } from './challenges.js'

export const PAINTED = {
  // filled in as paintings are added, e.g. letters: 3
  express: 2,
  letters: 3,
  lightup: 3,
  trim: 3,
  tales: 3,
  jar: 3,
  portraits: 3,
  globe: 3,
  carols: 3,
}

// When a painting is replaced, bump its number here so browsers and phones fetch
// the new one instead of showing the copy they saved earlier.
const REVISED = { 'mailbox-2': 2, 'mailbox-1': 2, 'tales-3': 2, 'northpole-1': 2, 'northpole-2': 2, 'northpole-3': 2 }

// Three pictures for every stop's page. The station's third shows the train rolling in. The
// snowball and mailbox borrow close-ups of the village paintings until they get their own.
const PAGE = {
  express: ['stops/express-1', 'stops/express-3', 'stops/express-2'],
  snowball: ['stops/snowball-1', 'stops/snowball-2', 'village'],
  mailbox: ['stops/mailbox-1', 'stops/mailbox-3', 'stops/mailbox-2'],
  northpole: ['stops/northpole-1', 'stops/northpole-2', 'stops/northpole-3'],
}

const version = f => (REVISED[f] ? `?v=${REVISED[f]}` : '')

export const stopArt = name => `${import.meta.env.BASE_URL}art/stops/${name}.jpg${version(name)}`

// `frozen` is the North Pole before the Golden Key is won (isFrozen in night.js): its castle is
// still locked in ice.
export function stopPictures(id, frozen = false) {
  const base = import.meta.env.BASE_URL
  if (PAGE[id]) return PAGE[id].map(f => (frozen && f === 'stops/northpole-1' ? 'stops/northpole-frozen' : f)).map(f => `${base}art/${f}.jpg${version(f.replace('stops/', ''))}`)
  const n = PAINTED[id] ?? 0
  if (n) return Array.from({ length: n }, (_, i) => {
    const f = `${id}-${i + 1}`
    return `${base}art/stops/${f}.jpg${version(f)}`
  })
  const s = STOPS.find(x => x.id === id)
  return s ? [`${base}art/${s.art}.jpg`] : []
}

// The painted station with an empty track, where the drawn train pulls in.
export const stationTrack = () => `${import.meta.env.BASE_URL}art/stops/express-2.jpg`
