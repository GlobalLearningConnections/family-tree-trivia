// Father Christmas's sound board (he was first called Grandfather Joe, so "joe" stays in
// the code, file and storage names): the lines, who he says them to, and the one place that
// asks for a new recording. Ready-made lines are files in public/voice/joe; anything
// with a family name is recorded privately by the "joe" server function, never here.

export const READY = [
  { id: 'gather', label: 'Gather round', text: 'Gather round, everyone, gather round! Come in from the cold, find a cosy spot, and bring your hot chocolate with you.' },
  { id: 'quiet', label: 'Quiet down', text: 'Now then, now then... quiet down, please. The village is listening.' },
  { id: 'manners', label: 'Quiet down (cheeky)', text: 'Ahem! I said, quiet down, please! I have seen reindeer with better manners.' },
  { id: 'five-minutes', label: 'Five minutes to go', text: 'Five minutes, everyone! Fill your cups, fetch your cookies, and find your crew.' },
  { id: 'one-minute', label: 'One minute to go', text: 'The game starts in one minute! One minute, everyone. Take your seats!' },
  { id: 'seats', label: 'Take your seats', text: 'Take your seats, please! Take your seats. The train will not wait for stragglers.' },
  { id: 'begin', label: 'About to begin', text: 'Alright, everyone! The game is about to begin. Listen in, for the magic is nearly upon us.' },
  { id: 'phones', label: 'Phones ready', text: "Phones at the ready, everyone! You'll need them for the journey ahead." },
  { id: 'peeking', label: 'No peeking', text: 'No peeking, and no whispering answers to the other teams. I may be old... but I see everything.' },
  { id: 'hurry', label: 'Hurry up', text: 'Tick tock, tick tock! Hurry now, lock in your answers!' },
  { id: 'applause', label: 'Round of applause', text: 'Oh, well done! Give them a great big round of applause!' },
  { id: 'break', label: 'Take a break', text: 'Time for a little break! Stretch your legs, fill your plates, and hurry back.' },
  { id: 'welcome-back', label: 'Welcome back', text: 'Welcome back, everyone! Settle in. Our journey continues.' },
  { id: 'goodnight', label: 'Goodnight', text: 'Merry Christmas, everyone. And thank you for remembering. Goodnight... and sweet dreams.' },
]
export const readyLine = id => READY.find(l => l.id === id)

// "be a good chap" for a boy, and so on. Not filled in or non-binary: "a good sport".
const good = p => ({ boy: 'a good chap', girl: 'a dear' })[p?.gender] ?? 'a good sport'

// Words in [brackets] tell him how to say it. They're never read out or shown.
export const CHEEKY = [
  { id: 'quiet', label: 'Quiet down', say: (n, p) => `[playfully] Okay, ${n}, be ${good(p)} and quiet down, so we can start the show.` },
  { id: 'sit', label: 'Come and sit', say: n => `[playfully] ${n}! Your seat is getting cold. Do come and sit down.` },
  { id: 'wait', label: 'We’re all waiting', say: n => `[dryly] We are all waiting for you, ${n}. Take your time. It's only Christmas.` },
  { id: 'cookies', label: 'Step away from the cookies', say: n => `[mischievously] ${n}... step away from the cookies. We can all see you.` },
  { id: 'peek', label: 'No peeking', say: n => `[playfully] No peeking, ${n}! I am Father Christmas. I see everything.` },
  { id: 'hint', label: 'Was that a hint?', say: n => `[suspiciously] ${n}... was that a hint I heard? Zip it!` },
  { id: 'cheers', label: 'Three cheers', say: n => `[delighted] Three cheers for ${n}! Hip hip... hooray!` },
]

const TITLE = /^(aunt|auntie|aunty|uncle|grand\w*|gran|granny|nan|nana|nanny|papa|pop|pops|poppa|great|cousin|mr|mrs|ms|dr|baby|little|big)\b\.?/i
// What he calls someone: the name the game master set, or "Uncle Chuck", or just the first name.
export function joeName(p) {
  const set = p.joeName?.trim()
  if (set) return set
  const name = (p.name ?? '').trim()
  return TITLE.test(name) ? name : name.split(/\s+/)[0]
}
// He only teases people who are here: nobody the family is remembering.
export const joePeople = players => (players ?? []).filter(p => !p.memorial && p.name?.trim())
  .sort((a, b) => joeName(a).localeCompare(joeName(b)))

export const MAX_TYPED = 200
export const MAX_LINE = 400
// A welcome that names everyone, split up if the family is too big for one go.
export function welcomes(players) {
  const names = joePeople(players).filter(p => !p.away).map(joeName)
  const list = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`)
  const line = (a, first, last) => `[warmly] ${first ? 'Welcome, one and all! Welcome to' : 'And welcome to'} ${list(a)}.${last ? ' Merry Christmas to you all!' : ''}`
  const groups = []
  for (const n of names) {
    const g = groups[groups.length - 1]
    if (g && line([...g, n], true, true).length <= 300) g.push(n)
    else groups.push([n])
  }
  return groups.map((g, i) => line(g, i === 0, i === groups.length - 1))
}

export const tidy = t => (t ?? '').replace(/\s+/g, ' ').trim()
// The line without its [how to say it] notes, for the browser's voice and for showing.
export const spoken = t => tidy((t ?? '').replace(/\[[^\]]*\]/g, ' '))

// Why his own voice wasn't used, in words for the phone.
const WHY = {
  no_key: 'Father Christmas’s own voice isn’t switched on for new lines yet',
  bad_key: 'ElevenLabs didn’t accept the key',
  credits: 'the ElevenLabs credits have run out',
  limit: 'the credits set aside for new lines are used up',
  not_allowed: 'Father Christmas’s own voice isn’t set up for this village',
  preview: 'previews don’t use credits',
}
export const why = error => WHY[error] ?? 'Father Christmas’s own voice couldn’t be reached'

// About how many more typed lines fit in what's left (a typical line is 90 letters).
export const linesLeft = s => (s?.limit == null ? null : Math.max(0, Math.floor((s.limit - s.used) / 46)))

// Requests older than this are ignored, so opening the TV later doesn't replay one.
export const FRESH_MS = 20000
