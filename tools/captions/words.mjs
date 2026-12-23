// Writes down what every ready-made recording says: { "cast/jar-31": "31!" }.
//   node tools/captions/words.mjs > words.json
// Then tools/captions/times.py listens for when each word is said.
import { readFileSync, readdirSync } from 'node:fs'
import { createServer } from 'vite'

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const lib = name => vite.ssrLoadModule(`/src/lib/${name}.js`)
const { LINES, PRETEND, clipId, sayable } = await lib('castClips')
const { READY } = await lib('joe')
const { FATHER } = await lib('grandRide')
const { GOODNIGHT } = await lib('narrator')
const { MASCOTS } = await lib('mascots')
const have = dir => new Set(readdirSync(`public/voice/${dir}`).map(f => f.replace('.mp3', '')))
const words = {}

const cast = have('cast')
for (const all of [LINES, PRETEND]) for (const [who, lines] of Object.entries(all)) for (const l of lines) {
  const id = clipId(who, l)
  if (cast.has(id)) words[`cast/${id}`] = sayable(l)
}
for (const l of READY) words[`joe/${l.id}`] = l.text
for (const [k, f] of Object.entries(FATHER)) words[`ride/ride-${k}`] = f.text
const narrator = { ...JSON.parse(readFileSync('tools/captions/narrator.json')), 'awards-end': GOODNIGHT.line, ...Object.fromEntries(MASCOTS.map(m => ['team-' + m.id, `${m.name}!`])) }
for (const k of have('narrator')) if (narrator[k]) words[`narrator/${k}`] = narrator[k].replace(/\[[^\]]*\]\s*/g, '')
process.stdout.write(JSON.stringify(words, null, 1))
await vite.close()
process.exit(0)
