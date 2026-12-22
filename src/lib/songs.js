// Cardinal Carol-oke: the music plays from the game master's own music app. The game
// only keeps each song's title, a link to open it, and a note on where to pause.
// No lyrics or recordings live in the game.
export const DEFAULT_SONGS = [
  'It’s Beginning to Look a Lot Like Christmas',
  'Santa Claus Is Coming to Town',
  'Jingle Bells',
  'White Christmas',
  'All I Want for Christmas Is You',
  'Holly Jolly Christmas',
  'Santa Baby',
  'Have Yourself a Merry Little Christmas',
  'Christmas (Baby Please Come Home)',
  'Silent Night',
  'Blue Christmas',
  'I’ll Be Home for Christmas',
].map(title => ({ title, artist: 'Michael Bublé', link: '', pause: '' }))

export const songsOf = settings => (settings?.songs?.length ? settings.songs : DEFAULT_SONGS).filter(s => s.title?.trim())

export const STARS = ['1', '2', '3', '4', '5']

// Everyone NOT on the singing team rates 1-5 stars. Late or missing votes simply
// don't count; if nobody rated them, they get a friendly 3.
export function singScore(q, team, votes = {}) {
  if (!team) return { avg: 0, count: 0, points: 0 }
  const mine = new Set(team.members ?? [])
  const vals = Object.entries(votes).filter(([p, v]) => !mine.has(p) && STARS.includes(v)).map(([, v]) => Number(v))
  if (!vals.length) return { avg: 3, count: 0, points: 3 }
  const avg = vals.reduce((a, b) => a + b, 0) / vals.length
  return { avg, count: vals.length, points: Math.round(avg) }
}
