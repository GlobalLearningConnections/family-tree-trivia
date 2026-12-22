// Makes a login that works straight away, with no confirmation email: the free Supabase
// mail service only writes to the project's own team. So an account's email address is
// NOT proven to belong to the person. Nothing may trust it, and if sign-in with Google or
// the like is ever added, turn on real confirmation first.
// People can also sign up with just a name. The page turns it into a stand-in address
// (src/lib/loginName.js), and the name itself is kept only to show.
// Deployed with verify_jwt off: nobody has a login yet when they call this.
import { createClient } from 'npm:@supabase/supabase-js@2.120.1'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
// Expected problems come back as { error } with a 200, so the page can explain them.
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
const secret = () => {
  try { const k = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default; if (k) return k } catch { /* older key below */ }
  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
}
const db = createClient(Deno.env.get('SUPABASE_URL')!, secret(), { auth: { persistSession: false, autoRefreshToken: false } })

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return reply({ error: 'server' }, 405)
  let body: Record<string, unknown>
  try { body = await req.json() } catch { return reply({ error: 'server' }, 400) }
  const email = String(body?.email ?? '').trim().toLowerCase(), password = String(body?.password ?? '')
  const name = String(body?.name ?? '').replace(/\s+/g, ' ').trim().slice(0, 60)
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return reply({ error: 'email' })
  if (password.length < 8 || password.length > 72) return reply({ error: 'password' })
  const ok = await db.rpc('ftt_signup_ok')
  if (ok.error) { console.error('signup', ok.error.message); return reply({ error: 'server' }) }
  if (!ok.data) return reply({ error: 'busy' })
  const { error } = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: name ? { name } : {} })
  if (!error) return reply({ ok: true })
  if (error.code === 'email_exists') return reply({ error: 'exists' })
  if (error.code === 'weak_password') return reply({ error: 'password' })
  console.error('signup', error.code, error.message)
  return reply({ error: 'server' })
})
