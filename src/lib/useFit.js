import { useLayoutEffect } from 'react'

// The biggest letters that fit a box, however long the words are. `max` is a share of the
// screen's width. The box needs its own size, so the words can't stretch it.
export function useFit(ref, max, deps) {
  useLayoutEffect(() => {
    const fit = () => {
      const el = ref.current
      if (!el) return
      let lo = 12, hi = window.innerWidth * max
      for (let i = 0; i < 9; i++) {
        const mid = (lo + hi) / 2
        el.style.fontSize = `${mid}px`
        if (el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1) lo = mid
        else hi = mid
      }
      el.style.fontSize = `${lo}px`
    }
    fit()
    document.fonts?.ready.then(fit)
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, deps) // eslint-disable-line react-hooks/exhaustive-deps
}
