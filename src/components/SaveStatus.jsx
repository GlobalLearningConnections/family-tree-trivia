import { useEffect, useState } from 'react'
import { subscribe, saveState } from '../lib/store.js'

// Everything saves as you type. This badge says so.
export default function SaveStatus({ code, token }) {
  const key = token ? 't:' + token : code
  const [s, setS] = useState(() => saveState(key))
  useEffect(() => subscribe(() => setS(saveState(key))), [key])
  const text = { saved: '✓ All changes saved', saving: 'Saving…', offline: 'Can’t reach the internet. Your changes will save when you’re back.' }[s]
  return <span className="save-status" role="status" aria-live="polite">{text}</span>
}
