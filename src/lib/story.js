// How to play, told as a story on the TV before the first stop (scenes/StoryTime.jsx).
// It's one recording. Each line has the picture behind it, its words, and the second each
// word is said, so the captions light up with the voice. A new recording needs new times.
export const STORY = `${import.meta.env.BASE_URL}voice/narrator/intro.mp3?v=3`
export const STORY_ENDS = 40.6
export const LINES = [
  ['station', 'All aboard the Christmas Eve Express!', [0.0, 0.3, 0.8, 1.0, 1.4, 1.8]],
  ['station', 'Now, listen closely.', [3.1, 3.4, 3.9]],
  ['village', 'The village runs on family memories…', [5.2, 5.3, 5.5, 6.0, 6.4, 7.0]],
  ['fog', 'and tonight, they have gone foggy.', [8.1, 8.3, 8.8, 9.4, 9.6, 9.8]],
  ['scroll', 'Every right answer writes a glowing line', [11.0, 11.4, 11.6, 12.1, 12.5, 12.7, 13.1]],
  ['scroll', 'on your team’s Memory Scroll.', [13.5, 13.7, 14.0, 14.4, 14.7]],
  ['phone', 'Anyone on your team may answer on their phone.', [15.8, 16.0, 16.3, 16.4, 16.7, 16.9, 17.4, 17.6, 17.8]],
  ['lock', 'Tap Lock in when you all agree…', [18.8, 18.9, 19.2, 19.5, 19.8, 19.9, 20.1]],
  ['locked', 'and locked is locked!', [21.0, 21.2, 21.5, 22.0]],
  ['hush', 'If a question is about you, your phone goes quiet.', [23.0, 23.1, 23.3, 23.5, 23.8, 24.0, 24.9, 25.1, 25.4, 25.7]],
  ['hush', 'So zip it!', [26.8, 26.8, 27.2]],
  ['train', 'Leaders ride up front as the Conductor…', [28.1, 28.4, 28.7, 28.9, 29.3, 29.7, 29.8]],
  ['train', 'and last place rides in the caboose!', [30.7, 31.1, 31.4, 31.8, 32.2, 32.5, 32.6]],
  ['mailbox', 'And at midnight, the Enchanted Mailbox', [33.9, 34.0, 34.1, 35.1, 35.1, 35.7]],
  ['key', 'will give the Golden Key…', [36.2, 36.5, 36.7, 36.9, 37.3]],
  ['key', 'to the very best memory keepers.', [37.7, 38.2, 38.3, 38.7, 39.3, 39.6]],
].map(([picture, text, times]) => ({ picture, text, words: text.split(' '), times }))

// Where the story is at `s` seconds: the line, and how many of its words have been said.
// k is -1 before it starts and LINES.length once it's over.
export function storyAt(s) {
  if (s == null || s < 0) return { k: -1, said: 0 }
  if (s >= STORY_ENDS) return { k: LINES.length, said: 0 }
  const k = LINES.findLastIndex(l => s >= l.times[0] - 0.15)
  return { k: Math.max(0, k), said: LINES[Math.max(0, k)].times.filter(t => s >= t).length }
}
