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
}

export function stopPictures(id) {
  const base = import.meta.env.BASE_URL
  const n = PAINTED[id] ?? 0
  if (n) return Array.from({ length: n }, (_, i) => `${base}art/stops/${id}-${i + 1}.jpg`)
  const s = STOPS.find(x => x.id === id)
  return s ? [`${base}art/${s.art}.jpg`] : []
}

// The painted station with an empty track, where the drawn train pulls in.
export const stationTrack = () => `${import.meta.env.BASE_URL}art/stops/express-2.jpg`
