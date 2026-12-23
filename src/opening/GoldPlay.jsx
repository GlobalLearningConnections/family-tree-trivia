// The big golden play button. Every part of the start moves on with the same one.
import './opening.css'

export default function GoldPlay({ label, onClick, disabled }) {
  return (
    <button type="button" className="gold-play" onClick={onClick} disabled={disabled}>
      <span className="gold-play-disc" aria-hidden="true"><svg viewBox="0 0 100 100"><path d="M37 26 Q37 20 43 23 L78 45 Q84 50 78 55 L43 77 Q37 80 37 74Z" fill="#7d1523" /></svg></span>
      <strong>{label}</strong>
    </button>
  )
}

// Slow golden sparkles over a screen that should feel like magic.
export const Sparkles = () => <div className="sparkles" aria-hidden="true">{Array.from({ length: 16 }, (_, i) => <i key={i} style={{ left: `${(i * 37 + 9) % 97}%`, top: `${(i * 23 + 5) % 92}%`, animationDelay: `${(i * 0.37) % 2.6}s`, scale: `${0.6 + (i % 4) * 0.3}` }} />)}</div>
