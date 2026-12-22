// Where each stop's building stands in the painting (public/art/village-map.jpg),
// measured on a 2000 x 1125 map. box: the building [left, top, width, height].
// sign: the middle of its name sign [x, y].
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
// The gold button under the train station's sign.
export const STATION_BUTTON = [215, 1059]
