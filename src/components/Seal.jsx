// The gold wax seal, drawn in code: a poured blob of wax pressed with the first letter
// of the family or group's name.
import { useId } from 'react'
import { sealLetter } from '../lib/menu.js'

// The wax's uneven edge: a circle with a few slow waves and two fat drips.
const EDGE = (() => {
  const pts = Array.from({ length: 48 }, (_, i) => {
    const a = i / 48 * Math.PI * 2
    const drip = (at, size, wide) => size * Math.exp(-((Math.atan2(Math.sin(a - at), Math.cos(a - at)) / wide) ** 2))
    const r = 41 + 1.3 * Math.sin(3 * a + 1) + 1.1 * Math.sin(5 * a + 2.4) + .7 * Math.sin(8 * a) + drip(2.2, 4.4, .24) + drip(-.45, 3.2, .3)
    return [50 + r * Math.cos(a), 50 + r * Math.sin(a)]
  })
  const mid = i => { const [a, b] = [pts[i % 48], pts[(i + 1) % 48]]; return `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}` }
  return `M${mid(47)}${pts.map((p, i) => `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${mid(i)}`).join('')}Z`
})()
const STAR = 'M0-6Q.7-.7 6 0Q.7.7 0 6Q-.7.7-6 0Q-.7-.7 0-6Z'

export default function Seal({ name }) {
  const id = useId()
  const u = k => `url(#${id}${k})`
  const letter = sealLetter(name)
  const stamp = (fill, d) => letter
    ? <text x={50 + d} y={68.2 + d} textAnchor="middle" fill={fill}>{letter}</text>
    : <path d={STAR} transform={`translate(${50 + d} ${50 + d}) scale(3.4)`} fill={fill} />
  return (
    <svg className="seal" viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <radialGradient id={id + 'wax'} cx=".34" cy=".26" r=".85"><stop offset="0" stopColor="#FFEFA8" /><stop offset=".3" stopColor="#F7C948" /><stop offset=".68" stopColor="#D2931B" /><stop offset="1" stopColor="#8C5407" /></radialGradient>
        <radialGradient id={id + 'dish'} cx=".64" cy=".7" r=".8"><stop offset="0" stopColor="#EDB740" /><stop offset=".5" stopColor="#CB8C1C" /><stop offset="1" stopColor="#935A08" /></radialGradient>
        <linearGradient id={id + 'lip'} x1=".15" y1=".1" x2=".85" y2=".9"><stop offset="0" stopColor="#FFFBE0" /><stop offset=".45" stopColor="#FFE48A" stopOpacity=".15" /><stop offset="1" stopColor="#6B3B00" stopOpacity=".75" /></linearGradient>
        <linearGradient id={id + 'dip'} x1=".15" y1=".1" x2=".85" y2=".9"><stop offset="0" stopColor="#7A4602" /><stop offset=".5" stopColor="#B87A12" stopOpacity=".4" /><stop offset="1" stopColor="#FFF3B8" /></linearGradient>
        <linearGradient id={id + 'ink'} x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stopColor="#FFF6C4" /><stop offset="1" stopColor="#FFCF55" /></linearGradient>
        <radialGradient id={id + 'shine'}><stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
      </defs>
      <path d={EDGE} fill={u('wax')} />
      <path d={EDGE} fill="none" stroke={u('lip')} strokeWidth="2.6" transform="translate(50 50) scale(.965) translate(-50 -50)" />
      <circle cx="50" cy="50" r="31.5" fill={u('dish')} stroke={u('dip')} strokeWidth="3" />
      <circle cx="50" cy="50" r="27.4" fill="none" stroke="#8A5206" strokeOpacity=".75" strokeWidth="1.9" strokeLinecap="round" strokeDasharray="0 4.304" transform="translate(.5 .5)" />
      <circle cx="50" cy="50" r="27.4" fill="none" stroke="#FFEFA8" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="0 4.304" />
      <g className="seal-letter">{stamp('#5F3500', 1.7)}{stamp('#FFFBE3', -.9)}{stamp(u('ink'), 0)}</g>
      <ellipse cx="29" cy="22" rx="12" ry="4.6" transform="rotate(-42 29 22)" fill={u('shine')} />
      <ellipse cx="77" cy="75" rx="7" ry="2.4" transform="rotate(-45 77 75)" fill={u('shine')} opacity=".6" />
      <g fill="#FFFDF0"><path className="seal-star" d={STAR} style={{ '--x': '84px', '--y': '17px', '--s': 1.5 }} /><path className="seal-star s2" d={STAR} style={{ '--x': '12px', '--y': '71px', '--s': 1.1 }} /><path className="seal-star s3" d={STAR} style={{ '--x': '38px', '--y': '8px', '--s': .9 }} /></g>
    </svg>
  )
}
