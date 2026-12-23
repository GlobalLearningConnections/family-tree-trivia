import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import book from './puppets.json'
import { LIVE, picturesOf } from './puppets.js'

describe('the characters who face the front', () => {
  it('has a page in the book for everyone who is live', () => {
    for (const name of LIVE) expect(book[name], name).toBeTruthy()
  })
  it('has every picture they are made of, and one standing still', () => {
    for (const [name, page] of Object.entries(book))
      for (const id of [...picturesOf(page), 'still']) expect(existsSync(`public/art/front/${name}/${id}.webp`), `${name}/${id}`).toBe(true)
  })
})
