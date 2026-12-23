import { describe, it, expect } from 'vitest'
import { existsSync } from 'node:fs'
import { clipOf, BOOK } from './father3d.js'
import { sweepsIn, trainLine } from './narrator.js'
import { titlePicture, ontoCorners } from '../components/bookTitle.js'

describe('the 3D Father Christmas', () => {
  it('has a video and the place of the book’s title for every clip', () => {
    for (const [name, { corners, seconds }] of Object.entries(BOOK.clips)) {
      expect(existsSync(`public/art/father3d/${name}.mp4`), name).toBe(true)
      expect(corners.length % 8, name).toBe(0)
      expect(corners.length / 8 / 24, name).toBeGreaterThanOrEqual(seconds - 0.1)
    }
    for (const who of ['talk', 'wait', 'santa-talk', 'northpole', 'awards', 'awards-end']) expect(BOOK.clips).toHaveProperty(who)
  })
  it('uses the clip made for a recording, and the general one for anything else', () => {
    expect(clipOf('/x/voice/narrator/train-go.mp3?v=6')).toBe('train-go')
    expect(clipOf('/x/voice/joe/hurry.mp3')).toBe('hurry')
    expect(clipOf('https://somewhere/typed-line.mp3')).toBe('talk')
    expect(clipOf(null)).toBe('talk')
    expect(clipOf('/x/voice/joe/hurry.mp3', true)).toBe('santa-talk')
    expect(clipOf('/x/voice/narrator/northpole.mp3', true)).toBe('northpole')
    expect(clipOf('/x/voice/narrator/awards-end.mp3?v=6', true)).toBe('awards-end')
  })
  it('sweeps in between the stops and at the end, never over a round or the Golden Key', () => {
    for (const k of ['northpole', 'awards', trainLine([{ name: 'The Penguins' }]), trainLine([])]) expect(sweepsIn(k), k).toBe(true)
    for (const k of ['stop-letters', 'q-lightup', 'reveal', 'key', 'key+team-owl', 'team-owl']) expect(sweepsIn(k), k).toBe(false)
  })
  it('lays the title on the book’s corners', () => {
    const m = ontoCorners(100, 50, [10, 20, 90, 10, 95, 70, 12, 80]).match(/[-\d.]+/g).slice(1).map(Number)
    const at = (x, y) => [m[0] * x + m[4] * y + m[12], m[1] * x + m[5] * y + m[13]].map(v => Math.round(v / (m[3] * x + m[7] * y + m[15])))
    expect([at(0, 0), at(100, 0), at(100, 50), at(0, 50)]).toEqual([[10, 20], [90, 10], [95, 70], [12, 80]])
    expect(titlePicture).toBeTypeOf('function')
  })
})
