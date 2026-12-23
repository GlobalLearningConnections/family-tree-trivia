// The characters who face the front and move (components/Character.jsx). Their parts are cut
// from one painting each by tools/puppets/build.py. To put one back to the still painting,
// take them out of LIVE.
import { useEffect, useState } from 'react'
import book from './puppets.json'

export const LIVE = ['flashbulb', 'crier', 'pip', 'figgy', 'flipflop', 'hoot', 'tilly', 'puff', 'wick', 'bristle']

const nameOf = art => art.split('/').pop()
export const picturesOf = ({ parts, faces }) => [
  ...parts.map(p => p.id),
  ...faces.flatMap(f => ['white', 'iris', 'lids', 'half', 'open'].map(k => (f.who ? `${f.who}-${k}` : k))),
]
const srcOf = name => (id, who) => `${import.meta.env.BASE_URL}art/front/${name}/${who ? `${who}-` : ''}${id}.webp?v=${book[name].v}`

const packed = new Map() // name => { pictures, done }. The pictures are kept, so they stay loaded.
function pack(name) {
  if (!packed.has(name)) {
    const entry = { done: false }
    const src = srcOf(name)
    entry.pictures = picturesOf(book[name]).map(id => Object.assign(new Image(), { src: src(id) }))
    entry.ready = Promise.all(entry.pictures.map(i => i.decode())).then(() => { entry.done = true })
    entry.ready.catch(() => packed.delete(name)) // the next time they come on, try again
    packed.set(name, entry)
  }
  return packed.get(name)
}

// Collects everybody before they're needed, so nobody changes in front of the audience.
export const packPuppets = () => LIVE.forEach(name => pack(name).ready.catch(() => {}))

// The moving character for a painting, or null while it isn't ready or there is none.
export function usePuppet(art) {
  const name = nameOf(art)
  const live = LIVE.includes(name)
  const [ready, setReady] = useState(() => live && !!packed.get(name)?.done)
  useEffect(() => {
    if (!live || ready) return
    let on = true
    pack(name).ready.then(() => on && setReady(true), () => {})
    return () => { on = false }
  }, [name, live, ready])
  return live && ready ? { name, src: srcOf(name), turn: LIVE.indexOf(name), ...book[name] } : null
}

// Everyone standing still, for crowds.
export const stillOf = art => (LIVE.includes(nameOf(art)) ? `${import.meta.env.BASE_URL}art/front/${nameOf(art)}/still.webp?v=${book[nameOf(art)].v}` : null)
