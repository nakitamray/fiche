"use client";

import { useId } from "react";
import { BakePhoto } from "./BakePhoto";

export type Rim = "cobalt" | "terracotta" | "celadon" | "plain";

const RIM_INK: Record<Rim, string> = { cobalt: "#23468C", terracotta: "#8E2927", celadon: "#8FAE9B", plain: "#D9D2C6" };

/**
 * Vintage porcelain, seen from above. The rim is hand-painted: two fine
 * bands and a ring of little sprigs. Whatever you pass as children sits in
 * the well, centred.
 */
export function Plate({
  size = 320,
  rim = "cobalt",
  children,
  photo,
  photoAlt = "the bake",
  className = "",
}: {
  size?: number | string;
  rim?: Rim;
  children?: React.ReactNode;
  /** a picture of the bake, sitting in the well */
  photo?: string;
  photoAlt?: string;
  className?: string;
}) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const ink = RIM_INK[rim];
  const sprigs = 28;
  return (
    <div
      className={`relative rounded-full shadow-object ${className}`}
      style={{ width: size, height: size, aspectRatio: "1 / 1" }}
    >
      <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <radialGradient id={`glaze-${id}`} cx="0.38" cy="0.32" r="0.8">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.65" stopColor="#f8f6f1" />
            <stop offset="1" stopColor="#ebe6dc" />
          </radialGradient>
          <radialGradient id={`well-${id}`} cx="0.5" cy="0.45" r="0.6">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.85" stopColor="#f7f4ee" />
            <stop offset="1" stopColor="#e9e3d8" />
          </radialGradient>
        </defs>
        <circle cx="100" cy="100" r="99" fill={`url(#glaze-${id})`} />
        <circle cx="100" cy="100" r="98.5" fill="none" stroke="#e2dbcf" strokeWidth="1" />
        {rim !== "plain" && (
          <g stroke={ink} fill="none" opacity="0.9">
            <circle cx="100" cy="100" r="93" strokeWidth="1.4" />
            <circle cx="100" cy="100" r="71" strokeWidth="0.8" />
            {Array.from({ length: sprigs }, (_, i) => {
              const a = (i / sprigs) * 360;
              return (
                <g key={i} transform={`rotate(${a} 100 100)`}>
                  <path d="M100 18 q-3 -5 0 -9 q3 4 0 9" fill={ink} stroke="none" opacity="0.85" />
                  <path d="M100 18 q-6 -1 -8 -5" strokeWidth="0.7" />
                  <path d="M100 18 q6 -1 8 -5" strokeWidth="0.7" />
                  <circle cx="100" cy="25" r="0.9" fill={ink} stroke="none" />
                </g>
              );
            })}
          </g>
        )}
        {/* the well, a touch lower than the rim */}
        <circle cx="100" cy="100" r="68" fill={`url(#well-${id})`} />
        <circle cx="100" cy="100" r="68" fill="none" stroke="#e4ddd1" strokeWidth="0.8" />
        {/* morning light catching the glaze */}
        <path d="M38 62 A70 70 0 0 1 86 24" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.8" />
      </svg>
      {photo && (
        <div className="absolute inset-[16.5%] overflow-hidden rounded-full shadow-[inset_0_2px_10px_rgba(45,35,25,0.25)]">
          <BakePhoto photo={photo} alt={photoAlt} className="h-full w-full" />
          <div className="pointer-events-none absolute inset-0 rounded-full shadow-[inset_0_0_0_1px_rgba(255,255,255,0.5),inset_0_3px_12px_rgba(45,35,25,0.3)]" />
        </div>
      )}
      <div className="absolute inset-[18%] flex items-center justify-center rounded-full text-center">{children}</div>
    </div>
  );
}
