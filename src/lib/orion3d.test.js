import { describe, it, expect } from 'vitest'
import { existsSync } from 'node:fs'
import { WALK, IDLES, TALKS, TALK_CLIPS, STORY_CLIPS, STORY_DONE, clipAt } from './orion3d.js'
import { clipFor } from './castClips.js'
import { ORION } from './hosts.js'
import { STORY, STORY_ENDS } from './story.js'

const file = src => `public/${src.replace(import.meta.env.BASE_URL, '').split('?')[0]}`

describe('the 3D Orion', () => {
  it('has every clip it asks for, each for a recording that exists', () => {
    for (const src of [WALK, ...IDLES, ...TALK_CLIPS, ...STORY_CLIPS.map(c => c[1])]) expect(existsSync(file(src)), src).toBe(true)
    expect(Object.keys(TALKS)).toHaveLength(14)
    for (const src of Object.keys(TALKS)) expect(existsSync(file(src)), src).toBe(true)
  })
  it('walks on, waits, and talks whenever he is heard', () => {
    expect(clipAt(null, { walked: 1, walkEnds: 5 }).src).toBe(WALK)
    expect(clipAt(null, { walked: 6, walkEnds: 5 }).src).toBe(IDLES[0])
    expect(clipAt(null, { idle: 1 }).src).toBe(IDLES[1])
    const [said, { src: clip }] = Object.entries(TALKS)[1]
    expect(clipAt({ who: 'express', src: said, seconds: 2 }, { walked: 1, walkEnds: 5 })).toMatchObject({ src: clip, seconds: 2, talking: true })
    expect(clipAt({ who: 'father', src: said, seconds: 2 }).waiting).toBe(true)
  })
  it('tells the answer from further on in the clip of the question', () => {
    const answer = TALKS[clipFor('express', ORION.snowmenA)]
    expect(clipAt({ who: 'express', src: clipFor('express', ORION.snowmenA), seconds: 0.5 })).toMatchObject({ src: answer.src, seconds: 3, talking: true })
  })
  it('follows the story across the picture and stays there', () => {
    const at = seconds => clipAt({ who: 'express', src: STORY, seconds })
    expect(at(10)).toMatchObject({ src: STORY_CLIPS[0][1], seconds: 10, place: 'left' })
    expect(at(38).place).toBe('across')
    expect(at(42.3)).toMatchObject({ src: STORY_CLIPS[2][1], place: 'right' })
    expect(at(42.3).seconds).toBeCloseTo(1)
    expect(STORY_DONE).toBeLessThan(STORY_ENDS)
    expect(at(60)).toMatchObject({ waiting: true, place: 'right' })
  })
})
