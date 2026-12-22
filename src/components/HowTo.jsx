import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { HOW_TOS } from './howTos.jsx'

// A page title with a "? How to" button beside it. The instructions live behind
// the button, as a short demo, so the page itself stays clear.
export default function Titled({ as: H = 'h2', how, style, children }) {
  return (
    <div className="title-row" style={style}>
      <H>{children}</H>
      <HowToButton id={how} />
    </div>
  )
}

export function HowToButton({ id }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className="how-btn" aria-haspopup="dialog" onClick={() => setOpen(true)}><span aria-hidden="true">?</span> How to</button>
      {open && <HowToDialog how={HOW_TOS[id]} onClose={() => setOpen(false)} />}
    </>
  )
}

function HowToDialog({ how, onClose }) {
  const box = useRef(null)
  const [at, setAt] = useState(0)
  useEffect(() => {
    const d = box.current
    d.showModal()
    return () => d.close()
  }, [])
  const step = how.steps[at], last = at === how.steps.length - 1
  return (
    <dialog ref={box} className="how" aria-label={how.title} onCancel={e => { e.preventDefault(); onClose() }} onClick={e => { if (e.target === box.current) onClose() }}>
      <div className="how-in">
        <div className="how-top">
          <h2>{how.title}</h2>
          <button type="button" className="how-x" aria-label="Close" onClick={onClose}>×</button>
        </div>
        <Demo key={at} step={step} />
        <p className="how-say" aria-live="polite">{step.say}</p>
        <div className="how-nav">
          <button type="button" className="btn ghost" onClick={() => setAt(at - 1)} disabled={at === 0}>Back</button>
          <span className="how-dots" aria-label={`Step ${at + 1} of ${how.steps.length}`} role="img">{how.steps.map((_, i) => <i key={i} className={i === at ? 'on' : ''} />)}</span>
          <button type="button" className="btn gold" onClick={() => (last ? onClose() : setAt(at + 1))}>{last ? 'Got it!' : 'Next'}</button>
        </div>
      </div>
    </dialog>
  )
}

// Plays one step's frames on a loop. A frame can point the hand at anything in the
// drawing marked data-spot="name" (at), and press it (tap). It is only a picture:
// nothing in it touches the real village.
function Demo({ step }) {
  const stage = useRef(null)
  const still = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)[0]
  const [f, setF] = useState(still ? step.frames.length - 1 : 0)
  const [hand, setHand] = useState(null)
  const frame = step.frames[f]
  useEffect(() => {
    if (still || step.frames.length < 2) return
    const t = setTimeout(() => setF((f + 1) % step.frames.length), frame.hold ?? (f === step.frames.length - 1 ? 2400 : 1100))
    return () => clearTimeout(t)
  }, [f, frame, step, still])
  useLayoutEffect(() => {
    const el = frame.at && stage.current.querySelector(`[data-spot="${frame.at}"]`)
    if (!el) { setHand(null); return }
    const a = stage.current.getBoundingClientRect(), b = el.getBoundingClientRect()
    setHand({ left: b.left - a.left + b.width / 2, top: b.top - a.top + b.height / 2 })
  }, [f, frame])
  return (
    <div className="how-stage" ref={stage} aria-hidden="true">
      {step.draw(frame)}
      {hand && !still && <span className={`how-hand${frame.tap ? ' tap' : ''}`} style={hand}>👆</span>}
    </div>
  )
}
