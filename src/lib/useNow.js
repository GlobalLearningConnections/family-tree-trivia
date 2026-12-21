import { useEffect, useState } from 'react'
import { now as clockNow } from './clock.js'

// A ticking clock for timers, in the shared game time.
export function useNow(ms = 250) {
  const [t, setT] = useState(() => clockNow())
  useEffect(() => { const i = setInterval(() => setT(clockNow()), ms); return () => clearInterval(i) }, [ms])
  return t
}
