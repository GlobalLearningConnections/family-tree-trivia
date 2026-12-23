// Where each stop's building stands in the painting (public/art/village-map.jpg),
// measured on a 2000 x 1125 map. box: the building [left, top, width, height].
// sign: the middle of its name sign [x, y].
import { HOSTS } from './hosts.js'

export const MAP_W = 2000, MAP_H = 1125
export const BUILDINGS = {
  trim: { box: [70, 40, 400, 295], sign: [272, 345] },
  snowball: { box: [560, 5, 310, 345], sign: [715, 357] },
  northpole: { box: [1150, 5, 280, 190], sign: [1290, 205] },
  mailbox: { box: [1450, 165, 430, 250], sign: [1503, 380] },
  letters: { box: [125, 340, 480, 315], sign: [352, 662] },
  lightup: { box: [735, 245, 520, 425], sign: [1000, 690] },
  jar: { box: [1400, 400, 480, 290], sign: [1600, 701] },
  express: { box: [0, 715, 480, 280], sign: [215, 1003] },
  tales: { box: [475, 725, 390, 240], sign: [672, 975] },
  portraits: { box: [850, 700, 400, 330], sign: [1040, 1042] },
  globe: { box: [1275, 720, 360, 295], sign: [1455, 1036] },
  carols: { box: [1645, 675, 350, 370], sign: [1826, 1057] },
}
const pct = (n, of) => `${(n / of) * 100}%`
// Where a building goes on the map, with room for `pad` around it.
export function placeOf(id, pad = 0) {
  const [x, y, w, h] = BUILDINGS[id].box
  return { left: pct(x - pad, MAP_W), top: pct(y - pad, MAP_H), width: pct(w + pad * 2, MAP_W), height: pct(h + pad * 2, MAP_H) }
}
// The building's own piece of the painting.
export const MAP_ART = `${import.meta.env.BASE_URL}art/village-map.jpg?v=2` // raise it when the painting changes
export function pieceOf(id) {
  const [x, y, w, h] = BUILDINGS[id].box
  return { backgroundImage: `url(${MAP_ART})`, backgroundSize: `${pct(MAP_W, w)} ${pct(MAP_H, h)}`, backgroundPosition: `${pct(x, MAP_W - w)} ${pct(y, MAP_H - h)}` }
}
export function signOf(id) {
  const { box: [x, y, w, h], sign } = BUILDINGS[id]
  return { left: pct(sign[0] - x, w), top: pct(sign[1] - y, h) }
}
// The same piece with its lights out, for a stop that's been played (public/art/map/dark). It's
// a little bigger than the building, to take its glow off the snow, and fades out at the edges.
export const DARK_PAD = 60
export const darkArt = id => `${import.meta.env.BASE_URL}art/map/dark/${id}.webp`
// The ice over the North Pole castle until the Golden Key is won (components/IceCastle.jsx).
// Made by tools/ice_castle.py, which also paints the castle under it into the map.
const ICE_ON_MAP = [1143.4, 0, 281.7, 192]
export function iceOnMap() {
  const [x, y, w, h] = BUILDINGS.northpole.box, [l, t, iw, ih] = ICE_ON_MAP
  return { left: pct(l - x, w), top: pct(t - y, h), width: pct(iw, w), height: pct(ih, h) }
}
// Who stands at each stop, doing their thing. Small copies in public/art/map/<stop>.webp are
// already lit like the painting. feet: where they stand [x, y]. tall: their height,
// always less than door, the height of the door there (or the nearest thing to one).
// art: the size of the full drawing, which the effects in Keeper.jsx are measured on.
// stand: what they stand on, <stop>-stand.webp [width, height, how far its floor is below its top].
// sings: has a <stop>-sing.webp open mouth. A stop with no character yet isn't listed.
export const KEEPERS = {
  express: { name: HOSTS.express.name, feet: [126, 960], tall: 58, door: 59, art: [496, 712] },
  letters: { name: HOSTS.letters.name, feet: [470, 644], tall: 51, door: 52, art: [571, 651] },
  lightup: { name: HOSTS.lightup.name, feet: [960, 666], tall: 64, door: 66, art: [483, 645] },
  trim: { name: HOSTS.trim.name, feet: [396, 337], tall: 56, door: 62, art: [572, 582] },
  snowball: { name: HOSTS.snowball.name, feet: [756, 338], tall: 44, door: 54, art: [599, 456] },
  mailbox: { name: HOSTS.mailbox.name, feet: [1768, 404], tall: 86, door: 110, art: [560, 948] },
  tales: { name: HOSTS.tales.name, feet: [526, 933], tall: 63, door: 64, art: [480, 685], sings: true, stand: [96, 27, 8] },
  jar: { name: HOSTS.jar.name, feet: [1564, 675], tall: 66, door: 67, art: [455, 734] },
  portraits: { name: HOSTS.portraits.name, feet: [1099, 1009], tall: 90, door: 100, art: [500, 725] },
  globe: { name: HOSTS.globe.name, feet: [1598, 1006], tall: 68, door: 77, art: [431, 514] },
  carols: { name: HOSTS.carols.name, feet: [1829, 986], tall: 88, door: 100, art: [500, 687], sings: true },
}
// The gold button under the train station's sign.
export const STATION_BUTTON = [215, 1059]
