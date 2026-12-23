// The gold title on Father Christmas's book. The book in the clips is blank, and this is laid
// on as it moves, so it always has the name of the family who's playing.
const GOLD = [[0, '#FFF0B8'], [0.45, '#F2C75C'], [0.75, '#C98F2B'], [1, '#F6D98A']]

export function titlePicture(canvas, family) {
  canvas.width = 640; canvas.height = 500
  const lines = [family, 'Family', 'Memories']
  const draw = () => {
    const c = canvas.getContext('2d'), rows = canvas.height / lines.length
    if (!c) return
    c.clearRect(0, 0, canvas.width, canvas.height)
    c.textAlign = 'center'; c.textBaseline = 'middle'
    lines.forEach((line, i) => {
      let size = 168
      c.font = `${size}px 'Berkshire Swash', serif`
      size = Math.min(size, size * 600 / c.measureText(line).width)
      c.font = `${size}px 'Berkshire Swash', serif`
      const y = rows * (i + 0.5), gold = c.createLinearGradient(0, y - size / 2, 0, y + size / 2)
      for (const [at, colour] of GOLD) gold.addColorStop(at, colour)
      c.fillStyle = 'rgba(4,6,24,.75)'; c.fillText(line, 323, y + 4)
      c.fillStyle = gold; c.fillText(line, 320, y)
    })
  }
  draw()
  document.fonts?.load("40px 'Berkshire Swash'", family).then(draw, () => {})
}

// The CSS transform that lays a w by h picture onto four corners: [x, y] from the top left
// one, clockwise.
export function ontoCorners(w, h, [x0, y0, x1, y1, x2, y2, x3, y3]) {
  const dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3
  const dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3
  const d = dx1 * dy2 - dx2 * dy1
  const g = (sx * dy2 - dx2 * sy) / d, k = (dx1 * sy - sx * dy1) / d
  const m = [(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + k * x3) / h, (y3 - y0 + k * y3) / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1]
  return `matrix3d(${m.map(n => +n.toFixed(7)).join(',')})`
}
