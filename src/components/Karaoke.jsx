// Lyrics in time with the music: the line being sung lights up, the next one waits
// below. From the team's line on, the words give way to "Your turn!".
function lineAt(lines, pos) {
  let k = -1
  lines.forEach((l, i) => { if (l.t != null && pos >= l.t - 0.15) k = i })
  return k
}

export default function Karaoke({ rec, pos, answer = false, big = false }) {
  const { lines, sing } = rec
  const k = pos == null ? -1 : lineAt(lines, pos)
  if (answer) return (
    <div className={`karaoke${big ? ' big' : ''}`}>
      {lines[sing - 1] && <div className="k-line past">{lines[sing - 1].text}</div>}
      <div className="k-line answer">{lines[sing].text}</div>
    </div>
  )
  const turn = k >= sing
  return (
    <div className={`karaoke${big ? ' big' : ''}`}>
      {k - 1 >= 0 && k - 1 < sing && <div className="k-line past">{lines[k - 1].text}</div>}
      {k >= 0 && !turn && <div className="k-line now" key={k}>{lines[k].text}</div>}
      {k < 0 && <div className="k-line soon">♪ ♪ ♪</div>}
      {turn && <div className="k-line turn">🎤 Your turn!</div>}
      {!turn && k + 1 < sing && <div className="k-line next">{lines[k + 1].text}</div>}
      {!turn && k + 1 === sing && <div className="k-line next mystery-next">♪ ? ? ? ♪</div>}
    </div>
  )
}
