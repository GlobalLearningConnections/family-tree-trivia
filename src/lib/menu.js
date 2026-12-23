// What the wax seal menu offers, depending on the page and who is looking.

// The setup pages, in the order they're done.
export const SETUP = [['people', 'People'], ['profiles', 'Profiles'], ['connections', 'Connections'], ['tree', 'Family tree'], ['stops', 'Village stops'], ['invites', 'Invites'], ['questions', 'Questions'], ['mascots', 'Mascots'], ['teams', 'Teams and start'], ['settings', 'Settings']]

const safe = s => { try { return decodeURIComponent(s) } catch { return s } }
export function whereAmI(pathname) {
  const [, page = '', one = '', two = ''] = pathname.split('/')
  const coded = ['host', 'tv', 'play', 'gm', 'desk', 'preview', 'board', 'village'].includes(page)
  return {
    page: page || 'home', path: pathname,
    code: coded ? one.toUpperCase() : '',
    token: page === 'me' ? safe(one) : '',
    tab: page === 'host' ? two || 'people' : page === 'preview' ? 'stops' : '',
  }
}

// Someone with only an invite link has no login to find their pages by, so this browser
// tab remembers the profile and game they had open.
const BEEN = 'ftt:been'
export function visited() { try { return JSON.parse(sessionStorage.getItem(BEEN) || '{}') } catch { return {} } }
export function visit({ page, token, code }) {
  const add = page === 'me' && token ? { me: token } : page === 'play' && code ? { play: code } : null
  if (add) try { sessionStorage.setItem(BEEN, JSON.stringify({ ...visited(), ...add })) } catch { /* private mode */ }
}

// `code` is the village on screen, `host` the same one if this device may run it.
export function menuFor({ at, code, host, villages, families, canLogIn, loggedIn, been }) {
  const out = []
  const add = (title, items, look = '') => { if (items.length) out.push({ title, look, items: items.map(i => ({ ...i, here: safe(i.to) === safe(at.path) || !!i.here })) }) }
  if (host) {
    add('The village', [{ label: 'Village map', to: `/village/${host}` }], 'gold one')
    add('Game night', [
      { label: 'Game master remote', to: `/gm/${host}` },
      { label: 'Run it from this computer', to: `/desk/${host}` },
      // Never a second TV beside the one that's playing: both would talk.
      ...(at.page === 'tv' ? [] : [{ label: 'TV screen', to: `/tv/${host}`, tab: true }]),
    ], 'gold')
    add('Get the village ready', SETUP.map(([p, label]) => ({ label, to: `/host/${host}/${p}`, here: at.tab === p })), 'two')
  }

  // What a player can open: their own profile and the answer screen.
  const you = families.filter(f => f.player).flatMap(f => {
    const which = families.length > 1 ? ` (${f.family})` : ''
    return [...(f.code === host ? [] : [{ label: `Village map${which}`, to: `/village/${f.code}` }]), { label: `My profile and fun facts${which}`, to: f.page }, { label: `Play on game night${which}`, to: `/play/${f.code}` }]
  })
  if (!host) {
    const me = at.token || been.me
    const play = ['play', 'board', 'me'].includes(at.page) ? code : been.play
    if (me && !me.startsWith('my:')) you.unshift({ label: 'My profile and fun facts', to: `/me/${me}` })
    if (play && !you.some(i => i.to === `/play/${play}`)) you.push({ label: 'Play on game night', to: `/play/${play}` })
  }
  add('You', you)

  const more = villages.filter(v => v.code !== host).sort((a, b) => a.family.localeCompare(b.family) || a.code.localeCompare(b.code))
  const twins = f => villages.filter(v => v.family === f).length > 1
  // Switching group keeps you on the same setup page. From anywhere else it opens the map.
  const page = c => (at.page === 'host' ? `/host/${c}/${at.tab}` : `/village/${c}`)
  const visiting = !host && ['play', 'board', 'me', 'scan', 'tv'].includes(at.page)
  add(host || more.length ? 'Families and groups' : 'Your family', [
    ...more.map(v => ({ label: `${v.family}${twins(v.family) ? ` (${v.code})` : ''}`, to: page(v.code) })),
    ...(canLogIn && (!host || families.length) ? [{ label: families.length ? 'My family' : 'Find my family', to: '/family' }] : []),
    ...(visiting ? [] : [{ label: '+ Make a new group', to: '/new' }]),
    ...(canLogIn && !loggedIn ? [{ label: 'Log in', to: '/login' }] : []),
  ])
  return out
}

// "The Brimmers" is a B. No name yet is a star.
export const sealLetter = name => [...(name ?? '').trim().replace(/^the\s+(?=\S)/i, '')].find(c => /[\p{L}\p{N}]/u.test(c))?.toLocaleUpperCase() ?? ''
