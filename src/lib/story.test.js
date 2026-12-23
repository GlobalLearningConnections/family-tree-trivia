import { it, expect } from 'vitest'
import { execSync } from 'node:child_process'
import { LINES, STORY, STORY_ENDS, storyAt } from './story.js'

it('every word has its own moment, in order', () => {
  const all = LINES.flatMap(l => l.times)
  for (const l of LINES) expect(l.times).toHaveLength(l.words.length)
  expect(all).toEqual([...all].sort((a, b) => a - b))
  expect(all.at(-1)).toBeLessThan(STORY_ENDS)
})
it('follows the voice from before the first word to after the last', () => {
  expect(storyAt(null).k).toBe(-1)
  expect(storyAt(0.2)).toEqual({ k: 0, said: 1 })
  expect(storyAt(2.9).k).toBe(0)
  expect(storyAt(STORY_ENDS - 0.1)).toEqual({ k: LINES.length - 1, said: LINES.at(-1).words.length })
  expect(storyAt(STORY_ENDS).k).toBe(LINES.length)
})
it('still says the rules people need', () => {
  const told = LINES.map(l => l.text).join(' ')
  for (const rule of ['Anyone on your team', 'locked is locked', 'about you']) expect(told).toContain(rule)
})
it('has its recording, and git keeps it', () => {
  const file = 'public' + STORY.replace(import.meta.env.BASE_URL, '/')
  expect(execSync(`git ls-files --cached --others --exclude-standard ${file}`).toString().trim()).toBe(file)
})
