// Pip, the station elf: an original character, painted in a classic hand-drawn
// cartoon style. While talking, his mouth flips between two painted frames.
const BASE = import.meta.env.BASE_URL
export default function Elf({ talking = false }) {
  return (
    <div className={`elf${talking ? ' talking' : ''}`} role="img" aria-label="Pip the station elf">
      <img className="elf-still" src={`${BASE}art/elf/pip.png`} alt="" />
      <img className="elf-talk" src={`${BASE}art/elf/pip-talk.png`} alt="" />
    </div>
  )
}
