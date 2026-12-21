import { useEffect, useState } from 'react'

// Text that's been typed but not added yet is kept on this device, so a refresh
// or a closed tab never loses it.
export function useDraft(key, initial) {
  const k = 'ftt:draft:' + key
  const [v, setV] = useState(() => {
    try { const s = localStorage.getItem(k); return s == null ? initial : JSON.parse(s) } catch { return initial }
  })
  useEffect(() => {
    try {
      if (v === initial || JSON.stringify(v) === JSON.stringify(initial)) localStorage.removeItem(k)
      else localStorage.setItem(k, JSON.stringify(v))
    } catch { /* private mode */ }
  }, [k, v, initial])
  return [v, setV]
}
