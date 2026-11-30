/** a glass cake dome: mostly reflection, a brass knob, a rim of light */
export function Cloche({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 200" className={className} aria-hidden>
      <defs>
        <linearGradient id="cloche-glass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.32" />
          <stop offset="0.5" stopColor="#f4f1ea" stopOpacity="0.12" />
          <stop offset="1" stopColor="#d8d0c2" stopOpacity="0.28" />
        </linearGradient>
        <radialGradient id="cloche-knob" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#f6e7bd" />
          <stop offset="0.6" stopColor="#b89355" />
          <stop offset="1" stopColor="#8a6a33" />
        </radialGradient>
      </defs>
      {/* dome */}
      <path d="M14 188 C 10 70, 70 26, 110 26 C 150 26, 210 70, 206 188 Z" fill="url(#cloche-glass)" stroke="#ffffff" strokeOpacity="0.85" strokeWidth="1.6" />
      <path d="M14 188 C 10 70, 70 26, 110 26 C 150 26, 210 70, 206 188" fill="none" stroke="#a99c88" strokeOpacity="0.35" strokeWidth="0.8" />
      {/* specular highlights */}
      <path d="M44 150 C 40 96, 64 60, 96 46" stroke="#fff" strokeWidth="7" strokeLinecap="round" fill="none" opacity="0.85" />
      <path d="M58 166 C 56 150, 56 140, 58 128" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.6" />
      <path d="M176 120 C 180 140, 182 160, 182 176" stroke="#fff" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.5" />
      {/* rim */}
      <ellipse cx="110" cy="188" rx="96" ry="7" fill="none" stroke="#fff" strokeOpacity="0.9" strokeWidth="2" />
      {/* knob */}
      <rect x="104" y="16" width="12" height="12" rx="2" fill="url(#cloche-knob)" />
      <circle cx="110" cy="13" r="8" fill="url(#cloche-knob)" />
    </svg>
  );
}
