"use client";

import { useEffect, useId, useRef, useState } from "react";

/**
 * Antique wall mirror in a brushed-brass frame, with the notched
 * (concave) corners of the café menu mirrors. The shape is drawn to the
 * element's real size so the notches stay round.
 */
function framePath(w: number, h: number, r: number, inset: number): string {
  const x0 = inset;
  const y0 = inset;
  const x1 = w - inset;
  const y1 = h - inset;
  const n = Math.max(4, r - inset);
  return [
    `M${x0 + n} ${y0}`,
    `H${x1 - n}`,
    `A${n} ${n} 0 0 0 ${x1} ${y0 + n}`,
    `V${y1 - n}`,
    `A${n} ${n} 0 0 0 ${x1 - n} ${y1}`,
    `H${x0 + n}`,
    `A${n} ${n} 0 0 0 ${x0} ${y1 - n}`,
    `V${y0 + n}`,
    `A${n} ${n} 0 0 0 ${x0 + n} ${y0}`,
    "Z",
  ].join(" ");
}

export function Mirror({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 320, h: 420 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { w, h } = size;
  const R = 26;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <div ref={ref} className={`relative drop-shadow-object ${className}`}>
      <svg className="absolute inset-0 h-full w-full" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden>
        <defs>
          <linearGradient id={`mirror-brass-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f3e2b4" />
            <stop offset="0.3" stopColor="#c9a466" />
            <stop offset="0.55" stopColor="#a8823f" />
            <stop offset="0.8" stopColor="#e2c98f" />
            <stop offset="1" stopColor="#9c7637" />
          </linearGradient>
          <linearGradient id={`mirror-glass-${uid}`} x1="0" y1="0" x2="0.6" y2="1">
            <stop offset="0" stopColor="#5d5648" />
            <stop offset="0.45" stopColor="#3b362f" />
            <stop offset="1" stopColor="#2b2722" />
          </linearGradient>
          <linearGradient id={`mirror-sheen-${uid}`} x1="0" y1="0" x2="1" y2="0.35">
            <stop offset="0.15" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.24" stopColor="#fff3d8" stopOpacity="0.16" />
            <stop offset="0.34" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.66" stopColor="#fff3d8" stopOpacity="0.08" />
            <stop offset="0.72" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <filter id={`mirror-foxing-${uid}`}>
            <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="3" />
            <feColorMatrix values="0 0 0 0 0.85  0 0 0 0 0.78  0 0 0 0 0.62  0 0 0 0.9 -0.42" />
          </filter>
        </defs>
        <path d={framePath(w, h, R, 0)} fill={`url(#mirror-brass-${uid})`} />
        <path d={framePath(w, h, R, 3)} fill="none" stroke="#7a5a28" strokeOpacity="0.5" strokeWidth="0.8" />
        <path d={framePath(w, h, R, 9)} fill="#8a6a33" />
        <path d={framePath(w, h, R, 10)} fill={`url(#mirror-glass-${uid})`} />
        {/* old silvering going cloudy */}
        <clipPath id={`mirror-clip-${uid}`}>
          <path d={framePath(w, h, R, 10)} />
        </clipPath>
        <g clipPath={`url(#mirror-clip-${uid})`}>
          <rect width={w} height={h} filter={`url(#mirror-foxing-${uid})`} opacity="0.5" />
        </g>
        <path d={framePath(w, h, R, 10)} fill={`url(#mirror-sheen-${uid})`} />
      </svg>
      <div className="relative px-8 py-8">{children}</div>
    </div>
  );
}

/** a row of the menu: NAME ......... value */
export function MenuLine({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline gap-2 font-cond text-[14px] font-semibold uppercase tracking-[0.14em]">
      <span className="text-[#f0dcae]">{name}</span>
      <span className="flex-1 translate-y-[-0.25em] border-b-2 border-dotted border-[#d9b36a]/45" />
      <span className="text-[#e7c27a]">{children}</span>
    </div>
  );
}
