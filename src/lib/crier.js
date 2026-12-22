// What Barnaby says. Jokes are about how outrageous the stories are, never about the
// person, and stories about someone we're remembering get a gentle line instead.
const OPEN = [
  'Hear ye, hear ye! Three tales, one fib!',
  'Oyez, oyez! Gather round, good villagers!',
  'Hear ye! Two are true. One is pure tinsel!',
]
const FIB = [
  'FIBBERY! Pure, unbelievable fibbery!',
  'Ha! A fib so big it needs its own sleigh!',
  'Yule never believe it… because it was never true!',
  'That one was stuffed fuller than a Christmas stocking!',
  'Ding ding! The fib has been found!',
]
const GENTLE = 'Two true memories, and one little fib. What a joy to remember.'
const pick = (list, seed) => list[Math.abs(seed) % list.length]
const hash = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)
export const crierOpen = q => pick(OPEN, hash(q.id))
export const crierFib = q => (q.remembering ? GENTLE : pick(FIB, hash(q.id + 'f')))
export const STORY_GAP = 3200 // ms between each story on the TV
