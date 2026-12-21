import { useState } from 'react'
import { buildTree, PARTNER } from '../lib/tree.js'

const PARTNER_WORD = { married: 'married', engaged: 'engaged', dating: 'dating' }

function Node({ u, nameOf, pick, picked }) {
  const person = id => (
    <button type="button" key={id} className={`ft-person${picked === id ? ' on' : ''}`} onClick={() => pick(id)}>{nameOf(id)}</button>
  )
  return (
    <li>
      {u.siblings
        ? <div className="ft-unit ft-sibs">Siblings</div>
        : <div className={`ft-unit${u.ref ? ' ft-ref' : ''}`} title={u.ref ? 'Shown in full elsewhere in the tree' : undefined}>
            {u.members.map((m, i) => <span key={m} className="ft-pair">{i > 0 && <span className="ft-link" aria-label={PARTNER_WORD[u.type]}>{PARTNER[u.type]}</span>}{person(m)}</span>)}
            {u.ref && <span className="ft-note">see above</span>}
          </div>}
      {u.children.length > 0 && <ul>{u.children.map((c, i) => <Node key={i} u={c} nameOf={nameOf} pick={pick} picked={picked} />)}</ul>}
    </li>
  )
}

export default function FamilyTree({ players, links, describe, onRemove }) {
  const [picked, setPicked] = useState(null)
  const nameOf = id => players.find(p => p.id === id)?.name ?? '?'
  const { roots, loose } = buildTree(players, links)
  const mine = picked ? links.filter(l => l.a === picked || l.b === picked) : []
  const pick = id => setPicked(p => (p === id ? null : id))
  const other = links.filter(l => !['parent', 'married', 'engaged', 'dating', 'sibling'].includes(l.type))
  return (
    <div className="ftree-wrap">
      {picked && (
        <div className="ft-panel" role="region" aria-label={`${nameOf(picked)}'s connections`}>
          <strong>{nameOf(picked)}</strong>
          {mine.length === 0 && <span className="small muted"> has no connections yet.</span>}
          {mine.map(l => <span className="chip" key={l.id}>{describe(l)}<button onClick={() => onRemove(l.id)} aria-label={`Remove: ${describe(l)}`}>×</button></span>)}
          <button type="button" className="btn ghost small" onClick={() => setPicked(null)}>Done</button>
        </div>
      )}
      {roots.length > 0 && <p className="small muted" style={{ margin: '4px 0' }}>Tap anyone to see or remove their connections.</p>}
      <div className="ftree">
        {roots.map((r, i) => <ul key={i} className="ft-family"><Node u={r} nameOf={nameOf} pick={pick} picked={picked} /></ul>)}
      </div>
      {other.length > 0 && (
        <div style={{ marginTop: 10 }}>
          <h3 style={{ fontSize: 18 }}>Other connections</h3>
          {other.map(l => <span className="chip" key={l.id}>{describe(l)}<button onClick={() => onRemove(l.id)} aria-label="Remove connection">×</button></span>)}
        </div>
      )}
      {loose.length > 0 && (
        <div style={{ marginTop: 10 }}>
          <h3 style={{ fontSize: 18 }}>Not connected yet</h3>
          <div className="row" style={{ gap: 6 }}>{loose.map(id => <button type="button" key={id} className={`ft-person${picked === id ? ' on' : ''}`} onClick={() => pick(id)}>{nameOf(id)}</button>)}</div>
        </div>
      )}
    </div>
  )
}
