import { describe, it, expect } from 'vitest'
import { whereAmI, menuFor, sealLetter, SETUP } from './menu.js'

const base = { code: 'YZAB2', host: '', villages: [], families: [], canLogIn: true, loggedIn: false, been: {} }
const links = (path, extra) => menuFor({ ...base, at: whereAmI(path), ...extra }).flatMap(s => s.items)
const to = (path, extra) => links(path, extra).map(i => i.to)

describe('the wax seal menu', () => {
  it('gives a game master every setup page, the remote and the TV', () => {
    const got = to('/host/YZAB2/people', { host: 'YZAB2' })
    for (const [p] of SETUP) expect(got).toContain(`/host/YZAB2/${p}`)
    expect(got).toEqual(expect.arrayContaining(['/gm/YZAB2', '/tv/YZAB2', '/new', '/login']))
  })
  it('never offers a second TV from the TV', () => {
    expect(to('/tv/YZAB2', { host: 'YZAB2' })).not.toContain('/tv/YZAB2')
  })
  it('never shows a player a game master page', () => {
    for (const path of ['/play/YZAB2', '/me/tok123', '/me/my:YZAB2', '/me/my%3AYZAB2', '/board/YZAB2/t1', '/tv/YZAB2', '/family'])
      for (const families of [[], [{ code: 'YZAB2', family: 'Holly', player: 'p1', page: '/me/my:YZAB2' }]])
        expect(to(path, { families }).filter(t => /^\/(host|gm|tv|preview)\//.test(t))).toEqual([])
  })
  it('takes someone with only an invite link to the game and back', () => {
    expect(to('/me/tok123')).toContain('/play/YZAB2')
    expect(to('/play/YZAB2', { been: { me: 'tok123' } })).toContain('/me/tok123')
    expect(to('/family', { code: '', been: { me: 'tok123', play: 'YZAB2' } })).toEqual(expect.arrayContaining(['/me/tok123', '/play/YZAB2']))
  })
  it('marks one page as the one you are on', () => {
    const here = (path, extra) => links(path, extra).filter(i => i.here).map(i => i.label)
    expect(here('/host/YZAB2/stops/globe', { host: 'YZAB2' })).toEqual(['Village stops'])
    expect(here('/gm/YZAB2', { host: 'YZAB2' })).toEqual(['Game master remote'])
    expect(here('/me/my%3AYZAB2', { families: [{ code: 'YZAB2', family: 'Holly', player: 'p1', page: '/me/my:YZAB2' }] })).toEqual(['My profile and fun facts'])
  })
  it('switches groups on the same setup page, and tells twins apart', () => {
    const villages = [{ code: 'YZAB2', family: 'Holly' }, { code: 'AAAA2', family: 'Holly' }, { code: 'BBBB2', family: 'Book club' }]
    const got = links('/host/YZAB2/teams', { host: 'YZAB2', villages })
    expect(got.find(i => i.label === 'Holly (AAAA2)').to).toBe('/host/AAAA2/teams')
    expect(got.find(i => i.label === 'Book club').to).toBe('/host/BBBB2/teams')
  })
  it('always leads back to the village map', () => {
    expect(to('/gm/YZAB2', { host: 'YZAB2' })).toContain('/village/YZAB2')
    const families = [{ code: 'YZAB2', family: 'Holly', player: 'p1', page: '/me/my:YZAB2' }]
    expect(to('/me/my:YZAB2', { families })).toContain('/village/YZAB2')
    expect(to('/village/YZAB2', { host: 'YZAB2', families }).filter(t => t === '/village/YZAB2')).toHaveLength(1)
    expect(to('/me/tok123').filter(t => t.startsWith('/village/'))).toEqual([])
    expect(whereAmI('/village/yzab2').code).toBe('YZAB2')
  })
  it('opens another group on its map, unless you are setting up', () => {
    const villages = [{ code: 'YZAB2', family: 'Holly' }, { code: 'BBBB2', family: 'Book club' }]
    expect(links('/village/YZAB2', { host: 'YZAB2', villages }).find(i => i.label === 'Book club').to).toBe('/village/BBBB2')
  })
  it('stamps the first letter of the name', () => {
    expect(['Brimmer', 'the Brimmers', ' élan', '"Zed"', '7 Swans', '', undefined, 'The'].map(sealLetter)).toEqual(['B', 'B', 'É', 'Z', '7', '', '', 'T'])
  })
})
