import { describe, it, expect } from 'vitest'
import { buildTree } from './tree.js'

const P = (id, age) => ({ id, name: id, age: String(age) })
const L = (a, type, b) => ({ id: a + type + b, a, b, type })

describe('family tree', () => {
  const players = [P('Wray', 60), P('Stacey', 58), P('Aly', 30), P('Madi', 27), P('Conrad', 28), P('Bestie', 30), P('Solo', 40)]
  const links = [L('Wray', 'married', 'Stacey'), L('Wray', 'parent', 'Aly'), L('Stacey', 'parent', 'Aly'), L('Wray', 'parent', 'Madi'), L('Stacey', 'parent', 'Madi'), L('Madi', 'dating', 'Conrad'), L('Bestie', 'custom', 'Aly')]
  const { roots, loose } = buildTree(players, links)
  it('puts couples together with their kids below', () => {
    const top = roots[0]
    expect(top.members.sort()).toEqual(['Stacey', 'Wray'])
    expect(top.children.map(c => c.members)).toEqual([['Aly'], ['Conrad', 'Madi']])
  })
  it('lists people with no family links as not connected yet', () => {
    expect(loose.sort()).toEqual(['Bestie', 'Solo'])
  })
  it('shows a couple once when each partner is a child of the same couple', () => {
    const t = buildTree([P('Rick', 70), P('Carrie', 68), P('Jason', 40), P('Hayley', 38)],
      [L('Rick', 'dating', 'Carrie'), L('Rick', 'parent', 'Jason'), L('Carrie', 'parent', 'Hayley'), L('Jason', 'engaged', 'Hayley')])
    expect(t.roots[0].children).toHaveLength(1)
    expect(t.roots[0].children[0].ref).toBeFalsy()
  })
  it('does not loop forever on a bad link', () => {
    const t = buildTree([P('A', 1), P('B', 2)], [L('A', 'parent', 'B'), L('B', 'parent', 'A')])
    expect(t.roots.length).toBeGreaterThan(0)
  })
})

describe('siblings without parents listed', () => {
  it('sit side by side in one row, smaller family first', () => {
    const t = buildTree([P('Papa', 85), P('Gramma', 82), P('June', 80), P('Charlene', 55), P('Wray', 60), P('Kent', 58), P('Aly', 30)],
      [L('Papa', 'married', 'Gramma'), L('June', 'sibling', 'Papa'), L('June', 'parent', 'Charlene'),
        ...['Wray', 'Kent'].flatMap(k => [L('Papa', 'parent', k), L('Gramma', 'parent', k)]), L('Wray', 'parent', 'Aly')])
    expect(t.roots).toHaveLength(1)
    const row = t.roots[0]
    expect(row.row).toBe(true)
    expect(row.children.map(c => c.members)).toEqual([['June'], ['Papa', 'Gramma']])
    expect(row.children[0].children[0].members).toEqual(['Charlene'])
  })
})
