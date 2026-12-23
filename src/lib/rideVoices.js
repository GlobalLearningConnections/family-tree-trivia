// Father Christmas saying everybody's names. They're recorded privately for this family, like
// castLive.js, while people are still getting on the train, and kept here until he needs them.
import { useEffect } from 'react'
import { isHost, recordJoe } from './store.js'
import { makeAsker } from './castLive.js'
import { levelBlob } from './level.js'
import { nameLines, pausesIn, rideOn, isRide } from './grandRide.js'
import { isOpening, openingOf } from './opening.js'
import { narratorOn } from './narrator.js'

const ready = new Map() // text -> { src, seconds, pauses }
export const namesClip = text => ready.get(text) ?? null

async function load(url) {
  const res = await fetch(url)
  if (!res.ok) return null
  const blob = await levelBlob(await res.blob())
  const buf = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(await blob.arrayBuffer())
  return { src: URL.createObjectURL(blob), seconds: buf.duration, pauses: pausesIn(buf.getChannelData(0), buf.sampleRate) }
}
const askers = new Map()
const askerFor = code => {
  if (!askers.has(code)) askers.set(code, makeAsker((_, text) => recordJoe(code, text), load))
  return askers.get(code)
}

// From the moment the players' code is up. A name that changes only redoes its own line.
export function useRideVoices(data, on) {
  const soon = on && !!data?.live && rideOn(data.game) && narratorOn(data.game) && isHost(data.game.code) && ((isOpening(data) && openingOf(data).stage === 'join') || (isRide(data) && !data.live.rulesAt))
  const code = data?.game?.code, texts = soon ? nameLines(data.players).map(l => l.text) : []
  const key = texts.join('\n')
  useEffect(() => {
    if (!key) return
    // A little wait, so a list that's still being changed isn't recorded over and over.
    const t = setTimeout(() => { for (const text of key.split('\n')) if (!ready.has(text)) askerFor(code)('father', text)?.then(clip => clip && ready.set(text, clip)) }, 2500)
    return () => clearTimeout(t)
  }, [key, code])
}
