// A QR code that makes the host's own phone the remote. It holds the game master key and the
// laptop is often on the TV, so it takes a second press and puts itself away again.
import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

const SHOW_MS = 60000

export default function RemoteQr({ link }) {
  const [step, setStep] = useState('off') // off, sure, on
  const [img, setImg] = useState('')
  useEffect(() => {
    if (step !== 'on') return
    let here = true
    const hide = () => setStep('off')
    const away = () => { if (document.hidden) hide() }
    QRCode.toDataURL(link, { margin: 2, width: 480, color: { dark: '#5c0c18', light: '#FFF6E0' } }).then(u => here && setImg(u), hide)
    const t = setTimeout(hide, SHOW_MS)
    document.addEventListener('visibilitychange', away)
    return () => { here = false; clearTimeout(t); document.removeEventListener('visibilitychange', away); setImg('') }
  }, [step, link])
  if (step === 'off') return <button type="button" className="btn ghost small" onClick={() => setStep('sure')}>Show a QR code</button>
  return (
    <div className="remote-qr">
      {step === 'sure' ? (<>
        <p><strong>Is this screen on the TV?</strong> Anyone who scans the code gets the remote and the answers.</p>
        <div className="row">
          <button type="button" className="btn small" onClick={() => setStep('on')}>It's private, show it</button>
          <button type="button" className="btn ghost small" onClick={() => setStep('off')}>Not now</button>
        </div>
      </>) : (<>
        {img && <img src={img} alt="QR code that makes your phone the remote" />}
        <div><p>Scan it with your phone's camera.</p><button type="button" className="btn ghost small" onClick={() => setStep('off')}>Hide it</button></div>
      </>)}
    </div>
  )
}
