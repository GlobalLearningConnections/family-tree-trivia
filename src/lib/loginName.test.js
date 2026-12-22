import { describe, it, expect } from 'vitest'
import { loginEmail } from './loginName.js'

describe('logging in with just a name', () => {
  it('is the same login however the name is typed', async () => {
    const a = await loginEmail('Aunt Zoë O’Neil')
    expect(a).toMatch(/^n[0-9a-f]{40}@login\.invalid$/)
    for (const t of ['aunt zoe o\'neil', '  AUNT  ZOË   O-Neil ']) expect(await loginEmail(t)).toBe(a)
    expect(await loginEmail('Aunt Zoe O’Neil 2')).not.toBe(a)
  })
  it('leaves an email alone and refuses an empty name', async () => {
    expect(await loginEmail(' Me@Example.com ')).toBe('me@example.com')
    expect(await loginEmail(' - ')).toBeNull()
  })
})
