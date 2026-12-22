// Sing-along lyrics in time with the music. The words of the line being sung light
// up one by one while a jingle bell hops from word to word. The team's line stays up
// (big, with "Your turn!") unless the game master chose to hide it for a harder game.
const COLOURS = ['#E0157F', '#D9780F', '#1584C4', '#1E9E55']

function lineAt(lines, pos) {
  let k = -1
  lines.forEach((l, i) => { if (l.t != null && pos >= l.t - 0.15) k = i })
  return k
}

// Each word's start time: from the song pack if it has them, otherwise spread evenly.
function wordTimes(lines, k) {
  const l = lines[k], ws = l.text.split(/\s+/).filter(Boolean)
  if (l.words?.length === ws.length) return l.words.map(w => w.t)
  const next = lines[k + 1]?.t ?? l.t + ws.length * 0.5
  const span = Math.max(0.4, Math.min(next - l.t - 0.3, ws.length * 0.5))
  return ws.map((_, i) => l.t + (span * i) / ws.length)
}

function Bell() {
  return (
    <svg className="k-bell" viewBox="0 0 40 44" aria-hidden="true">
      <defs><radialGradient id="kbg" cx="35%" cy="35%" r="70%"><stop offset="0" stopColor="#FFF6C8" /><stop offset=".45" stopColor="#F5C542" /><stop offset="1" stopColor="#A86E0B" /></radialGradient></defs>
      <rect x="17" y="1" width="6" height="7" rx="3" fill="none" stroke="#A86E0B" strokeWidth="2.5" />
      <circle cx="20" cy="25" r="17" fill="url(#kbg)" stroke="#7A4E06" strokeWidth="1.5" />
      <path d="M8 27 Q20 31 32 27" stroke="#5B3A05" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <circle cx="20" cy="34" r="2.6" fill="#5B3A05" />
    </svg>
  )
}

function Line({ lines, k, pos, cls, colour }) {
  const ws = lines[k].text.split(/\s+/).filter(Boolean)
  const ts = wordTimes(lines, k)
  let w = -1
  ts.forEach((t, i) => { if (pos >= t - 0.05) w = i })
  // The bell hops from the word being sung towards the next one.
  const t0 = ts[w] ?? lines[k].t, t1 = ts[w + 1] ?? t0 + 0.6
  const f = w < 0 ? 0 : Math.max(0, Math.min(1, (pos - t0) / Math.max(0.15, t1 - t0)))
  return (
    <div className={`k-line ${cls}`} style={{ '--k-col': colour }}>
      {ws.map((x, i) => (
        <span key={i} className={`k-word${i < w ? ' sung' : i === w ? ' on' : ''}`}>
          {i === Math.max(0, w) && <span className="k-bell-wrap" style={{ left: `calc(50% + ${w < 0 ? 0 : f * 100}%)`, transform: `translate(-50%, ${-Math.sin(Math.PI * f) * 1.6}vh)` }}><Bell /></span>}
          {x}
        </span>
      ))}
    </div>
  )
}

export default function Karaoke({ rec, pos, answer = false, big = false, hide = false }) {
  const { lines, sing } = rec
  const k = pos == null ? -1 : lineAt(lines, pos)
  if (answer) return (
    <div className={`karaoke${big ? ' big' : ''}`}>
      {lines[sing - 1] && <div className="k-line past">{lines[sing - 1].text}</div>}
      <div className="k-line answer">{lines[sing].text}</div>
    </div>
  )
  const turn = k >= sing
  const col = COLOURS[Math.max(0, k) % COLOURS.length]
  if (turn && hide) return <div className={`karaoke${big ? ' big' : ''}`}><div className="k-line turn">🎤 Your turn!</div></div>
  return (
    <div className={`karaoke sing-along${big ? ' big' : ''}`}>
      {k - 1 >= 0 && <div className="k-line past">{lines[k - 1].text}</div>}
      {turn && k === sing && <div className="k-turn-tag">🎤 Your turn, sing it!</div>}
      {k >= 0 ? <Line lines={lines} k={k} pos={pos} cls={k === sing ? 'now team' : 'now'} colour={col} /> : <div className="k-line soon">♪ ♪ ♪</div>}
      {k + 1 < lines.length && k + 1 <= sing && (hide && k + 1 === sing
        ? <div className="k-line next mystery-next">♪ ? ? ? ♪</div>
        : <div className={`k-line next${k + 1 === sing ? ' team-next' : ''}`}>{k + 1 === sing ? '🎤 ' : ''}{lines[k + 1].text}</div>)}
    </div>
  )
}
