// Where a photo sits in its square: zoom 1 just fills it, less shows more of the photo.
// x and y are the point of the photo (0 to 1) in the middle of the square.
export const FILLED = { zoom: 1, x: 0.5, y: 0.5 }
export const MAX_ZOOM = 4
// Zoomed out this far, the whole photo fits.
export const minZoom = (w, h) => Math.min(w, h) / Math.max(w, h)

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
// The photo always covers the square where it can; where it can't, it stays in the middle.
export function settle({ zoom, x, y }, w, h) {
  const z = clamp(zoom, minZoom(w, h), MAX_ZOOM)
  const half = side => Math.min(w, h) / z / side / 2
  const mid = (v, side) => (half(side) >= 0.5 ? 0.5 : clamp(v, half(side), 1 - half(side)))
  return { zoom: z, x: mid(x, w), y: mid(y, h) }
}
// Where to draw it in a square of this size.
export function placeIn(size, { zoom, x, y }, w, h) {
  const s = (size / Math.min(w, h)) * zoom
  return { left: size / 2 - x * w * s, top: size / 2 - y * h * s, width: w * s, height: h * s }
}

// An adjusted photo is a new picture. Its address also carries the full photo it came from
// and how it was placed, after a # that browsers ignore, so it can be adjusted again and
// everything goes away together when somebody picks a different photo.
export function withCrop(url, from, { zoom, x, y }) {
  return `${url}#${new URLSearchParams({ from, zoom: zoom.toFixed(3), x: x.toFixed(4), y: y.toFixed(4) })}`
}
export function readCrop(value) {
  const at = value.indexOf('#'), q = new URLSearchParams(at < 0 ? '' : value.slice(at + 1))
  if (!q.get('from')) return { from: value, at: FILLED }
  return { from: q.get('from'), at: { zoom: Number(q.get('zoom')) || 1, x: Number(q.get('x')), y: Number(q.get('y')) } }
}
