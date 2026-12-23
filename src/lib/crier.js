import { timeline, sayMs } from './pace.js'

// What Barnaby says. Jokes are about how outrageous the stories are, never about the
// person, and stories about someone we're remembering get a gentle line instead.
export const OPEN = [
  'Hear ye, hear ye! Three tales, one fib!',
  'Oyez, oyez! Gather round, good villagers!',
  'Hear ye! Two are true. One is pure tinsel!',
]
export const FIB = [
  'FIBBERY! Pure, unbelievable fibbery!',
  'Ha! A fib so big it needs its own sleigh!',
  'Yule never believe it… because it was never true!',
  'That one was stuffed fuller than a Christmas stocking!',
  'Ding ding! The fib has been found!',
]
export const GENTLE = 'Two true memories, and one little fib. What a joy to remember.'
const pick = (list, seed) => list[Math.abs(seed) % list.length]
const hash = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)
// After a train arrival he's already said his "Oyez, oyez!" on the platform.
export const crierOpen = q => (q.greeted ? OPEN[0] : pick(OPEN, hash(q.id)))
export const crierFib = q => (q.remembering ? GENTLE : pick(FIB, hash(q.id + 'f')))

// Each story gets the time it takes to read aloud. The first waits for Barnaby's hello and
// for him to read the question.
const HELLO = 4200
// Said in two parts, so the number can be a ready-made recording.
export const taleLine = (o, i) => [`Tale number ${i + 1}!`, o.label]
export const storyTimes = q => timeline(q.options.map((o, i) => taleLine(o, i).join(' ')), HELLO + sayMs(q.prompt), 3200)
export const ASK = 'Which one is the fib?'
