import { useEffect, useRef } from 'react'
import { Soundtrack as Player, sceneFor, musicOn, musicVolume } from '../lib/soundtrack.js'

// The night's background music on the TV. `id` changes with every new screen.
export default function Soundtrack({ game, step, q, id }) {
  const player = useRef(null)
  const on = musicOn(game), volume = musicVolume(game)
  useEffect(() => {
    if (!on) return
    player.current = new Player()
    return () => { player.current?.close(); player.current = null }
  }, [on])
  useEffect(() => { player.current?.setVolume(volume) }, [on, volume])
  useEffect(() => { player.current?.show(sceneFor(step, q)) }, [on, id]) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}
