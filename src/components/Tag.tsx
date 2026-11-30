"use client";

import { motion, useMotionValue, useSpring } from "framer-motion";
import type { Stamp as StampKind } from "@/lib/ast";

/**
 * The tiny white cardstock flag stuck in a brass wire holder, from the
 * pastry case. Brush past it and it wobbles.
 */
export function CardTag({
  children,
  tone = "ink",
  tilt = 0,
  stand = false,
  className = "",
}: {
  children: React.ReactNode;
  tone?: "ink" | "terracotta" | "cobalt";
  tilt?: number;
  /** stand on its own brass pick (for things on the table) */
  stand?: boolean;
  className?: string;
}) {
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const sx = useSpring(rx, { stiffness: 260, damping: 8 });
  const sy = useSpring(ry, { stiffness: 260, damping: 8 });
  const color = tone === "terracotta" ? "text-terracotta" : tone === "cobalt" ? "text-cobalt" : "text-ink";

  return (
    <span className={`inline-flex flex-col items-center [perspective:500px] ${className}`}>
      <motion.span
        className="relative inline-flex"
        style={{ rotateX: sx, rotateY: sy, rotate: tilt, transformOrigin: "50% 100%" }}
        onPointerMove={(e) => {
          const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
          ry.set(((e.clientX - r.left) / r.width - 0.5) * 30);
          rx.set(-((e.clientY - r.top) / r.height - 0.5) * 24);
        }}
        onPointerLeave={() => {
          rx.set(0);
          ry.set(0);
        }}
      >
        {/* wire holder loop */}
        <svg viewBox="0 0 16 14" className="absolute -top-[9px] left-1/2 h-[14px] w-[16px] -translate-x-1/2" aria-hidden>
          <path d="M8 14 V6 M8 6 a3.2 3.2 0 1 1 0.01 0" fill="none" stroke="#B89355" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
        <span
          className={`label inline-block bg-[#fffdf8] px-2.5 py-1.5 text-[11px] leading-tight shadow-object ring-1 ring-ink/10 ${color}`}
        >
          {children}
        </span>
      </motion.span>
      {stand && (
        <>
          <span className="brass h-7 w-[2px]" />
          <span className="brass h-[3px] w-6 rounded-full" />
        </>
      )}
    </span>
  );
}

/** ink stamp pressed slightly crooked: tested / house special / sold out */
export function Stamp({ kind, className = "", color = "#8E2927" }: { kind: StampKind; className?: string; color?: string }) {
  const rot = kind === "tested" ? -9 : kind === "house special" ? 8 : -4;
  const arc = `arc-${kind.replace(" ", "-")}`;
  return (
    <svg viewBox="0 0 120 120" className={`pointer-events-none ${className}`} style={{ transform: `rotate(${rot}deg)` }} aria-label={kind}>
      <defs>
        <path id={arc} d="M 24 60 A 36 36 0 1 1 96 60" />
        <filter id="ink-rough">
          <feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="2.2" />
        </filter>
      </defs>
      <g filter="url(#ink-rough)" opacity="0.85">
        <circle cx="60" cy="60" r="54" fill="none" stroke={color} strokeWidth="2.6" />
        <circle cx="60" cy="60" r="45" fill="none" stroke={color} strokeWidth="1" />
        <text fontFamily="var(--font-cond)" fontWeight="600" fontSize="9.5" letterSpacing="2.6" fill={color}>
          <textPath href={`#${arc}`} startOffset="50%" textAnchor="middle">
            FICHE · BOULANGERIE
          </textPath>
        </text>
        {kind === "house special" ? (
          <>
            <text x="60" y="64" textAnchor="middle" fontFamily="var(--font-serif)" fontStyle="italic" fontSize="19" fill={color}>
              house
            </text>
            <text x="60" y="82" textAnchor="middle" fontFamily="var(--font-serif)" fontStyle="italic" fontSize="19" fill={color}>
              special
            </text>
          </>
        ) : (
          <text x="60" y="70" textAnchor="middle" fontFamily="var(--font-serif)" fontStyle="italic" fontSize="22" fill={color}>
            {kind}
          </text>
        )}
      </g>
    </svg>
  );
}
