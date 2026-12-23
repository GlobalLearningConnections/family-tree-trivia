// Grandfather Joe says a typed line, or a character (`who`) says one with the family in it. Only the village's game master can ask, only for a
// village with a credit allowance (ftt_joe_budget), and a repeated line is free.
// With `saved` it only finds lines that are already recorded, and never makes a new one.
// Needs the secret ELEVENLABS_API_KEY. Deployed with verify_jwt off: the site has no
// sign-in, so the game master's key is checked in ftt_joe_start instead.
import { createClient } from 'npm:@supabase/supabase-js@2.120.1'

const JOE = '0lp4RIz96WD1RUtvEu3Q'
// The characters, by their key in src/lib/hostVoice.js, and how each one speaks. Calm
// directions keep their pitch down, and so does ending on a full stop (`calm`): "!" sends
// some of these voices much higher. A line about someone we're remembering starts with "Ah…"
// and is said the `gentle` way. The tag in front is paid for too, so keep it short.
const CAST: Record<string, { voice: string; how: string; calm?: boolean; gentle?: string }> = {
  pip: { voice: 'BBfN7Spa3cqLPH1xAS22', how: '[calm, low, storytelling]', calm: true },
  tales: { voice: 'onwK4e9ZLuTAKqWW03F9', how: '[jolly]' },
  jar: { voice: 'wGcFBfKz5yUQqhqr0mVy', how: '[very old sweet grandmother, tender, smiling]', calm: true },
  portraits: { voice: 'UlQzP061AqptrSLuYnFf', how: '[grand, rich, theatrical showman]' },
  globe: { voice: 'XJ2fW4ybq7HouelYYGcL', how: '[excited, playful]', gentle: '[soft, tender]' },
  express: { voice: 'LvmvHEBEmMJBJw9UuhwO', how: '[warm, wise]' },
  letters: { voice: 'pqHfZKP75CvOlQylNhV4', how: '[warm]' },
  lightup: { voice: '8ZBQD0m1R6EIchgSltwB', how: '[warm, clear]' },
  trim: { voice: 'V1ThYH2bR7pWHIpXpKPj', how: '[proud, fussy]' },
  flip: { voice: 'qQ6yw8h6WDUGtFoZPHRq', how: '[clipped, deadpan]' },
  carols: { voice: 'DLMxnwJE0a28JQLTMJPJ', how: '[warm, unhurried]' },
}
const MODEL = 'eleven_v4'
const MAX = 400
const LINK_SECONDS = 6 * 3600
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
// Expected problems come back as { error } with a 200, so the phone can explain them.
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const secret = () => {
  try { const k = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default; if (k) return k } catch { /* older key below */ }
  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
}
const db = createClient(Deno.env.get('SUPABASE_URL')!, secret(), { auth: { persistSession: false, autoRefreshToken: false } })

async function sha(s: string) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('')
}

function speak(text: string, voice: string, key: string) {
  return fetch('https://api.elevenlabs.io/v1/text-to-dialogue?output_format=mp3_44100_128', {
    method: 'POST',
    headers: { 'xi-api-key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model_id: MODEL, inputs: [{ text, voice_id: voice }] }),
    signal: AbortSignal.timeout(25000),
  })
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return reply({ error: 'post_only' }, 405)
  let body: Record<string, unknown>
  try { body = await req.json() } catch { return reply({ error: 'bad_request' }, 400) }
  const code = String(body?.code ?? ''), hostKey = String(body?.key ?? '')
  const said = String(body?.text ?? '').replace(/\s+/g, ' ').trim()
  const who = body?.who == null ? null : String(body.who)
  if (who !== null && !Object.hasOwn(CAST, who)) return reply({ error: 'bad_request' }, 400)
  const VOICE = who === null ? JOE : CAST[who].voice
  const text = who === null || !said ? said : `${(/^Ah…/.test(said) && CAST[who].gentle) || CAST[who].how} ${CAST[who].calm ? said.replace(/!+/g, '.') : said}`
  if (!/^[A-Z0-9]{5}$/.test(code) || hostKey.length < 16) return reply({ error: 'not_host' })
  const eleven = Deno.env.get('ELEVENLABS_API_KEY')?.trim()

  if (body?.status) {
    const { data, error } = await db.rpc('ftt_joe_start', { p_code: code, p_key: hostKey, p_hash: null, p_est: 0 })
    if (error) { console.error('status', error.message); return reply({ error: 'server' }) }
    return reply({ ...data, ready: !data.error && !!eleven })
  }

  if (!text) return reply({ error: 'empty' })
  if (text.length > MAX) return reply({ error: 'too_long' })
  const saved = body?.saved === true
  // An estimate of 0 finds a saved line, and is refused when a new one would be needed.
  const est = saved ? 0 : Math.ceil(text.length / 2) + 1
  const hash = await sha([VOICE, MODEL, text].join('|'))
  const start = await db.rpc('ftt_joe_start', { p_code: code, p_key: hostKey, p_hash: hash, p_est: est })
  if (start.error) { console.error('start', start.error.message); return reply({ error: 'server' }) }
  if (saved && start.data.error === 'limit') return reply({ error: 'not_saved' })
  if (start.data.error) return reply(start.data)

  const { used, limit } = start.data
  const link = async (path: string, now: number) => {
    const { data, error } = await db.storage.from('joe').createSignedUrl(path, LINK_SECONDS)
    if (error) { console.error('link', error.message); return reply({ error: 'server' }) }
    return reply({ url: data.signedUrl, used: now, limit })
  }
  if (start.data.path) return link(start.data.path, used)
  if (saved) return reply({ error: 'not_saved' })

  const finish = (credits: number, path: string | null) => db.rpc('ftt_joe_finish', { p_code: code, p_hash: hash, p_est: est, p_credits: credits, p_path: path })
  let credits = 0
  try {
    if (!eleven) { await finish(0, null); return reply({ error: 'no_key' }) }
    const res = await speak(text, VOICE, eleven)
    if (!res.ok) {
      const why = (await res.text()).slice(0, 400)
      console.error('elevenlabs', res.status, why)
      await finish(0, null)
      return reply({ error: /quota|credit/i.test(why) ? 'credits' : [401, 403].includes(res.status) ? 'bad_key' : 'voice' })
    }
    credits = Math.ceil(Number(res.headers.get('character-cost')) || est)
    const path = `${code}/${hash}.mp3`
    const up = await db.storage.from('joe').upload(path, await res.arrayBuffer(), { contentType: 'audio/mpeg', upsert: true })
    if (up.error) throw up.error
    await finish(credits, path)
    return link(path, used - est + credits)
  } catch (e) {
    console.error('joe', e instanceof Error ? e.message : e)
    await finish(credits, null)
    return reply({ error: 'voice' })
  }
})
