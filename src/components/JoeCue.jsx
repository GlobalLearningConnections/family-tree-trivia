import { useEffect } from 'react'
import { now } from '../lib/store.js'
import { sayJoe, stopJoe } from '../lib/narrator.js'
import { readyLine, spoken, FRESH_MS } from '../lib/joe.js'

const BASE = import.meta.env.BASE_URL
// Remembered for this tab, so refreshing the TV doesn't say it twice.
const KEY = 'ftt:joe-said'
let lastSaid = null
try { lastSaid = sessionStorage.getItem(KEY) } catch { /* private mode */ }

// On the TV: plays each sound board request once, on any screen, even before the game starts.
export default function JoeCue({ say }) {
  useEffect(() => {
    if (!say?.id || say.id === lastSaid) return
    lastSaid = say.id
    try { sessionStorage.setItem(KEY, say.id) } catch { /* private mode */ }
    if (now() - say.at > FRESH_MS) return
    if (say.stop) return stopJoe()
    const line = say.line && readyLine(say.line)
    if (line) sayJoe({ src: `${BASE}voice/joe/${line.id}.mp3`, text: line.text })
    else if (say.text) sayJoe({ src: say.url, text: spoken(say.text) })
  }, [say])
  return null
}
