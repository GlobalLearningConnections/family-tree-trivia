// The song studio: each song's two recordings (with and without the singer), its
// lyrics and their timings. All of it stays in THIS browser (IndexedDB) and is never
// uploaded, so load the songs in the browser that runs the TV on the night.
const DB = 'ftt-studio', STORE = 'songs'
let dbp
function db() {
  dbp ??= new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1)
    r.onupgradeneeded = () => r.result.createObjectStore(STORE)
    r.onsuccess = () => res(r.result)
    r.onerror = () => rej(r.error)
  })
  return dbp
}
const tx = async (mode, fn) => {
  const d = await db()
  return new Promise((res, rej) => {
    const t = d.transaction(STORE, mode), st = t.objectStore(STORE)
    const req = fn(st)
    t.oncomplete = () => res(req?.result)
    t.onerror = () => rej(t.error)
  })
}
export const studioKey = (code, title) => `${code}:${String(title).trim().toLowerCase()}`
export const loadStudio = (code, title) => tx('readonly', st => st.get(studioKey(code, title))).catch(() => undefined)
export async function saveStudio(code, title, patch) {
  const cur = (await loadStudio(code, title)) ?? {}
  const next = { ...cur, ...patch, updatedAt: Date.now() }
  await tx('readwrite', st => st.put(next, studioKey(code, title)))
  return next
}

// Each demo used to keep its own copy of our Jingle Bells. Songs belonging to a village are
// never touched: a village's code has 5 characters, a demo's has 6.
export const isDemoSong = key => /^PV[A-Z0-9]{4}:/.test(key)
export async function dropDemoSongs() {
  const keys = await tx('readonly', st => st.getAllKeys()).catch(() => [])
  for (const k of keys) if (isDemoSong(k)) await tx('readwrite', st => st.delete(k)).catch(() => {})
}

// Lyrics typed or pasted in, one line per row; timings kept where the text is unchanged.
export function setLyricText(rec, text) {
  const old = rec?.lines ?? []
  // Lines found by listening for the singer ("auto") keep their times in order,
  // so pasting the lyrics one line per sung phrase is all it takes.
  return text.split('\n').map(s => s.trim()).filter(Boolean).map((t, i) => ({ text: t, t: old[i]?.text === t || old[i]?.auto ? old[i].t : null, ...(old[i]?.text === t && old[i].words ? { words: old[i].words } : {}) }))
}

// Ready for the night: both recordings, every line timed, and a line for the team.
export function studioStatus(rec) {
  if (!rec?.vocal || !rec?.inst) return { ready: false, note: 'Add both recordings' }
  if (!rec.lines?.length) return { ready: false, note: 'Paste the lyrics' }
  if (rec.lines.some(l => l.t == null)) return { ready: false, note: 'Tap along to time the lyrics' }
  if (rec.sing == null) return { ready: false, note: 'Pick the line the team sings' }
  return { ready: true, note: 'Ready' }
}

// Where playback starts: a little before the first line shown, unless set by hand.
export const startOf = rec => rec.startAt ?? Math.max(0, (rec.lines[Math.max(0, rec.sing - 4)]?.t ?? 0) - 4)
// The singer fades just before the team's line; the band plays on until the next line.
export const dropOf = rec => Math.max(0, rec.lines[rec.sing].t - 0.35)
export const endOf = rec => (rec.lines[rec.sing + 1]?.t ?? rec.lines[rec.sing].t + 8) + 0.5

// "[01:02.50] Some words" → { text, t: 62.5 }. Lines without a time are skipped.
export function parseLrc(text) {
  const out = []
  for (const raw of text.split(/\r?\n/)) {
    const m = raw.match(/^\s*\[(\d+):(\d+(?:\.\d+)?)\]\s*(.*)$/)
    if (m && m[3].trim()) out.push({ text: m[3].trim(), t: Math.round((Number(m[1]) * 60 + Number(m[2])) * 100) / 100 })
  }
  return out.sort((a, b) => a.t - b.t)
}
