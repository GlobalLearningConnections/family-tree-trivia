// How to play, told as a story on the TV before the first stop (scenes/StoryTime.jsx).
// It's one recording. Each line has the picture behind it, its words, and the second each
// word is said, so the captions light up with the voice. A new recording needs new times.
export const STORY = `${import.meta.env.BASE_URL}voice/story/orion.mp3`
export const STORY_ENDS = 50.1
export const LINES = [
  ['station', 'Come in close, travellers, and I will tell you a story.', [0.1, 0.3, 0.5, 0.9, 1.8, 2.1, 2.2, 2.4, 2.6, 2.7, 2.9]],
  ['village', 'Long ago, this village learned to run on memories.', [4.5, 4.7, 5.5, 5.7, 6.2, 6.5, 6.7, 7.0, 7.2]],
  ['village', 'Family memories. Yours.', [8.4, 8.9, 10.0]],
  ['fog', 'But tonight, a fog rolled in,', [11.5, 11.6, 12.4, 12.7, 13.0, 13.3]],
  ['fog', 'and the memories began to fade.', [13.9, 14.0, 14.2, 14.8, 15.1, 15.2]],
  ['path', 'Only you can bring them back.', [16.6, 17.1, 17.4, 17.7, 17.8, 18.2]],
  ['scroll', 'Every right answer writes a glowing line', [19.3, 19.6, 19.9, 20.3, 20.6, 20.8, 21.2]],
  ['scroll', 'on your team’s Memory Scroll.', [21.5, 21.7, 22.0, 22.4, 22.6]],
  ['phone', 'Anyone on your team can answer,', [24.2, 24.4, 24.6, 24.8, 25.1, 25.3]],
  ['phone', 'on their own phone.', [25.8, 25.9, 26.1, 26.4]],
  ['lock', 'Tap Lock in when you all agree.', [27.5, 27.8, 28.2, 28.4, 28.5, 28.7, 29.1]],
  ['locked', 'And locked is locked.', [30.0, 30.2, 30.8, 31.0]],
  ['hush', 'If a question is about you,', [32.3, 32.4, 32.5, 32.9, 33.2, 33.4]],
  ['hush', 'your phone falls asleep.', [34.0, 34.2, 34.7, 34.9]],
  ['hush', 'So not a peep.', [35.7, 35.9, 36.1, 36.2]],
  ['train', 'The leaders ride up front, as the Conductors.', [37.4, 37.7, 38.0, 38.2, 38.6, 39.0, 39.1, 39.2]],
  ['train', 'And last place? The caboose.', [40.2, 40.4, 40.6, 41.4, 41.4]],
  ['mailbox', 'Then, at midnight, the Enchanted Mailbox', [42.9, 43.5, 43.6, 44.5, 44.6, 45.3]],
  ['key', 'will give the Golden Key', [45.9, 46.1, 46.3, 46.6, 47.0]],
  ['key', 'to the finest memory keepers of all.', [47.5, 47.7, 47.9, 48.4, 48.8, 49.2, 49.4]],
].map(([picture, text, times]) => ({ picture, text, words: text.split(' '), times }))

// Where the story is at `s` seconds: the line, and how many of its words have been said.
// k is -1 before it starts and LINES.length once it's over.
export function storyAt(s, lines = LINES, ends = STORY_ENDS) {
  if (s == null || s < 0) return { k: -1, said: 0 }
  if (s >= ends) return { k: lines.length, said: 0 }
  const k = lines.findLastIndex(l => s >= l.times[0] - 0.15)
  return { k: Math.max(0, k), said: lines[Math.max(0, k)].times.filter(t => s >= t).length }
}
