// Conductor Orion in 3D: small videos laid over the scene, with the painted Orion underneath
// until the first picture of him is ready, and again if anything goes wrong.
import { useEffect, useRef } from 'react'
import { speaker } from '../lib/hostVoice.js'
import { inDesk } from '../lib/watch.js'
import { WALK, IDLES, TALK_CLIPS, STORY_CLIPS, clipAt, clipFile, fetchClips } from '../lib/orion3d.js'
import './orion3d.css'

const MIX = 220 // ms to blend from one clip into the next
const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0,1);}'
// The top half of each clip is his colours, the bottom half his outline.
const FRAG = `precision mediump float;varying vec2 v;uniform sampler2D a,b;uniform float k;uniform vec2 w,x;
vec4 of(sampler2D t,float s,float m){vec2 v=vec2((v.x-m)*s+.5,v.y);if(v.x<.004||v.x>.996)return vec4(0.);vec3 c=texture2D(t,vec2(v.x,v.y*.5)).rgb;float o=texture2D(t,vec2(v.x,.5+v.y*.5)).r;o=smoothstep(.06,.94,o);return vec4(min(c,vec3(o)),o);}
void main(){gl_FragColor=mix(of(a,w.x,x.x),of(b,w.y,x.y),k);}`

export function screenFor(canvas) {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false })
  if (!gl) return null
  const prog = gl.createProgram()
  for (const [type, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const s = gl.createShader(type)
    gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(prog, s)
  }
  gl.bindAttribLocation(prog, 0, 'p')
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null
  gl.useProgram(prog)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  const tex = [0, 1].map(i => {
    const t = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t)
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    return t
  })
  gl.uniform1i(gl.getUniformLocation(prog, 'a'), 0); gl.uniform1i(gl.getUniformLocation(prog, 'b'), 1)
  const mix = gl.getUniformLocation(prog, 'k'), wide = gl.getUniformLocation(prog, 'w'), middle = gl.getUniformLocation(prog, 'x'), widths = [1, 1], middles = [.5, .5]
  const shape = canvas.width / canvas.height, edge = Math.min(.5, .5 / shape)
  return {
    // Puts this moment of a clip in place 0 (going) or 1 (coming). On the wide picture he's
    // at one end or the other; on the narrow one he's always in the middle.
    load(i, video, place) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video); widths[i] = shape / (video.videoWidth / (video.videoHeight / 2)); middles[i] = shape < 2 || place === 'across' ? .5 : place === 'right' ? 1 - edge : edge },
    draw(k) { gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform1f(mix, k); gl.uniform2f(wide, widths[0], widths[1]); gl.uniform2f(middle, middles[0], middles[1]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) },
  }
}

// The same without WebGL, which Chrome refuses when its graphics acceleration is off. It joins
// colours and outline one dot at a time, so it works on a smaller picture.
const SOFT = Uint8Array.from({ length: 256 }, (_, i) => { const t = Math.min(1, Math.max(0, (i / 255 - .06) / .88)); return Math.round(t * t * (3 - 2 * t) * 255) })
export function flatScreenFor(canvas) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const work = document.createElement('canvas'), pen = work.getContext('2d', { willReadFrequently: true })
  const cuts = [0, 1].map(() => { const c = document.createElement('canvas'); return { c, pen: c.getContext('2d'), middle: .5 } })
  return {
    load(i, video, place) {
      const h = canvas.height, w = Math.round(h * video.videoWidth / (video.videoHeight / 2)), cut = cuts[i]
      if (work.width !== w || work.height !== h * 2) { work.width = w; work.height = h * 2 }
      if (cut.c.width !== w || cut.c.height !== h) { cut.c.width = w; cut.c.height = h }
      pen.drawImage(video, 0, 0, w, h * 2)
      const all = pen.getImageData(0, 0, w, h * 2).data, half = w * h * 4, out = cut.pen.createImageData(w, h), to = out.data
      for (let p = 0; p < half; p += 4) {
        const o = SOFT[all[half + p]]
        if (!o) continue
        const k = 255 / o
        to[p] = all[p] * k; to[p + 1] = all[p + 1] * k; to[p + 2] = all[p + 2] * k; to[p + 3] = o
      }
      cut.pen.putImageData(out, 0, 0)
      cut.pen.clearRect(0, 0, 3, h); cut.pen.clearRect(w - 3, 0, 3, h)
      const shape = canvas.width / h, edge = Math.min(.5, .5 / shape)
      cut.middle = shape < 2 || place === 'across' ? .5 : place === 'right' ? 1 - edge : edge
    },
    draw(k) {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.globalCompositeOperation = 'lighter'
      cuts.forEach(({ c, middle }, i) => {
        ctx.globalAlpha = i ? k : 1 - k
        if (ctx.globalAlpha && c.width) ctx.drawImage(c, canvas.width * middle - c.width / 2, 0)
      })
    },
  }
}

let flat = false // WebGL isn't there, or gave up
let broken = false // this computer can't draw him at all, so the painted Orion does the night
// On a struggling computer he's first drawn smaller and less often. If that's still too much
// he takes a rest, with the painted one in his place, and then tries again.
const SETTLE = 3000 // ms: every page is slow while it opens, which says nothing about him
let light = false, rest = 20000, restUntil = 0

// `walksIn`: he comes on from the left the first time he's seen.
// `story`: the picture is wide enough for him to walk across it, and this says where the
// story is, in the shape of speaker().
export default function Orion3d({ walksIn = false, story = null, children }) {
  const box = useRef(null), canvas = useRef(null), plain = useRef(null)
  useEffect(() => {
    const el = box.current
    // The computer view says why he's painted (pages/Desk.jsx). The TV never does.
    let why = 'starting'
    const tell = () => inDesk && window.parent.postMessage({ ftt: 'orion', flat, why: el.classList.contains('on') ? null : why }, location.origin)
    const telling = setInterval(tell, 1000)
    if (broken) { why = 'can’t draw on this computer'; return () => clearInterval(telling) }
    // He's the show, so he still moves for somebody who asked for less motion. He just doesn't walk on.
    const walks = walksIn && !matchMedia('(prefers-reduced-motion: reduce)').matches
    let screen = null
    const size = () => {
      const c = flat ? plain.current : canvas.current, h = flat ? (light ? 360 : 540) : light ? 360 : 720
      c.width = (story ? 1522 : 1280) * h / 720; c.height = h
    }
    const setUp = () => {
      size()
      if (!flat) try { screen = screenFor(canvas.current) } catch (e) { console.warn('Orion 3D', e) }
      if (!flat && !screen) { flat = true; size() }
      canvas.current.style.display = flat ? 'none' : ''
      if (flat) screen = flatScreenFor(plain.current)
    }
    const flatten = () => { if (flat) return; console.warn('Orion 3D', 'no WebGL now'); flat = true; screen = null; setUp(); if (now) now.v.drawn = false }
    setUp()
    if (!screen) { why = 'no canvas'; return () => clearInterval(telling) }
    const lost = canvas.current
    lost.addEventListener('webglcontextlost', flatten)
    const said = story ?? speaker
    const clips = new Map(), urls = []
    const stop = say => { why = String(say); console.warn('Orion 3D', say); now?.v.pause(); from?.v.pause(); now = from = null; el.classList.remove('on', 'coming', 'walking') }
    const fail = why => { stop(why); broken = true; cancelAnimationFrame(id) }
    const nap = why => { stop(why); restUntil = performance.now() + rest; rest *= 2; slow = late = 0 }
    const ready = src => {
      const v = document.createElement('video')
      // Only what he does between lines is kept ready to go. Twenty videos at once is a lot.
      Object.assign(v, { muted: true, playsInline: true, preload: IDLES.includes(src) || src === WALK || story ? 'auto' : 'metadata', src: URL.createObjectURL(clipFile(src)) })
      urls.push(v.src)
      v.onerror = () => { clips.delete(src) }
      // Only a new frame of the clip is worth drawing, which is half the work or less.
      if (v.requestVideoFrameCallback) { let n = 0; const next = () => { if (!light || ++n % 2) v.drawn = false; v.requestVideoFrameCallback(next) }; next() }
      clips.set(src, v)
      v.load()
    }
    // While his walk loads the platform is empty, but never for long. If he was here on the
    // last screen too, the painted one doesn't need to show in between.
    if (walks || clipFile(IDLES[0])) el.classList.add('coming')
    const here = () => el.classList.remove('coming')
    const patience = setTimeout(here, walks ? 4000 : 1500)
    let gone = false
    const tale = STORY_CLIPS.map(c => c[1])
    const mine = [...(walks ? [WALK] : []), IDLES[0], ...(story ? tale : TALK_CLIPS), IDLES[1]]
    // The story is the biggest, so it's fetched while everyone is still finding a seat.
    fetchClips(mine, ready, () => !gone).then(() => !gone && !story && fetchClips([WALK, ...tale]))

    let id, now = null, from = null, mixAt = 0, walkAt = null, late = 0, idle = 0, begun = 0, last = 0, slow = 0
    const look = ms => {
      id = requestAnimationFrame(look)
      // Can this computer keep up? (A long gap is only a covered window.)
      const gap = ms - last
      last = ms
      begun ||= ms
      if (ms < restUntil) return
      if (ms - begun > SETTLE) slow = gap > (light ? 200 : 100) && gap < 1000 ? slow + 1 : Math.max(0, slow - 0.1)
      if (slow > 12 && !light) { light = true; slow = 0; size() }
      if (slow > 25) return nap('drawing too slowly')
      const walk = clips.get(WALK), s = said()
      if (walks && walkAt == null && walk?.readyState >= 3) walkAt = ms
      // One wait runs into the next just before it ends.
      if (now?.waiting && now.v.duration - now.v.currentTime < MIX / 1000 && clips.size > 1) idle++
      let want = clipAt(s, { walked: walkAt == null ? null : (ms - walkAt) / 1000, walkEnds: walk?.duration || 0, idle })
      // Nothing shows until he's walked on, unless somebody has him talking already.
      // A line whose clip isn't here is the painted one's to say, unless he's already up there
      // moving: then he waits, because changing back and forth looks broken.
      if (want.talking && !clips.has(want.src) && !now) { from = null; el.classList.remove('on', 'walking'); return here() }
      if (!clips.has(want.src) && now) want = { ...want, src: clips.has(IDLES[1]) && want.waiting ? IDLES[1] : IDLES[0], seconds: 0, waiting: true, talking: false }
      const v = clips.get(want.src)
      const again = v && v === now?.v && want.waiting && v.ended
      if (v && v !== now?.v && v.readyState < 2 && v.preload !== 'auto') { v.preload = 'auto'; v.play().catch(() => {}) }
      if (v && (v !== now?.v || again) && v.readyState >= 2) {
        v.currentTime = Math.min(want.seconds, v.duration - 0.05)
        v.playbackRate = 1
        v.play().catch(() => {})
        if (!again) { from?.v.pause(); from = now; mixAt = ms }
        now = { ...want, v }
        v.drawn = false
        el.classList.toggle('walking', want.src === WALK)
      } else if (v && v === now?.v && want.talking) {
        // His mouth stays with his voice: a little faster or slower when it drifts, and a jump
        // only when it's far out. Jumping again and again means this computer can't do it.
        const off = v.currentTime - want.seconds
        late = Math.max(0, late - gap / 3000)
        if (v.ended || v.seeking) v.playbackRate = 1
        else if (Math.abs(off) > 0.4) { v.currentTime = want.seconds; if (++late > 6) return nap('behind the voice') }
        else v.playbackRate = Math.abs(off) > 0.06 ? (off > 0 ? 0.9 : 1.1) : 1
      }
      if (!now && !restUntil) why = clips.size ? `videos not starting (${clips.size} of ${mine.length} here)` : 'videos still loading'
      if (!now || now.v.readyState < 2) return
      const k = from ? Math.min(1, (ms - mixAt) / MIX) : 1
      try {
        if (k < 1 && from.v.readyState >= 2) screen.load(0, from.v, from.place)
        else if (from) { from.v.pause(); from = null; now.v.drawn = false }
        if (from || !now.v.drawn) {
          screen.load(1, now.v, now.place)
          screen.draw(from ? k : 1)
          now.v.drawn = !from && !!now.v.requestVideoFrameCallback
        }
        el.classList.add('on'); here()
      } catch (e) { if (flat) fail(e); else flatten() }
    }
    id = requestAnimationFrame(look)
    return () => {
      gone = true
      clearTimeout(patience); clearInterval(telling)
      lost.removeEventListener('webglcontextlost', flatten)
      cancelAnimationFrame(id)
      el.classList.remove('on')
      for (const v of clips.values()) { v.pause(); v.removeAttribute('src'); v.load() }
      urls.forEach(u => URL.revokeObjectURL(u))
    }
  }, [walksIn, story])
  return (
    <div className={`orion3d${story ? ' wide' : ''}`} ref={box}>
      <div className="orion3d-paint">{children}</div>
      <canvas ref={canvas} aria-hidden="true" />
      <canvas ref={plain} aria-hidden="true" />
    </div>
  )
}
