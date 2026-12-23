import { describe, it, expect } from 'vitest'
import { FILLED, settle, placeIn, withCrop, readCrop, minZoom } from './crop.js'

describe('adjusting a photo', () => {
  it('starts filled and centred, like the photo box shows it', () => {
    expect(placeIn(100, FILLED, 200, 400)).toEqual({ left: 0, top: -50, width: 100, height: 200 })
  })
  it('never leaves a gap where the photo could cover', () => {
    const p = placeIn(100, settle({ zoom: 2, x: 0, y: 1 }, 200, 400), 200, 400)
    expect(p.left).toBeCloseTo(0)
    expect(p.top + p.height).toBeCloseTo(100)
  })
  it('zoomed right out, the whole photo shows in the middle', () => {
    const s = settle({ zoom: 0, x: 0.1, y: 0.9 }, 200, 400), p = placeIn(100, s, 200, 400)
    expect(s.zoom).toBe(minZoom(200, 400))
    expect(p).toEqual({ left: 25, top: 0, width: 50, height: 100 })
  })
  it('remembers the full photo and the placing', () => {
    const v = withCrop('https://a.b/c.jpg', 'https://a.b/full.jpg?x=1', { zoom: 1.5, x: 0.25, y: 0.75 })
    expect(v.startsWith('https://a.b/c.jpg#')).toBe(true)
    expect(readCrop(v)).toEqual({ from: 'https://a.b/full.jpg?x=1', at: { zoom: 1.5, x: 0.25, y: 0.75 } })
    expect(readCrop('https://a.b/c.jpg')).toEqual({ from: 'https://a.b/c.jpg', at: FILLED })
  })
})
