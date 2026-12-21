import { useState, useRef, useLayoutEffect } from 'react'
import { buildTree, PARTNER } from '../lib/tree.js'

const PARTNER_WORD = { married: 'married', engaged: 'engaged', dating: 'dating' }

function Node({ u, nameOf, pick, picked }) {
  const person = id => (
    <button type="button" key={id} data-pid={id} data-ref={u.ref ? '1' : undefined} className={`ft-person${picked === id ? ' on' : ''}${nameOf.mem?.(id) ? ' memorial' : ''}`} onClick={() => pick(id)}>{nameOf(id)}</button>
  )
  if (u.row) return <li className="ft-rowli"><ul className="ft-row">{u.children.map((c, i) => <Node key={i} u={c} nameOf={nameOf} pick={pick} picked={picked} />)}</ul></li>
  return (
    <li>
      <div className={`ft-unit${u.ref ? ' ft-ref' : ''}`} title={u.ref ? 'Shown in full elsewhere in the tree' : undefined}>
            {u.members.map((m, i) => <span key={m} className="ft-pair">{i > 0 && <span className="ft-link" aria-label={PARTNER_WORD[u.type]}>{PARTNER[u.type]}</span>}{person(m)}</span>)}
            {u.ref && <span className="ft-note">see above</span>}
          </div>
      {u.children.length > 0 && <ul>{u.children.map((c, i) => <Node key={i} u={c} nameOf={nameOf} pick={pick} picked={picked} />)}</ul>}
    </li>
  )
}

// One family's card. Lines are drawn after layout, from each child's own parents:
// from under one parent, or from between two parents when both are theirs, down to
// that child (not to the middle of the child's couple).
function Family({ root, links, nameOf, pick, picked }) {
  const box = useRef(null)
  const [lines, setLines] = useState([])
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const draw = () => {
      const base = el.getBoundingClientRect()
      // When the tree is zoomed out, screen sizes are smaller than the drawing's own.
      const z = el.offsetWidth ? base.width / el.offsetWidth : 1
      const at = id => {
        const b = el.querySelector(`[data-pid="${id}"]:not([data-ref])`) ?? el.querySelector(`[data-pid="${id}"]`)
        if (!b) return null
        const r = b.getBoundingClientRect()
        return { x: (r.left - base.left + r.width / 2) / z, top: (r.top - base.top) / z, bottom: (r.bottom - base.top) / z, mid: (r.top - base.top + r.height / 2) / z }
      }
      const parentsOf = new Map()
      for (const l of links) if (l.type === 'parent') parentsOf.set(l.b, [...(parentsOf.get(l.b) ?? []), l.a])
      const out = []
      for (const [kid, ps] of parentsOf) {
        const k = at(kid)
        if (!k) continue
        const found = ps.map(at).filter(Boolean).filter(p => p.bottom < k.top)
        if (!found.length) continue
        let sx, sy
        if (found.length >= 2) {
          // Two parents: start between them (they sit side by side as a couple).
          const [a, b] = found.slice(0, 2).sort((x, y) => x.x - y.x)
          if (Math.abs(a.mid - b.mid) < 4) { sx = (a.x + b.x) / 2; sy = a.bottom }
          else { sx = a.x; sy = a.bottom }
        } else { sx = found[0].x; sy = found[0].bottom }
        out.push({ sx, sy, k })
      }
      // Sibling lines: only between brothers and sisters who don't already share a
      // parent line, drawn as a little bridge over their heads.
      const sib = []
      const shareParent = (a, b) => (parentsOf.get(a) ?? []).some(x => (parentsOf.get(b) ?? []).includes(x))
      for (const l of links) {
        if (l.type !== 'sibling' || shareParent(l.a, l.b)) continue
        const a = at(l.a), b = at(l.b)
        if (!a || !b) continue
        const [l1, r1] = [a, b].sort((x, y) => x.x - y.x)
        const top = Math.min(l1.top, r1.top) - 22
        sib.push(`M${l1.x.toFixed(1)} ${l1.top.toFixed(1)} V${top.toFixed(1)} H${r1.x.toFixed(1)} V${r1.top.toFixed(1)}`)
      }
      // Different parents above the same row get their own height for the sideways
      // line, so Rick's line to Jason never reads as Carrie's.
      const lanes = new Map()
      setLines([...sib.map(d => ({ d, kind: 'sib' })), ...out.map(({ sx, sy, k }) => {
        const row = Math.round(k.top)
        const keys = lanes.get(row) ?? []
        const key = `${sx.toFixed(0)}:${sy.toFixed(0)}`
        if (!keys.includes(key)) keys.push(key)
        lanes.set(row, keys)
        return { sx, sy, k, lane: keys.indexOf(key), row }
      }).map(({ sx, sy, k, lane, row }) => {
        const n = lanes.get(row).length
        const gap = k.top - sy
        const my = sy + gap / 2 + (lane - (n - 1) / 2) * Math.min(8, gap / (n + 1))
        return { d: `M${sx.toFixed(1)} ${sy.toFixed(1)} V${my.toFixed(1)} H${k.x.toFixed(1)} V${k.top.toFixed(1)}`, kind: 'kid' }
      })])
    }
    draw()
    const ro = new ResizeObserver(draw)
    ro.observe(el)
    return () => ro.disconnect()
  }, [root, links])
  return (
    <div className="ft-family" ref={box}>
      <svg className="ft-lines" aria-hidden="true">{lines.map((l, i) => <path key={i} d={l.d} className={l.kind} />)}</svg>
      <ul><Node u={root} nameOf={nameOf} pick={pick} picked={picked} /></ul>
    </div>
  )
}

// card: optional, draws the panel for the picked person (the Family tree tab shows
// their facts). Without it, the panel lists their connections with × to remove.
export default function FamilyTree({ players, links, describe, onRemove, card, autoFit, hint = 'Tap anyone to see or remove their connections.' }) {
  const [picked, setPicked] = useState(null)
  const [zoom, setZoom] = useState(1)
  const area = useRef(null)
  const inner = useRef(null)
  const fit = () => {
    const a = area.current, i = inner.current
    if (!a || !i) return
    const full = i.getBoundingClientRect().width / zoom
    setZoom(Math.max(0.4, Math.min(1, (a.clientWidth - 8) / full)))
  }
  const fitted = useRef(false)
  useLayoutEffect(() => {
    if (!autoFit || fitted.current || !inner.current) return
    fitted.current = true
    // Wait a moment for the lines and fonts to settle, then fit the whole family.
    const t = setTimeout(fit, 150)
    return () => clearTimeout(t)
  })
  const nameOf = Object.assign(id => players.find(p => p.id === id)?.name ?? '?', { mem: id => !!players.find(p => p.id === id)?.memorial })
  const { roots, loose } = buildTree(players, links)
  const mine = picked ? links.filter(l => l.a === picked || l.b === picked) : []
  const pick = id => setPicked(p => (p === id ? null : id))
  const other = links.filter(l => !['parent', 'married', 'engaged', 'dating', 'sibling'].includes(l.type))
  return (
    <div className="ftree-wrap">
      {picked && card && card(picked, () => setPicked(null))}
      {picked && !card && (
        <div className="ft-panel" role="region" aria-label={`${nameOf(picked)}'s connections`}>
          <strong>{nameOf(picked)}</strong>
          {mine.length === 0 && <span className="small muted"> has no connections yet.</span>}
          {mine.map(l => <span className="chip" key={l.id}>{describe(l)}<button onClick={() => onRemove(l.id)} aria-label={`Remove: ${describe(l)}`}>×</button></span>)}
          <button type="button" className="btn ghost small" onClick={() => setPicked(null)}>Done</button>
        </div>
      )}
      {roots.length > 0 && (
        <div className="row" style={{ justifyContent: 'space-between', margin: '4px 0' }}>
          <span className="small muted">{hint}</span>
          <span className="row ft-zoom" style={{ gap: 4 }}>
            <button type="button" className="btn ghost small" onClick={() => setZoom(z => Math.max(0.4, +(z - 0.1).toFixed(2)))} aria-label="Zoom out">−</button>
            <button type="button" className="btn ghost small" onClick={fit}>Fit to screen</button>
            <button type="button" className="btn ghost small" onClick={() => setZoom(z => Math.min(1.4, +(z + 0.1).toFixed(2)))} aria-label="Zoom in">+</button>
          </span>
        </div>
      )}
      {roots.length > 0 && (
        <div className="ft-legend" aria-hidden="true">
          <span style={{ '--c': '#FF1FA8' }}>Married, engaged or dating</span>
          <span style={{ '--c': '#F09A12' }}>Parent to child</span>
          <span style={{ '--c': '#12B5D6' }}>Siblings</span>
        </div>
      )}
      <div className="ftree" ref={area}>
        <div className="ftree-in" ref={inner} style={{ zoom }}>
        {roots.map((r, i) => <Family key={i} root={r} links={links} nameOf={nameOf} pick={pick} picked={picked} />)}
        </div>
      </div>
      {other.length > 0 && (
        <div style={{ marginTop: 10 }}>
          <h3 style={{ fontSize: 18 }}>Other connections</h3>
          {other.map(l => <span className="chip" key={l.id}>{describe(l)}{!card && <button onClick={() => onRemove(l.id)} aria-label="Remove connection">×</button>}</span>)}
        </div>
      )}
      {loose.length > 0 && (
        <div style={{ marginTop: 10 }}>
          <h3 style={{ fontSize: 18 }}>Not connected yet</h3>
          <div className="row" style={{ gap: 6 }}>{loose.map(id => <button type="button" key={id} className={`ft-person${picked === id ? ' on' : ''}${nameOf.mem?.(id) ? ' memorial' : ''}`} onClick={() => pick(id)}>{nameOf(id)}</button>)}</div>
        </div>
      )}
    </div>
  )
}
