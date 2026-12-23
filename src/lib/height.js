// Heights are kept the way they were given, as '67 in' or '170 cm', in profile.height.
const SHAPE = /^(\d+(?:\.\d+)?) (in|cm)$/
const partsOf = v => { const [, n, unit] = SHAPE.exec(v ?? '') ?? []; return n ? { n: Number(n), unit } : null }

export const heightCm = p => { const h = partsOf(p.profile?.height); return h && (h.unit === 'cm' ? h.n : h.n * 2.54) }

export const FEET = [1, 2, 3, 4, 5, 6, 7]
export const INCHES = [...Array(12).keys()]

// What to save, or '' while a part is missing. 100 typed as far as "10" isn't a height yet.
export const fromFeet = (feet, inches) => (feet === '' || inches === '' ? '' : `${feet * 12 + Number(inches)} in`)
export const fromCm = cm => (cm >= 40 && cm <= 250 ? `${Number(cm)} cm` : '')

// The boxes a saved height goes back into.
export function heightParts(v) {
  const h = partsOf(v)
  if (h?.unit === 'cm') return { unit: 'cm', cm: String(h.n), feet: '', inches: '' }
  return { unit: 'ft', cm: '', feet: h ? String(Math.floor(h.n / 12)) : '', inches: h ? String(h.n % 12) : '' }
}
export function showHeight(v) {
  const h = partsOf(v)
  return !h ? '' : h.unit === 'cm' ? `${h.n} cm` : `${Math.floor(h.n / 12)}′${h.n % 12}″`
}
