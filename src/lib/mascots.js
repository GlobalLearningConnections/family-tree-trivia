// The team mascots: painted cut-out characters. A family can rename them in
// setup (settings.mascotNames), and the new name is used everywhere.
const BASE = import.meta.env.BASE_URL

export const MASCOTS = [
  { id: 'gingerbread', name: 'The Gingerbreads', art: ['gingerbread'], match: /gingerbread|cookie/ },
  { id: 'reindeer', name: 'The Reindeers', art: ['reindeer'], match: /reindeer|rudolph|antler/ },
  { id: 'snowman', name: 'The Snowballs', art: ['snowman'], match: /snowball|snowm[ae]n|frost/ },
  { id: 'cardinal', name: 'The Cardinals', art: ['cardinal'], match: /cardinal|robin|bird/ },
  { id: 'nutcracker', name: 'The Nutcrackers', art: ['nutcracker'], match: /nutcracker|soldier/ },
  { id: 'sugarplum', name: 'The Sugarplum Fairies', art: ['sugarplum'], match: /sugar ?plum|fair(y|ies)/ },
  { id: 'penguin', name: 'The Penguins', art: ['penguin'], match: /penguin/ },
  { id: 'polarbear', name: 'The Polar Bears', art: ['polarbear'], match: /polar|bear/ },
  { id: 'narwhal', name: 'The Narwhals', art: ['narwhal'], match: /narwhal|whale/ },
  { id: 'yeti', name: 'The Yetis', art: ['yeti'], match: /yeti|abominable|bigfoot/ },
  { id: 'owl', name: 'The Snow Owls', art: ['owl'], match: /owl/ },
  { id: 'chipmunk', name: 'The Chipmunks', art: ['chipmunk-red', 'chipmunk-blue', 'chipmunk-green'], match: /chipmunk|squirrel/ },
]

// The mascots with this family's names.
export function mascotsFor(game) {
  const names = game?.settings?.mascotNames ?? {}
  return MASCOTS.map(m => ({ ...m, name: (names[m.id] ?? '').trim() || m.name }))
}

// Which mascot a team name belongs to: an exact name first, then a keyword.
export function mascotOf(name, game) {
  const n = (name ?? '').trim().toLowerCase()
  if (!n) return null
  const list = mascotsFor(game)
  return list.find(m => m.name.toLowerCase() === n)
    ?? MASCOTS.find(m => m.name.toLowerCase() === n)
    ?? list.find(m => m.match.test(n)) ?? null
}

// Picture number k of a mascot (the chipmunks take turns in their three sweaters).
export const mascotArt = (m, k = 0) => `${BASE}art/mascots/${m.art[k % m.art.length]}.png`
