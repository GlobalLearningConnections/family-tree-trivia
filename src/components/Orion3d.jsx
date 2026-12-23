// Conductor Orion in 3D: small videos laid over the scene, with the painted Orion underneath
// until the first picture of him is ready, and again if anything goes wrong.
import { useEffect, useRef } from 'react'
import { speaker } from '../lib/hostVoice.js'
import { WALK, IDLE, TALKS, clipAt } from '../lib/orion3d.js'
import './orion3d.css'

const MIX = 220 // ms to blend from one clip into the next
const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0,1);}'
// The top half of each clip is his colours, the bottom half his outline.
const FRAG = `precision mediump float;varying vec2 v;uniform sampler2D a,b;uniform float k;uniform vec2 w;
vec4 of(sampler2D t,float s){vec2 v=vec2((v.x-.5)*s+.5,v.y);if(v.x<.004||v.x>.996)return vec4(0.);vec3 c=texture2D(t,vec2(v.x,v.y*.5)).rgb;float o=texture2D(t,vec2(v.x,.5+v.y*.5)).r;o=smoothstep(.06,.94,o);return vec4(min(c,vec3(o)),o);}
void main(){gl_FragColor=mix(of(a,w.x),of(b,w.y),k);}`

function screenFor(canvas) {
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
  const mix = gl.getUniformLocation(prog, 'k'), wide = gl.getUniformLocation(prog, 'w'), widths = [1, 1]
  return {
    // Puts this moment of a clip in place 0 (going) or 1 (coming).
    load(i, video) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video); widths[i] = (canvas.width / canvas.height) / (video.videoWidth / (video.videoHeight / 2)) },
    draw(k) { gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform1f(mix, k); gl.uniform2f(wide, widths[0], widths[1]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) },
  }
}

let broken = false // once it has let us down, the painted Orion does the rest of the night

// `walksIn`: he comes on from the left the first time he's seen.
export default function Orion3d({ walksIn = false, children }) {
  const box = useRef(null), canvas = useRef(null)
  useEffect(() => {
    const el = box.current
    if (broken || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let screen = null
    try { screen = screenFor(canvas.current) } catch (e) { console.warn(e) }
    if (!screen) return
    // Each clip is fetched whole before it's used, so it starts at once and can't stop to load.
    const clips = new Map(), urls = []
    const fail = why => { console.warn('Orion 3D', why); broken = true; el.classList.remove('on', 'coming'); cancelAnimationFrame(id) }
    const fetchClip = src => fetch(src).then(r => { if (!r.ok) throw new Error(r.status); return r.blob() }).then(b => {
      const v = document.createElement('video')
      Object.assign(v, { muted: true, playsInline: true, preload: 'auto', src: URL.createObjectURL(b) })
      urls.push(v.src)
      v.loop = src === IDLE
      v.onerror = () => { clips.delete(src) }
      clips.set(src, v)
      v.load()
    }).catch(e => console.warn('Orion 3D', src, e))
    // While his walk loads the platform is empty, but never for long.
    if (walksIn) el.classList.add('coming')
    const here = () => el.classList.remove('coming')
    const patience = setTimeout(here, 4000)
    let gone = false
    ;(async () => { for (const src of [...(walksIn ? [WALK] : []), IDLE, ...new Set(Object.values(TALKS))]) if (!gone) await fetchClip(src) })()

    let id, now = null, from = null, mixAt = 0, walkAt = null, late = 0
    const look = ms => {
      id = requestAnimationFrame(look)
      const walk = clips.get(WALK)
      if (walksIn && walkAt == null && walk?.readyState >= 3) walkAt = ms
      const want = clipAt(speaker(), { walked: walkAt == null ? null : (ms - walkAt) / 1000, walkEnds: walk?.duration || 0 })
      // Nothing shows until he's walked on, unless somebody has him talking already.
      const v = clips.get(want.src) ?? (now && clips.get(IDLE))
      if (v && v !== now && v.readyState >= 2) {
        if (v.paused) { v.currentTime = Math.min(want.seconds, v.duration - 0.05); v.play().catch(() => {}) }
        from = now; now = v; mixAt = ms
        el.classList.toggle('walking', want.src === WALK)
      } else if (v && v === now && TALKS[speaker()?.src] === want.src) {
        // His mouth stays with his voice.
        const off = v.currentTime - want.seconds
        if (Math.abs(off) > 0.18 && !v.seeking && !v.ended) { v.currentTime = want.seconds; if (++late > 12) return fail('too slow') }
      }
      if (!now || now.readyState < 2) return
      const k = from ? Math.min(1, (ms - mixAt) / MIX) : 1
      try {
        if (k < 1 && from.readyState >= 2) screen.load(0, from)
        else if (from) { from.pause(); from = null }
        screen.load(1, now)
        screen.draw(from ? k : 1)
        el.classList.add('on'); here()
      } catch (e) { fail(e) }
    }
    id = requestAnimationFrame(look)
    return () => {
      gone = true
      clearTimeout(patience)
      cancelAnimationFrame(id)
      el.classList.remove('on')
      for (const v of clips.values()) { v.pause(); v.removeAttribute('src'); v.load() }
      urls.forEach(u => URL.revokeObjectURL(u))
    }
  }, [walksIn])
  return (
    <div className="orion3d" ref={box}>
      <div className="orion3d-paint">{children}</div>
      <canvas ref={canvas} width="1280" height="720" aria-hidden="true" />
    </div>
  )
}
