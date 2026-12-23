// Click a photo to move and zoom it. Drag, scroll, pinch, the slider and arrow keys all work.
import { useEffect, useRef, useState } from 'react'
import { uploadPhoto } from '../lib/store.js'
import { FILLED, MAX_ZOOM, minZoom, settle, placeIn, withCrop, readCrop } from '../lib/crop.js'

const SIZE = 800

function paint(canvas, img, at) {
  const c = canvas.getContext('2d'), w = img.naturalWidth, h = img.naturalHeight
  c.imageSmoothingQuality = 'high'
  if (at.zoom < 1) {
    // Beside a photo that's zoomed out: the same photo, very blurred.
    const tiny = document.createElement('canvas')
    tiny.width = tiny.height = 12
    const f = placeIn(12, FILLED, w, h)
    tiny.getContext('2d').drawImage(img, f.left, f.top, f.width, f.height)
    c.drawImage(tiny, 0, 0, SIZE, SIZE)
  }
  const p = placeIn(SIZE, at, w, h)
  c.drawImage(img, p.left, p.top, p.width, p.height)
}

export default function AdjustPhoto({ value, code, label, shape, onSave, onClose }) {
  const [{ from, at: start }] = useState(() => readCrop(value))
  const [img, setImg] = useState(null)
  const [at, setAt] = useState(start)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const box = useRef(null), canvas = useRef(null), fingers = useRef(new Map())
  const w = img?.naturalWidth, h = img?.naturalHeight

  useEffect(() => { const d = box.current; d.showModal(); return () => d.close() }, [])
  useEffect(() => {
    let url, gone = false
    const failed = () => !gone && setErr('That photo didn’t open. Close this and try again.')
    // Fetched as a file, so the browser lets us save a new picture from it.
    fetch(from).then(r => (r.ok ? r.blob() : Promise.reject(r.status))).then(b => {
      if (gone) return
      const i = new Image()
      i.onload = () => !gone && setImg(i)
      i.onerror = failed
      i.src = url = URL.createObjectURL(b)
    }).catch(failed)
    return () => { gone = true; if (url) URL.revokeObjectURL(url) }
  }, [from])
  useEffect(() => { if (img) paint(canvas.current, img, at) }, [img, at])

  const change = fn => setAt(a => settle({ ...a, ...fn(a) }, w, h))
  // Moves the photo by this much of the square.
  const move = (dx, dy) => change(a => ({ x: a.x - (dx * Math.min(w, h)) / a.zoom / w, y: a.y - (dy * Math.min(w, h)) / a.zoom / h }))
  const zoomBy = k => change(a => ({ zoom: a.zoom * k }))
  // React listens for scrolling in a way that can't stop the page moving too.
  useEffect(() => {
    if (!img) return
    const el = canvas.current
    const wheel = e => { e.preventDefault(); setAt(a => settle({ ...a, zoom: a.zoom * Math.exp(-e.deltaY / 400) }, img.naturalWidth, img.naturalHeight)) }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [img])

  const down = e => { if (!img) return; e.currentTarget.setPointerCapture(e.pointerId); fingers.current.set(e.pointerId, [e.clientX, e.clientY]) }
  const drag = e => {
    const all = fingers.current, was = all.get(e.pointerId)
    if (!was) return
    const side = canvas.current.clientWidth, other = [...all].find(([id]) => id !== e.pointerId)?.[1]
    const now = [e.clientX, e.clientY], apart = p => Math.hypot(p[0] - other[0], p[1] - other[1])
    all.set(e.pointerId, now)
    move((now[0] - was[0]) / side / all.size, (now[1] - was[1]) / side / all.size)
    if (other) zoomBy(apart(now) / Math.max(1, apart(was)))
  }
  const up = e => fingers.current.delete(e.pointerId)
  const keys = e => {
    const by = { ArrowLeft: [-0.03, 0], ArrowRight: [0.03, 0], ArrowUp: [0, -0.03], ArrowDown: [0, 0.03] }[e.key]
    if (img && by) { e.preventDefault(); move(...by) }
  }
  async function save() {
    setBusy(true); setErr('')
    try {
      onSave(withCrop(await uploadPhoto(code, canvas.current.toDataURL('image/jpeg', 0.88)), from, at))
      onClose()
    } catch { setErr('That didn’t save. Try again?'); setBusy(false) }
  }
  // Zooming feels even along the slider when it moves in equal steps of "times bigger".
  const low = img ? Math.log(minZoom(w, h)) : 0
  return (
    <dialog ref={box} className="how adjust" aria-label={`Adjust: ${label}`} onCancel={e => { e.preventDefault(); if (!busy) onClose() }}>
      <div className="how-in">
        <div className="how-top"><h2>Adjust the photo</h2><button type="button" className="how-x" aria-label="Close" disabled={busy} onClick={onClose}>×</button></div>
        <div className={`adjust-stage ${shape}`}>
          <canvas ref={canvas} width={SIZE} height={SIZE} tabIndex={0} role="img" aria-label="Drag the photo to move it, or use the arrow keys" onPointerDown={down} onPointerMove={drag} onPointerUp={up} onPointerCancel={up} onKeyDown={keys} />
          {!img && !err && <span role="status">Opening…</span>}
        </div>
        <p className="adjust-tip">Drag to move it. Keep them inside the line.</p>
        <label className="adjust-zoom">Zoom<input type="range" min={low} max={Math.log(MAX_ZOOM)} step="any" value={Math.log(at.zoom)} disabled={!img || busy} onChange={e => change(() => ({ zoom: Math.exp(Number(e.target.value)) }))} /></label>
        {err && <p role="alert">{err}</p>}
        <div className="how-nav">
          <button type="button" className="btn ghost" disabled={!img || busy} onClick={() => setAt(FILLED)}>Start over</button>
          <button type="button" className="btn gold" disabled={!img || busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
        </div>
      </div>
    </dialog>
  )
}
