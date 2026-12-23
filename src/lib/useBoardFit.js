import { useLayoutEffect } from 'react'

// Makes a board's writing as big as it can be. Tries one, two and three columns and keeps the
// one with the biggest letters. `what` is anything that changes what's written on it.
export function useBoardFit(ref, what, max = 5.4) {
  useLayoutEffect(() => {
    const el = ref.current
    const fits = (cols, size) => { el.style.setProperty('--cols', cols); el.style.fontSize = `${size}vh`; return el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1 }
    const fit = () => {
      let best = [1, 1]
      for (const cols of [1, 2, 3]) {
        let low = 1, high = max
        while (high - low > 0.06) { const mid = (low + high) / 2; if (fits(cols, mid)) low = mid; else high = mid }
        if (low > best[1]) best = [cols, low]
      }
      fits(...best)
    }
    fit()
    let on = true
    document.fonts?.ready.then(() => on && fit())
    const o = new ResizeObserver(fit)
    o.observe(el)
    return () => { on = false; o.disconnect() }
  }, [ref, what, max])
}
