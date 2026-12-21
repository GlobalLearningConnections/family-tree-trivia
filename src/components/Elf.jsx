// Pip, the station elf: an original character who reads roll call from a magic scroll.
// talking=true moves the mouth while a name is being read.
export default function Elf({ talking = false }) {
  return (
    <svg className={`elf${talking ? ' talking' : ''}`} viewBox="0 0 220 300" role="img" aria-label="Pip the station elf">
      <defs>
        <radialGradient id="elf-cheek"><stop offset="0" stopColor="#FF7A9A" stopOpacity=".75" /><stop offset="1" stopColor="#FF7A9A" stopOpacity="0" /></radialGradient>
        <linearGradient id="elf-coat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2E9E4F" /><stop offset="1" stopColor="#1C6B34" /></linearGradient>
      </defs>
      {/* legs + curly shoes */}
      <rect x="84" y="242" width="16" height="34" fill="#D23A2E" />
      <rect x="120" y="242" width="16" height="34" fill="#FFF6E0" />
      <rect x="120" y="250" width="16" height="6" fill="#D23A2E" /><rect x="120" y="262" width="16" height="6" fill="#D23A2E" />
      <path d="M100 274 H70 Q58 274 60 262 Q66 270 74 266 Z" fill="#7A3E1E" />
      <path d="M120 274 H150 Q162 274 160 262 Q154 270 146 266 Z" fill="#7A3E1E" />
      <circle cx="61" cy="261" r="4" fill="#FFC94A" /><circle cx="159" cy="261" r="4" fill="#FFC94A" />
      {/* coat */}
      <path d="M70 160 Q110 140 150 160 L164 248 Q110 262 56 248 Z" fill="url(#elf-coat)" stroke="#123F20" strokeWidth="3" />
      <path d="M56 248 Q110 262 164 248 L160 236 Q110 250 60 236 Z" fill="#FFF6E0" />
      <path d="M60 238 l8 10 8 -10 8 10 8 -10 8 10 8 -10 8 10 8 -10 8 10 8 -10 8 10 8 -10 8 10" stroke="#D23A2E" strokeWidth="3" fill="none" />
      <rect x="70" y="198" width="80" height="12" fill="#3B1F2B" /><rect x="102" y="196" width="16" height="16" rx="2" fill="#FFC94A" />
      <circle cx="110" cy="176" r="4" fill="#FFC94A" /><circle cx="110" cy="224" r="4" fill="#FFC94A" />
      {/* collar */}
      <path d="M78 158 l12 14 10 -14 10 14 10 -14 10 14 12 -14 Z" fill="#D23A2E" />
      {/* arms holding the scroll */}
      <path d="M72 168 Q48 196 70 214" stroke="url(#elf-coat)" strokeWidth="18" fill="none" strokeLinecap="round" />
      <path d="M148 168 Q172 196 150 214" stroke="url(#elf-coat)" strokeWidth="18" fill="none" strokeLinecap="round" />
      <circle cx="72" cy="214" r="9" fill="#F6C7A0" /><circle cx="148" cy="214" r="9" fill="#F6C7A0" />
      {/* head */}
      <g className="elf-head">
        <path d="M52 112 L30 92 L58 104 Z" fill="#F6C7A0" stroke="#C98E66" strokeWidth="2" />
        <path d="M168 112 L190 92 L162 104 Z" fill="#F6C7A0" stroke="#C98E66" strokeWidth="2" />
        <circle cx="110" cy="114" r="52" fill="#F9D3AE" stroke="#C98E66" strokeWidth="2.5" />
        <circle cx="80" cy="128" r="14" fill="url(#elf-cheek)" /><circle cx="140" cy="128" r="14" fill="url(#elf-cheek)" />
        <g className="elf-eyes">
          <ellipse cx="92" cy="110" rx="6" ry="8" fill="#2A1A33" /><circle cx="94" cy="107" r="2" fill="#fff" />
          <ellipse cx="128" cy="110" rx="6" ry="8" fill="#2A1A33" /><circle cx="130" cy="107" r="2" fill="#fff" />
        </g>
        <path d="M82 96 Q92 90 100 96" stroke="#7A3E1E" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M120 96 Q128 90 138 96" stroke="#7A3E1E" strokeWidth="3" fill="none" strokeLinecap="round" />
        <circle cx="110" cy="124" r="7" fill="#F2A58A" />
        <ellipse className="elf-mouth" cx="110" cy="142" rx="12" ry="5" fill="#8E1E3A" />
        <path d="M96 138 Q110 150 124 138" stroke="#7A3E1E" strokeWidth="2.5" fill="none" strokeLinecap="round" className="elf-smile" />
        {/* hat */}
        <g className="elf-hat">
          <path d="M58 86 Q70 26 132 18 Q176 14 196 52 Q170 34 150 44 Q164 64 162 86 Z" fill="#2E9E4F" stroke="#123F20" strokeWidth="3" />
          <rect x="54" y="78" width="112" height="18" rx="9" fill="#FFF6E0" stroke="#D9C9A0" strokeWidth="2" />
          <path d="M60 87 h100" stroke="#D23A2E" strokeWidth="3" strokeDasharray="6 6" />
          <g className="elf-bell"><circle cx="196" cy="58" r="10" fill="#FFC94A" stroke="#B8862A" strokeWidth="2" /><circle cx="196" cy="62" r="2.5" fill="#7A5A14" /></g>
        </g>
      </g>
    </svg>
  )
}
