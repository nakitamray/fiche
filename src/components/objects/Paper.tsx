/**
 * Paper objects: an unlined deckle-edged parchment slip held by a brass
 * clip, and a perforated guest check. Both sit on the table with a soft
 * shadow under them.
 */

function rand(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/** torn, slightly uneven paper edge as a clip-path */
function deckle(seed: number, depth = 4): string {
  const r = rand(seed);
  const pts: string[] = [];
  const steps = 48;
  for (let i = 0; i <= steps; i++) pts.push(`${(i / steps) * 100}% ${(r() * depth).toFixed(1)}px`);
  for (let i = 0; i <= steps; i++) pts.push(`calc(100% - ${(r() * depth).toFixed(1)}px) ${(i / steps) * 100}%`);
  for (let i = steps; i >= 0; i--) pts.push(`${(i / steps) * 100}% calc(100% - ${(r() * depth).toFixed(1)}px)`);
  for (let i = steps; i >= 0; i--) pts.push(`${(r() * depth).toFixed(1)}px ${(i / steps) * 100}%`);
  return `polygon(${pts.join(",")})`;
}

const FIBRES =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='f'><feTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .55  0 0 0 0 .45  0 0 0 0 .3  0 0 0 .07 0'/></filter><rect width='100%' height='100%' filter='url(%23f)'/></svg>\")";

export function BrassClip({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 40" className={className} aria-hidden>
      <defs>
        <linearGradient id="clip-brass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f3e2b4" />
          <stop offset="0.5" stopColor="#b89355" />
          <stop offset="1" stopColor="#8a6a33" />
        </linearGradient>
      </defs>
      <path d="M6 22 L58 22 L54 38 L10 38 Z" fill="url(#clip-brass)" />
      <path d="M18 22 C 18 6, 46 6, 46 22" fill="none" stroke="#8a6a33" strokeWidth="2.4" />
      <path d="M22 22 C 22 11, 42 11, 42 22" fill="none" stroke="#e2c98f" strokeWidth="1.4" />
      <path d="M10 26 L54 26" stroke="#fff" strokeOpacity="0.5" strokeWidth="1" />
    </svg>
  );
}

export function Parchment({
  children,
  seed = 7,
  clip = true,
  className = "",
  tilt = 0,
}: {
  children: React.ReactNode;
  seed?: number;
  clip?: boolean;
  className?: string;
  tilt?: number;
}) {
  return (
    <div className={`relative drop-shadow-object ${className}`} style={tilt ? { transform: `rotate(${tilt}deg)` } : undefined}>
      <div
        className="bg-paper transition-colors duration-1000"
        style={{ clipPath: deckle(seed), backgroundImage: FIBRES }}
      >
        {children}
      </div>
      {clip && <BrassClip className="absolute left-1/2 top-[-14px] h-[34px] w-[56px] -translate-x-1/2" />}
    </div>
  );
}

/** a waiter's guest check: perforated top, faint ruled lines */
export function GuestCheck({
  title,
  number,
  children,
  tilt = 0,
  className = "",
}: {
  title: string;
  number?: string;
  children: React.ReactNode;
  tilt?: number;
  className?: string;
}) {
  return (
    <div className={`relative drop-shadow-object ${className}`} style={tilt ? { transform: `rotate(${tilt}deg)` } : undefined}>
      <div
        className="bg-[#fffdf7] px-6 pb-6 pt-6"
        style={{
          WebkitMaskImage: "radial-gradient(circle at 6px 0, transparent 3px, #000 3.5px)",
          WebkitMaskSize: "12px 100%",
          WebkitMaskRepeat: "repeat-x",
          maskImage: "radial-gradient(circle at 6px 0, transparent 3px, #000 3.5px)",
          maskSize: "12px 100%",
          maskRepeat: "repeat-x",
          backgroundImage: "repeating-linear-gradient(180deg, transparent 0 31px, rgba(35,70,140,0.12) 31px 32px)",
          backgroundPosition: "0 52px",
        }}
      >
        <div className="mb-3 flex items-baseline justify-between border-b-2 border-ink/80 pb-2">
          <span className="font-cond text-[13px] font-bold uppercase tracking-[0.24em]">{title}</span>
          {number && <span className="font-cond text-[12px] tracking-[0.12em] text-muted">n° {number}</span>}
        </div>
        {children}
      </div>
    </div>
  );
}
