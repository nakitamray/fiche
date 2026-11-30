"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AXIS_NAMES, flavorMap } from "@/lib/flavor";
import { useLibrary } from "@/lib/store";
import { Flour } from "@/components/objects/Flour";

const CARD_W = 168;
const CARD_H = 92;

const AXIS_INK: Record<string, string> = {
  nutty: "#9a6a3a",
  caramel: "#b7793a",
  bright: "#c9a227",
  berry: "#7a2440",
  spice: "#8c4a2a",
  floral: "#c07a8c",
  cocoa: "#3f2618",
  custard: "#d6b45a",
  plain: "#8a7e72",
};

export default function FlavorGraph() {
  const { library } = useLibrary();
  const { points, edges } = useMemo(() => flavorMap(library.repos), [library.repos]);
  const board = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 1000, h: 620 });
  const [pos, setPos] = useState<Record<string, { x: number; y: number }>>({});
  const [hover, setHover] = useState<string>();
  const drag = useRef<{ slug: string; dx: number; dy: number } | null>(null);

  useEffect(() => {
    const el = board.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // PCA puts near-identical bakes on top of each other; nudge them apart
  const home = useMemo(() => {
    const ps = points.map((p) => ({ x: p.x * (size.w - CARD_W), y: p.y * (size.h - CARD_H) }));
    for (let it = 0; it < 120; it++) {
      for (let i = 0; i < ps.length; i++) {
        for (let j = i + 1; j < ps.length; j++) {
          const dx = ps[j].x - ps[i].x;
          const dy = ps[j].y - ps[i].y;
          const ox = CARD_W + 14 - Math.abs(dx);
          const oy = CARD_H + 14 - Math.abs(dy);
          if (ox > 0 && oy > 0) {
            if (ox / CARD_W < oy / CARD_H) {
              const push = (ox / 2) * (dx < 0 ? -1 : 1);
              ps[i].x -= push;
              ps[j].x += push;
            } else {
              const push = (oy / 2) * (dy < 0 ? -1 : 1);
              ps[i].y -= push;
              ps[j].y += push;
            }
          }
        }
      }
      for (const p of ps) {
        p.x = Math.min(Math.max(8, p.x), size.w - CARD_W - 8);
        p.y = Math.min(Math.max(8, p.y), size.h - CARD_H - 8);
      }
    }
    return ps.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) }));
  }, [points, size]);

  const at = (slug: string, i: number) => pos[slug] ?? home[i];

  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    const el = board.current;
    if (!d || !el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.round(Math.min(Math.max(0, e.clientX - rect.left - d.dx), size.w - CARD_W));
    const y = Math.round(Math.min(Math.max(0, e.clientY - rect.top - d.dy), size.h - CARD_H));
    setPos((p) => ({ ...p, [d.slug]: { x, y } }));
  };

  return (
    <div>
      <section className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="label text-terracotta">what tastes like what</p>
          <h1 className="mt-4 font-serif text-[62px] leading-[0.92] tracking-[-0.015em] sm:text-[88px]">
            the flavor <span className="italic">map</span>
          </h1>
          <p className="mt-5 font-serif text-[21px] leading-snug text-ink/80">
            each recipe&apos;s main line, set down by what&apos;s in it and what the tasting notes say. close together tastes alike.
            move the cards around, or draw in the flour.
          </p>
        </div>
        <button onClick={() => setPos({})} className="btn-quiet">
          set the table again
        </button>
      </section>

      <div
        ref={board}
        className="relative mt-10 h-[660px] touch-none select-none"
        onPointerMove={onMove}
        onPointerUp={() => (drag.current = null)}
        onPointerLeave={() => (drag.current = null)}
      >
        <Flour />
        <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
          <defs>
            <filter id="dusted">
              <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" result="n" />
              <feDisplacementMap in="SourceGraphic" in2="n" scale="4" />
              <feGaussianBlur stdDeviation="0.8" />
            </filter>
          </defs>
          {edges.map(([a, b, s]) => {
            const pa = at(points[a].slug, a);
            const pb = at(points[b].slug, b);
            const lit = hover === points[a].slug || hover === points[b].slug;
            const line = { x1: pa.x + CARD_W / 2, y1: pa.y + CARD_H / 2, x2: pb.x + CARD_W / 2, y2: pb.y + CARD_H / 2 };
            return (
              <g key={`${a}-${b}`} filter="url(#dusted)" opacity={lit ? 1 : Math.round((0.5 + (s - 0.55) * 1.2) * 100) / 100}>
                {/* a trail of flour: a soft shadowed edge with white on top */}
                <line {...line} stroke="rgba(120,100,78,0.32)" strokeWidth={lit ? 7 : 5} strokeLinecap="round" transform="translate(1 1.5)" />
                <line {...line} stroke="#ffffff" strokeWidth={lit ? 6 : 4} strokeLinecap="round" strokeDasharray="1 3" />
              </g>
            );
          })}
        </svg>

        {points.map((p, i) => {
          const { x, y } = at(p.slug, i);
          const max = Math.max(1, ...AXIS_NAMES.map((a) => p.axes[a]));
          return (
            <div
              key={p.slug}
              data-drag
              className="absolute z-10 cursor-grab active:cursor-grabbing"
              style={{ left: x, top: y, width: CARD_W, height: CARD_H, transform: `rotate(${((i * 37) % 7) - 3}deg)` }}
              onPointerDown={(e) => {
                const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                drag.current = { slug: p.slug, dx: e.clientX - rect.left, dy: e.clientY - rect.top };
              }}
              onPointerEnter={() => setHover(p.slug)}
              onPointerLeave={() => setHover(undefined)}
            >
              {/* brass card holder */}
              <svg viewBox="0 0 16 14" className="absolute -top-[10px] left-1/2 h-[14px] w-[16px] -translate-x-1/2" aria-hidden>
                <path d="M8 14 V6 M8 6 a3.2 3.2 0 1 1 0.01 0" fill="none" stroke="#B89355" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
              <div className={`flex h-full flex-col bg-[#fffdf8] px-3 py-2.5 transition-shadow ${hover === p.slug ? "shadow-lifted" : "shadow-object"}`}>
                <Link
                  href={`/r/${p.slug}`}
                  className="font-serif text-[18px] italic leading-[1.05] text-ink hover:text-terracotta"
                  onPointerDown={(e) => e.stopPropagation()}
                  draggable={false}
                >
                  {p.title}
                </Link>
                <span className="font-hand mt-auto text-[17px] leading-none" style={{ color: AXIS_INK[p.dominant] }}>
                  {p.dominant}
                </span>
                <div className="mt-1.5 flex h-2.5 items-end gap-[2px]" title="nutty · caramel · bright · berry · spice · floral · cocoa · custard">
                  {AXIS_NAMES.map((a) => (
                    <span key={a} className="w-full rounded-[1px]" style={{ height: `${(p.axes[a] / max) * 100}%`, minHeight: 1, background: AXIS_INK[a] }} />
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex flex-wrap gap-x-5 gap-y-1">
        {AXIS_NAMES.map((a) => (
          <span key={a} className="flex items-center gap-1.5 font-hand text-[18px] text-muted">
            <span className="inline-block h-2 w-2 rounded-full" style={{ background: AXIS_INK[a] }} />
            {a}
          </span>
        ))}
      </div>
    </div>
  );
}
