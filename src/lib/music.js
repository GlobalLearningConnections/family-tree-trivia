// Where Cardinal Carol-oke's music comes from. Spotify and Apple Music open the song
// in their own app (their rules don't allow games to play music inside them).
// YouTube plays inside the game with YouTube's own embedded player, which stops by
// itself at the pause time.
export const MUSIC_APPS = [
  { id: 'spotify', label: 'Spotify' },
  { id: 'apple', label: 'Apple Music' },
  { id: 'youtube', label: 'YouTube' },
]
export const appOf = settings => MUSIC_APPS.find(a => a.id === settings?.musicApp) ?? MUSIC_APPS[0]

export function youtubeId(link = '') {
  const m = String(link).match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([A-Za-z0-9_-]{11})/)
  return m ? m[1] : null
}

const linkApp = link => /spotify\.com/.test(link) ? 'spotify' : /music\.apple\.com/.test(link) ? 'apple' : youtubeId(link) ? 'youtube' : null

// The song's own link if it's for the chosen app; otherwise a search in that app.
export function songLink(song, app) {
  if (song.link && linkApp(song.link) === app) return song.link
  const q = encodeURIComponent(`${song.title} ${song.artist ?? ''}`.trim())
  if (app === 'apple') return `https://music.apple.com/search?term=${q}`
  if (app === 'youtube') return `https://www.youtube.com/results?search_query=${q}`
  return `https://open.spotify.com/search/${q}`
}

// "1:05" or "65" → 65 seconds; anything else → null.
export function pauseSeconds(text = '') {
  const t = String(text).trim()
  let m = t.match(/^(\d+):([0-5]\d)$/)
  if (m) return Number(m[1]) * 60 + Number(m[2])
  m = t.match(/^\d+$/)
  return m ? Number(t) : null
}
export const fmtTime = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

// Is this song set up? YouTube needs a video link and a pause time; Spotify and Apple
// Music just need a pause time (the link is optional, a search opens otherwise).
export function songStatus(song, app) {
  const hasPause = pauseSeconds(song.pause) != null
  if (app === 'youtube' && !youtubeId(song.link)) return { ready: false, note: 'Paste a YouTube link' }
  if (!hasPause) return { ready: false, note: 'Set the pause time' }
  return { ready: true, note: 'Ready' }
}
