// Father Christmas reads each unsigned letter aloud. A recording can hold about 400
// characters, so a long letter is read in parts, split between sentences where it can be.
const MOST = 380
export function letterParts(quote) {
  const words = (quote ?? '').replace(/\s+/g, ' ').trim()
  if (words.length <= MOST) return words ? [words] : []
  const pieces = words.split(/(?<=[.!?…])\s+/).flatMap(s => (s.length <= MOST ? [s] : s.match(new RegExp(`.{1,${MOST}}(?=\\s|$)|\\S{${MOST}}`, 'g')).map(x => x.trim())))
  return pieces.reduce((out, s) => {
    const last = out[out.length - 1]
    if (last && last.length + s.length < MOST) out[out.length - 1] = `${last} ${s}`
    else out.push(s)
    return out
  }, [])
}
