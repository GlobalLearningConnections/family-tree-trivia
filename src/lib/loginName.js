// People log in with an email or just a name. The login service only knows emails, so a
// name becomes a stand-in address that no mail can ever reach. Capitals, spaces, accents
// and punctuation don't count: "Aunt  Zoë" and "aunt zoe" are the same login.
export const plainName = t => (t ?? '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

export async function loginEmail(who) {
  const t = who.trim()
  if (t.includes('@')) return t.toLowerCase()
  const name = plainName(t)
  if (name.replace(/ /g, '').length < 2) return null
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(name))
  return `n${[...new Uint8Array(h)].slice(0, 20).map(x => x.toString(16).padStart(2, '0')).join('')}@login.invalid`
}
