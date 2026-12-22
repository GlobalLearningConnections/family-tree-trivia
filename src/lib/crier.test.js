import { describe, it, expect } from 'vitest'
import { storyTimes } from './crier.js'
import { sayMs } from './pace.js'

const q = { options: [{ label: 'Short one.' }, { label: 'A much longer story about the year the turkey slid right off the table and into the dog bed.' }, { label: 'Another.' }] }
describe('Barnaby’s story times', () => {
  it('leaves time to finish each story before the next one appears', () => {
    const { starts, end } = storyTimes(q)
    expect(starts).toHaveLength(3)
    expect(starts[2] - starts[1]).toBeGreaterThanOrEqual(sayMs(q.options[1].label))
    expect(end).toBeGreaterThan(starts[2])
  })
})
