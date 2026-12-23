// The host's computer can show the TV and the players' phones beside its remote
// (pages/Desk.jsx). Those are the real pages in frames (?watch=1). They never make a sound and
// never move the night, because the real TV does both. A player's phone in a frame can still be
// used with the mouse, and then it answers for that player.
const framed = typeof window !== 'undefined' && window.self !== window.top
export const watching = framed && /[?&]watch=1/.test(window.location.hash)
export const inDesk = framed && /[?&](watch|desk)=1/.test(window.location.hash)

if (watching) {
  const play = HTMLMediaElement.prototype.play
  HTMLMediaElement.prototype.play = function () { this.muted = true; return play.call(this) }
  if (window.AudioNode) {
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (to, ...rest) {
      if (to !== this.context.destination) return connect.call(this, to, ...rest)
      const off = this.context.createGain()
      off.gain.value = 0
      connect.call(off, to)
      return connect.call(this, off)
    }
  }
  if (window.speechSynthesis) window.speechSynthesis.speak = () => {}
  try { navigator.vibrate = () => false } catch { /* fine */ }
}

// ---- The TV's own window ----
// It says it's there once a second, so the host's view knows when it's open and started.
const line = () => (typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('ftt:tv'))
export function tellDesk(code, on) {
  const c = line()
  if (!c || framed) return () => {}
  const say = () => c.postMessage({ code, on })
  say()
  const i = setInterval(say, 1000)
  const bye = () => c.postMessage({ code, bye: true })
  window.addEventListener('pagehide', bye)
  return () => { clearInterval(i); window.removeEventListener('pagehide', bye); bye(); c.close() }
}
// Calls back with 'off', 'curtain' (open, waiting for its first click) or 'on'.
export function hearTv(code, tell) {
  const c = line()
  let t
  if (c) c.onmessage = ({ data: m }) => {
    if (m.code !== code) return
    clearTimeout(t)
    tell(m.bye ? 'off' : m.on ? 'on' : 'curtain')
    // A busy or covered window can be slow to say so. Wait before calling it closed.
    if (!m.bye) t = setTimeout(() => tell('off'), 8000)
  }
  return () => { clearTimeout(t); c?.close() }
}

// Is the TV a screen of its own, or a copy of this one? Chrome and Edge can tell. A copy
// shows the answers to everybody. null = this browser can't say.
export const ownScreen = () => (typeof window.screen.isExtended === 'boolean' ? window.screen.isExtended : null)
export async function openTv(code) {
  let where = 'left=80,top=80,width=1200,height=675'
  try {
    if (ownScreen() && window.getScreenDetails) {
      const d = await window.getScreenDetails(), tv = d.screens.find(s => s !== d.currentScreen)
      if (tv) where = `left=${tv.availLeft},top=${tv.availTop},width=${tv.availWidth},height=${tv.availHeight}`
    }
  } catch { /* not allowed: it opens here and can be dragged over */ }
  return !!window.open(`${location.origin}${location.pathname}#/tv/${code}`, `ftt-tv-${code}`, `popup,${where}`)
}
