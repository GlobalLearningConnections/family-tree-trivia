// The family's QR code as a picture to post in the group chat, print or put on the fridge.
import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

const ART = `${import.meta.env.BASE_URL}art/`
const picture = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src })

async function draw(link) {
  const c = document.createElement('canvas')
  c.width = 1200; c.height = 1600
  const x = c.getContext('2d')
  const [village, pip, qr] = await Promise.all([picture(`${ART}village.jpg`), picture(`${ART}ask/pip.webp`),
    QRCode.toDataURL(link, { margin: 1, width: 620, color: { dark: '#5c0c18', light: '#FFF6E0' } }).then(picture),
    document.fonts.load('100px "Berkshire Swash"'), document.fonts.load('700 44px "Baloo 2"')])
  const s = Math.max(1200 / village.width, 900 / village.height)
  x.drawImage(village, (1200 - village.width * s) / 2, (900 - village.height * s) * 0.8, village.width * s, village.height * s)
  x.save(); x.shadowColor = 'rgba(20,8,30,.6)'; x.shadowBlur = 26; x.shadowOffsetY = 14
  const h = 760; x.drawImage(pip, 600 - (pip.width * h / pip.height) / 2, 100, pip.width * h / pip.height, h)
  x.restore()
  // The snowy edge and the red below, as on the question screens.
  x.save(); x.translate(0, 800); x.scale(1200 / 390, 3)
  for (const [d, f] of [['M0 22C40 4 78 6 118 18S196 34 238 20S330 0 390 16V46H0Z', '#cfd8f2'], ['M0 27C40 10 78 12 118 23S196 39 238 26S330 7 390 22V46H0Z', '#fffaf0'], ['M0 40C50 28 90 32 130 38S220 46 262 38S340 28 390 36V300H0Z', '#7d1523']]) { x.fillStyle = f; x.fill(new Path2D(d)) }
  x.restore()
  x.fillStyle = '#FFF6E0'; x.beginPath(); x.roundRect(60, 960, 580, 580, 40); x.fill()
  x.drawImage(qr, 80, 980, 540, 540)
  x.font = '96px "Berkshire Swash"'
  ;['Scan me,', 'then tap', 'your name'].forEach((t, i) => x.fillText(t, 690, 1130 + i * 108))
  x.fillStyle = '#FFD9B8'; x.font = '700 42px "Baloo 2"'
  ;['You’ll need the', 'family password.'].forEach((t, i) => x.fillText(t, 692, 1428 + i * 54))
  return c.toDataURL('image/jpeg', 0.92)
}

export default function QrCard({ link }) {
  const [card, setCard] = useState(null)
  const [copied, setCopied] = useState(false)
  useEffect(() => { let on = true; draw(link).then(u => on && setCard(u), e => console.warn('No QR card', e)); return () => { on = false } }, [link])
  const copy = async () => { try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { /* the picture still works */ } }
  return (
    <div className="qr-card">
      {card && <img src={card} alt="A card with the family's QR code" />}
      <div>
        <h3>Your family's QR code</h3>
        <p>People scan it, type the family password and tap their name. No login needed.</p>
        <div className="row">
          {card && <a className="btn gold" href={card} download="scan-me.jpg">Save the picture</a>}
          <button type="button" className="btn ghost" onClick={copy}>{copied ? 'Copied!' : 'Copy the link'}</button>
        </div>
      </div>
    </div>
  )
}
