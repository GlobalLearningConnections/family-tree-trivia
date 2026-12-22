// Pure changes to a village's setup. Both stores use these, so the browser-only store
// and the online one behave the same. Each change is safe to apply twice: anything
// new gets its id before it gets here.

export const uid = (n = 10) => {
  const a = 'abcdefghjkmnpqrstuvwxyz23456789'
  let s = ''
  const r = crypto.getRandomValues(new Uint8Array(n))
  for (const x of r) s += a[x % a.length]
  return s
}

export const newPlayer = p => ({ id: uid(8), token: uid(14), name: '', age: '', birthday: '', phone: '', email: '', profile: {}, ...p })
export const newSub = (sub, at) => ({ id: uid(8), at, status: 'new', ...sub })

// Coming or not. Someone who can't come leaves their team, which remembers their place in
// case they can come after all. The database does the same for invite pages (ftt_seat).
function seat(g, id, away) {
  const p = g.players.find(x => x.id === id)
  p.away = !!away
  const at = g.teams?.find(t => t.members.includes(id))
  if (p.away) {
    if (at) p.spot = { team: at.id, captain: at.captain === id }
    if (g.teams) g.teams = g.teams.map(t => leave(t, id))
  } else if (p.spot) {
    const { team, captain } = p.spot
    delete p.spot
    if (at || p.memorial || p.role === 'gm') return
    g.teams = g.teams?.map(t => (t.id === team ? { ...t, members: [...t.members, id], captain: t.captain ?? (captain ? id : null) } : t))
  }
}
const leave = (t, id) => (t.members.includes(id) || t.captain === id
  ? { ...t, members: t.members.filter(m => m !== id), fixed: (t.fixed ?? []).filter(m => m !== id), captain: t.captain === id ? null : t.captain } : t)

export const ops = {
  updateGame: patch => g => { g.game = { ...g.game, ...patch, settings: { ...g.game.settings, ...(patch.settings ?? {}) } } },
  savePlayer: p => g => {
    const i = g.players.findIndex(x => x.id === p.id)
    if (i >= 0) g.players[i] = { ...g.players[i], ...p }
    else g.players.push(p)
    if ('away' in p) seat(g, p.id, p.away)
    if (p.memorial && g.teams) g.teams = g.teams.map(t => ({ ...t, members: t.members.filter(m => m !== p.id) }))
  },
  removePlayer: id => g => {
    g.players = g.players.filter(p => p.id !== id)
    g.links = g.links.filter(l => l.a !== id && l.b !== id)
    g.subs = (g.subs ?? []).filter(s => s.about !== id)
    if (g.teams) g.teams = g.teams.map(t => ({ ...t, members: t.members.filter(m => m !== id) }))
  },
  addLink: l => g => {
    if (l.a === l.b) return
    const same = x => x.id === l.id || (x.type === l.type && x.label === l.label && ((x.a === l.a && x.b === l.b) || (l.type !== 'parent' && x.a === l.b && x.b === l.a)))
    if (!g.links.some(same)) g.links.push(l)
  },
  removeLink: id => g => { g.links = g.links.filter(l => l.id !== id) },
  saveSub: (sub, at = 0) => g => {
    g.subs ??= []
    const i = g.subs.findIndex(s => s.id === sub.id)
    if (i >= 0) g.subs[i] = { ...g.subs[i], ...sub }
    else g.subs.push({ status: 'new', at, ...sub })
  },
  removeSub: id => g => { g.subs = (g.subs ?? []).filter(s => s.id !== id) },
  profile: (playerId, patch) => g => {
    const p = g.players.find(x => x.id === playerId)
    if (!p) return
    Object.assign(p, patch, { profile: { ...p.profile, ...(patch.profile ?? {}) } })
    if ('away' in patch) seat(g, playerId, patch.away)
  },
  // A Teams page that hasn't heard yet can't bring back someone who said they can't come.
  setTeams: teams => g => { g.teams = g.players.filter(p => p.away).reduce((ts, p) => ts?.map(t => leave(t, p.id)), teams) },
  setDeck: deck => g => { g.deck = deck },
}

export const freshLive = at => ({ step: 0, at, endsAt: null, q: null, answers: {}, votes: {}, revealed: {}, bets: {}, adjust: [], history: [] })

export const liveOps = {
  // A captain names their team and sends the crew photo. The photo puts them on the
  // train: its time sets their place in line. A game master can board a stuck team.
  board: (teamId, patch, at) => l => {
    const b = (l.boarded ??= {})
    const { aboard, ...rest } = patch
    const clean = Object.fromEntries(Object.entries(rest).filter(([, v]) => v != null))
    const cur = { ...b[teamId], ...clean }
    if (cur.at == null && (aboard || clean.photo)) cur.at = at
    b[teamId] = cur
  },
  answer: (qid, teamId, value, extra, at) => l => {
    const a = (l.answers[qid] ??= {})
    if (a[teamId]?.locked) return
    a[teamId] = { ...a[teamId], value, at, ...extra }
  },
  vote: (qid, playerId, optionId) => l => { ((l.votes ??= {})[qid] ??= {})[playerId] = optionId },
  bet: (teamId, n) => l => { (l.bets ??= {})[teamId] = Math.max(0, n) },
  adjust: entry => l => { (l.adjust ??= []).push(entry) },
  patch: patch => l => Object.assign(l, patch),
}
