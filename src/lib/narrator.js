// The storybook narrator: a warm, old-fashioned British voice that reads out what's
// on the TV. The lines are recorded ahead of time (public/voice/narrator), so they
// sound the same on every laptop. One line plays at a time.
import { duckFor } from './voice.js'
import { MASCOTS } from './mascots.js'
import { helloOf } from './hosts.js'

const BASE = import.meta.env.BASE_URL
const V = 6
let audio = null
let last = ''
let joe = null // the sound board line being said now
let hush = () => {} // stops the character who is talking, so Joe can step in
let queued = null // a screen's line, waiting for it to finish
let visit = null // he has swept in for this line: { src, timer }

// He sweeps in on a gust of snow for his longer lines (components/FatherChristmas.jsx), and
// waits this long to speak, so he's there when he does. Inside a stop the talking belongs to
// its own character, and a team's name or the Golden Key is about what's on the screen, so for
// anything there he's only a voice.
export const SWEEP_MS = 700
export const sweepsIn = key => /^(lobby|boarding|northpole|awards)$|(^|\+)train-go$/.test(key)

export const LINES = new Set(['lobby', 'boarding', 'intro', 'reveal', 'mailbox', 'key', 'northpole', 'awards', 'awards-end',
  'stop-letters', 'stop-lightup', 'stop-trim', 'stop-tales', 'stop-jar', 'stop-portraits', 'stop-globe', 'stop-carols', 'stop-likely', 'stop-ice', 'stop-snowball',
  'q-letters', 'q-letters-mem', 'q-lightup', 'q-trim', 'q-trim-height', 'q-tales', 'q-jar', 'q-portraits', 'q-globe', 'q-likely', 'q-ice', 'q-snowball',
  'train-lead', 'train-tie', 'train-go', ...MASCOTS.map(m => 'team-' + m.id)])

// His recording of a team's name, if it's one of the standard mascots.
export const teamClip = name => {
  const m = MASCOTS.find(x => x.name.toLowerCase() === (name ?? '').trim().toLowerCase())
  return m ? `${BASE}voice/narrator/team-${m.id}.mp3?v=${V}` : null
}

// His recording of the plain question at a stop, such as "Who wrote this letter?"
export const plainAsk = q => {
  const key = q.stop === 'letters' && q.remembering ? 'q-letters-mem' : q.by === 'height' ? 'q-trim-height' : 'q-' + q.stop
  return LINES.has(key) ? `${BASE}voice/narrator/${key}.mp3?v=${V}` : null
}

// The very last words of the night, after the awards.
export const GOODNIGHT = { line: 'Merry Christmas to all, and to all a good night!', src: `${BASE}voice/narrator/awards-end.mp3?v=${V}` }

export const narratorOn = game => game?.settings?.narrator !== false

// The stops whose own character asks the question.
const ASKS_ITSELF = new Set(['tales', 'jar', 'portraits', 'globe', 'letters', 'trim', 'snowball'])

// Their names out loud, if every one is recorded and there are only a few.
function teamClips(leaders) {
  const names = leaders.map(t => MASCOTS.find(m => m.name.toLowerCase() === (t.name ?? '').trim().toLowerCase()))
  return names.length <= 3 && names.every(Boolean) ? names.map(m => 'team-' + m.id) : []
}

// "And our Conductors are... The Penguins! Great job, Conductors! Now, lead us to our next
// stop!" Put together from short clips. A team name we have no recording of is left for the
// screen to show. How the cars line up is explained once, in the how-to-play line.
export function trainLine(leaders = []) {
  const said = teamClips(leaders)
  const open = leaders.length > 1 ? ['train-tie'] : said.length ? ['train-lead'] : []
  return [...open, ...said, 'train-go'].join('+')
}

// Which line goes with a TV screen. Carol-oke questions have music instead. A line can be
// several clips joined with "+", played one after another.
export function lineFor(step, q, leaders) {
  if (!step) return null
  if (step.type === 'train') return trainLine(leaders)
  if (step.type === 'map') return teamClips(leaders ?? []).join('+') || null // whoever is choosing
  if (step.type === 'stop') return 'stop-' + step.stop
  if (step.type === 'q') {
    if (q?.stop === 'letters' && q.remembering?.length) return 'q-letters-mem'
    if (!q || q.kind === 'sing' || ASKS_ITSELF.has(q.stop) || helloOf(q).length) return null
    return 'q-' + q.stop
  }
  if (step.type === 'reveal') return q?.kind === 'sing' ? null : 'reveal'
  if (step.type === 'mailbox') return null // Pip's
  if (step.grand) {
    if (step.type === 'key') return ['key', ...teamClips(leaders ?? [])].join('+')
    if (['rest', 'home', 'verdict', 'gates'].includes(step.type)) return null
  }
  return step.type
}

// Play a line once for this screen. `id` keeps a refresh or re-render from repeating it.
export function narrate(key, id) {
  if (!key || !key.split('+').every(k => LINES.has(k)) || id === last) return
  last = id
  if (joe) { queued = key; return }
  playLine(key)
}

function playLine(key) {
  stopNarrator()
  const clips = key.split('+').map(k => {
    const a = new Audio(`${BASE}voice/narrator/${k}.mp3?v=${V}`)
    a.preload = 'auto'
    return a
  })
  const me = visit = sweepsIn(key) ? { src: clips[0].src } : null
  const over = () => { if (visit === me) visit = null }
  const play = i => {
    const a = audio = clips[i]
    if (me) me.src = a.src
    duckFor(a)
    const next = () => { if (audio !== a) return; if (clips[i + 1]) play(i + 1); else over() }
    a.addEventListener('ended', next, { once: true })
    a.addEventListener('error', next, { once: true })
    // A clip that won't load is skipped. If the sound isn't unlocked yet, none of them play.
    a.play().catch(e => { if (e?.name === 'NotSupportedError') next(); else over() })
  }
  if (me) me.timer = setTimeout(() => { me.timer = null; play(0) }, SWEEP_MS)
  else play(0)
}

export function stopNarrator() {
  queued = null
  if (joe) return // turning the narrator off, or leaving a screen, doesn't cut off the sound board
  if (visit?.timer) { clearTimeout(visit.timer); last = '' } // he hadn't said a word yet
  visit = null
  if (audio) { audio.pause(); audio = null }
}
// Where he is in the recording being heard, for his mouth. Null when he's quiet.
export const narratorSpeaks = () => (audio && !audio.paused && !audio.ended ? { who: 'father', src: audio.src, seconds: audio.currentTime } : null)
// The line he has swept in for, from just before he speaks until he's finished.
export const visiting = () => (joe ? { src: joe.browser ? null : audio?.src, asked: true } : visit && { src: visit.src })
export const narratorBusy = () => !!joe || !!visit?.timer || (!!audio && !audio.paused && !audio.ended)

// ---- Father Christmas's sound board ----
// Says a line right now, over whatever the narrator or a host was saying. A new screen's
// line waits until he's done. If the recording won't play, the browser's voice says it.
export const onJoe = fn => { hush = fn }
export function sayJoe({ src, text }) {
  const next = queued
  stopJoe()
  stopNarrator()
  queued = next
  if ('speechSynthesis' in window) window.speechSynthesis.cancel()
  const me = joe = { timer: null }
  hush()
  const done = () => {
    if (joe !== me) return
    clearTimeout(me.timer)
    joe = null
    const k = queued
    queued = null
    if (k) playLine(k)
  }
  const browserVoice = () => {
    if (joe !== me || me.browser) return
    me.browser = true
    clearTimeout(me.timer)
    if (audio) { audio.pause(); audio = null }
    if (!('speechSynthesis' in window) || !text) return done()
    const u = new SpeechSynthesisUtterance(text)
    const voices = window.speechSynthesis.getVoices()
    u.voice = voices.find(v => /en[-_]GB/i.test(v.lang) && /daniel|george|ryan|arthur|male/i.test(v.name) && !/female/i.test(v.name)) ?? voices.find(v => /en[-_]GB/i.test(v.lang)) ?? null
    u.rate = 0.9; u.pitch = 0.8
    u.onend = u.onerror = done
    window.speechSynthesis.speak(u)
    // Some browsers never say when they've finished.
    me.timer = setTimeout(done, 4000 + text.length * 110)
  }
  if (!src) return browserVoice()
  const a = audio = new Audio(src)
  duckFor(a)
  a.onended = done
  a.onerror = browserVoice
  a.onplaying = () => clearTimeout(me.timer)
  me.timer = setTimeout(browserVoice, 7000)
  a.play().catch(e => (e?.name === 'NotAllowedError' ? done() : browserVoice()))
}

export function stopJoe() {
  if (!joe) return
  clearTimeout(joe.timer)
  if (joe.browser) window.speechSynthesis.cancel()
  joe = null
  queued = null
  if (audio) { audio.pause(); audio = null }
}
