// The way in to each stop: a close-up of its doors, gates or curtains, which open onto the
// painting the round is played in. The sweet shop has its own (components/SweetShop.jsx).
// Take a line out and that stop goes back to simply melting into its set.
//
// `box` is the opening in % of the painting (left, top, width, height), and `mid` is where
// the two leaves meet, in % of the opening. tools/cut_entrances.py cuts the pictures into
// public/art/entrances and prints these numbers. Times are in scenes/entrance.css.
export const ENTRANCES = {
  letters: { opens: 'doors', box: [28.52, 12.76, 43.12, 75.09], mid: 49.72, bell: true },
  lightup: { opens: 'doors', box: [25.68, 21.79, 48.24, 65.97], mid: 50.61 },
  portraits: { opens: 'doors', box: [32.52, 13.54, 35.11, 71.27], mid: 49.79, bell: true },
  globe: { opens: 'doors', box: [33.4, 18.49, 33.25, 66.67], mid: 49.49, bell: true },
  snowball: { opens: 'doors', box: [33.2, 13.11, 33.5, 72.74], mid: 49.85 },
  tales: { opens: 'curtains', box: [23.93, 21.7, 52.1, 69.01], mid: 50.33 },
  carols: { opens: 'curtains', box: [11.82, 16.32, 76.12, 66.41], mid: 49.9 },
  trim: { opens: 'branches' },
}

export const entranceArt = id => {
  const e = ENTRANCES[id]
  return !e ? [] : (e.opens === 'branches' ? ['bough'] : ['wall', 'left', 'right']).map(part => `art/entrances/${id}-${part}.webp`)
}
