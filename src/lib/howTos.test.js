import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { HOW_TOS } from '../components/howTos.jsx'

globalThis.React = React // the test runner compiles JSX to React.createElement

const pages = ['pages/Host.jsx', 'components/StopPage.jsx', 'components/Profiles.jsx'].map(f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')).join('\n')
const used = [...pages.matchAll(/<Titled[^>]*? how="(\w+)"/g)].map(m => m[1])

describe('how-to demos', () => {
  it('every ? button has a demo, and every demo has a button', () => {
    expect([...used].sort()).toEqual(Object.keys(HOW_TOS).sort())
  })
  it.each(Object.entries(HOW_TOS))('%s: every frame draws, and the hand always has something to point at', (id, how) => {
    for (const step of how.steps) for (const frame of step.frames) {
      const html = renderToStaticMarkup(step.draw(frame))
      expect(html).not.toMatch(/undefined|NaN/)
      if (frame.at) expect(html).toContain(`data-spot="${frame.at}"`)
    }
  })
})
