// The gold wax seal in the top right corner of every page, and the menu it opens.
// Game masters get every setup page, the game night screens and their other groups.
// Everyone else only gets the pages a player can use.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Link, useLocation } from 'react-router-dom'
import Seal from './Seal.jsx'
import { useAccount, canLogIn, onlyHere, myPage } from '../lib/account.js'
import { hostedGames, isHost } from '../lib/keys.js'
import { subscribe, peek, peekInvite } from '../lib/store.js'
import { whereAmI, menuFor, visit, visited } from '../lib/menu.js'

// The TV and phones inside a round preview are small copies of real pages: no seal there.
const inPreview = typeof window !== 'undefined' && window.self !== window.top

export default function SealMenu() {
  return inPreview ? null : <Menu />
}

function Menu() {
  const { pathname } = useLocation()
  const { status, groups, families } = useAccount()
  const [openOn, setOpenOn] = useState(null) // going to another page closes it
  const open = openOn === pathname, setOpen = on => setOpenOn(on ? pathname : null)
  const box = useRef(null), button = useRef(null)
  const at = whereAmI(pathname)

  // The page itself loads the village; this only reads its name.
  const shown = useSyncExternalStore(subscribe, () => {
    const g = at.token ? peekInvite(at.token)?.game : at.code ? peek(at.code)?.game : null
    return g ? `${g.code} ${g.family}` : ''
  })
  const code = at.code || shown.split(' ')[0]
  const saved = status === 'in' ? [...groups, ...onlyHere(groups)] : hostedGames()
  const mine = code ? (isHost(code) ? code : '') : saved[0]?.code ?? ''
  const nameOf = c => (c && c === shown.split(' ')[0] ? shown.slice(shown.indexOf(' ') + 1) : [...saved, ...families].find(g => g.code === c)?.family ?? '')
  const name = nameOf(code || mine || families[0]?.code)

  useEffect(() => { visit(at) }, [pathname]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!open) return
    const away = e => { if (!box.current?.contains(e.target)) setOpenOn(null) }
    const esc = e => { if (e.key === 'Escape') { setOpenOn(null); button.current?.focus() } }
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc) }
  }, [open])
  const awake = useAwake(at.page === 'tv')

  const sections = menuFor({
    at, code: code || mine, host: mine, villages: saved.map(g => ({ ...g, family: nameOf(g.code) || g.family })),
    families: families.map(f => ({ ...f, page: myPage(f.code) })), canLogIn, loggedIn: status === 'in', been: visited(),
  })
  // The TV keeps playing: anything picked there opens beside it.
  const beside = at.page === 'tv' ? { target: '_blank', rel: 'noreferrer' } : {}
  return (
    <div ref={box} className={`seal-menu at-${at.page}${open ? ' open' : ''}${awake ? ' awake' : ''}`} onBlur={e => { if (e.relatedTarget && !box.current.contains(e.relatedTarget)) setOpen(false) }}>
      <button ref={button} type="button" className="seal-btn" aria-expanded={open} aria-controls="seal-list" aria-label="Menu" title="Menu" onClick={() => setOpen(!open)}><Seal name={name} /></button>
      <nav id="seal-list" className="seal-list" aria-label="Menu" hidden={!open}>
        <p className="seal-title">{name ? `The ${name} Christmas Village` : 'The Christmas Village'}</p>
        {at.page === 'tv' && <p className="seal-note">These open in a new tab, so the TV keeps playing.</p>}
        {sections.map(s => (
          <section key={s.title}>
            <h2>{s.title}</h2>
            <ul className={s.look}>
              {s.items.map(i => (
                <li key={i.to}><Link to={i.to} aria-current={i.here ? 'page' : undefined} {...(i.tab ? { target: '_blank', rel: 'noreferrer' } : beside)} onClick={() => setOpen(false)}>{i.label}</Link></li>
              ))}
            </ul>
          </section>
        ))}
      </nav>
    </div>
  )
}

// On the TV the seal stays out of sight until somebody moves the laptop's mouse.
function useAwake(tv) {
  const [awake, setAwake] = useState(true)
  useEffect(() => {
    if (!tv) return
    let t
    const wake = () => { setAwake(true); clearTimeout(t); t = setTimeout(() => setAwake(false), 3000) }
    wake()
    const moved = e => { if (e.movementX || e.movementY || e.type === 'pointerdown') wake() }
    window.addEventListener('pointermove', moved)
    window.addEventListener('pointerdown', moved)
    return () => { clearTimeout(t); window.removeEventListener('pointermove', moved); window.removeEventListener('pointerdown', moved) }
  }, [tv])
  return !tv || awake
}
