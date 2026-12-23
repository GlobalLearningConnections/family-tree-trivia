// The family QR code: scan it, type the family password, tap your name. No login needed.
// Each pick gives this phone a key to that person's page (ftt_scan_* in the database).
import { rpc } from './store-remote.js'
import { hostKey } from './keys.js'
import { fail } from './account.js'

const ask = async (name, args) => { try { return await rpc(name, args) } catch (e) { console.warn(e); return fail('server') } }
const good = r => (r.error ? fail(r.error === 'wrong' ? 'famWrong' : r.error) : r)

// The names this phone picked with this code: [{ id, name, key }].
const KEEP = ref => 'ftt:scan:' + ref
export function myPicks(ref) { try { return JSON.parse(localStorage.getItem(KEEP(ref)) || '[]') } catch { return [] } }
const keys = ref => myPicks(ref).map(p => p.key)
export const pickPage = p => `/me/qr:${p.key}`

// The family's name, or null when the code doesn't lead to one.
export const scanHello = ref => ask('ftt_scan_hello', { p_ref: ref })
export const scanOpen = async (ref, password) => good(await ask('ftt_scan_open', { p_ref: ref, p_pass: password, p_keys: keys(ref) })).people
export async function scanPick(ref, password, { id, name }) {
  const { key, code } = good(await ask('ftt_scan_pick', { p_ref: ref, p_pass: password, p_player: id, p_keys: keys(ref) }))
  const pick = { id, name, key }
  try {
    localStorage.setItem(KEEP(ref), JSON.stringify([...myPicks(ref).filter(p => p.id !== id), pick]))
    // The play page on this phone then knows them too. The first name picked is the phone's owner.
    if (!localStorage.getItem('ftt:me:' + code)) localStorage.setItem('ftt:me:' + code, id)
  } catch { /* private mode */ }
  return pick
}
export async function undoScan(code, playerId) {
  if (!await ask('ftt_scan_free', { p_code: code, p_key: hostKey(code), p_player: playerId })) fail('server')
}
