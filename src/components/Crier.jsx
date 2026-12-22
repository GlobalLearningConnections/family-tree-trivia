// Barnaby Bellweather, the market's town crier: an original character painted in
// the same hand-drawn cartoon style as Pip. He rings his bell while he talks.
const BASE = import.meta.env.BASE_URL
export default function Crier({ talking = false, ringing = false }) {
  return (
    <div className={`crier${talking ? ' talking' : ''}${ringing ? ' ringing' : ''}`} role="img" aria-label="Barnaby the town crier">
      <img className="crier-still" src={`${BASE}art/crier/crier.png`} alt="" />
      <img className="crier-talk" src={`${BASE}art/crier/crier-talk.png`} alt="" />
    </div>
  )
}
