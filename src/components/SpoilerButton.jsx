import { useEffect, useState } from 'react'
import { canSpoil, spoil } from '../lib/goose.js'
import '../scenes/goose.css'

// On the host's remote while a question is open. Two taps in the same place, so it can't be
// pressed by accident and is still quick.
export default function SpoilerButton({ data, rest }) {
  const [sure, setSure] = useState(false)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!sure) return
    const t = setTimeout(() => setSure(false), 5000)
    return () => clearTimeout(t)
  }, [sure])
  if (!canSpoil(data) && !busy) return null
  const press = async () => {
    if (!sure) return setSure(true)
    setSure(false); setBusy(true)
    try { await spoil(data) } finally { setBusy(false) }
  }
  return (
    <button type="button" className={`spoiler-btn${sure ? ' sure' : ''}`} disabled={rest || busy} onClick={press}>
      <img src={`${import.meta.env.BASE_URL}art/goose/face.png`} alt="" />
      <span><strong>{sure ? 'Tap again to send in Silly Goose' : 'Spoiler! Someone said the answer'}</strong><span className="small">{sure ? 'This question won’t count for anyone' : 'Skips it, no points, and starts a new question'}</span></span>
    </button>
  )
}
