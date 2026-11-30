"use client";

import { useEffect, useRef } from "react";

/**
 * A dusting of flour over whatever it covers. Moving the pointer leaves a
 * faint trail that settles and fades; holding the button down draws a line
 * in it (a heart, a circle, a note to yourself) that lingers a while.
 *
 * The canvas never takes pointer events — it listens on its parent, so
 * whatever sits underneath stays clickable and draggable.
 */

interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  born: number;
  life: number;
}

export function Flour({ className = "" }: { className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current;
    const host = el?.parentElement;
    if (!el || !host) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let dpr = window.devicePixelRatio || 1;
    const resize = () => {
      dpr = window.devicePixelRatio || 1;
      el.width = host.clientWidth * dpr;
      el.height = host.clientHeight * dpr;
      el.style.width = `${host.clientWidth}px`;
      el.style.height = `${host.clientHeight}px`;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    const motes: Mote[] = [];
    const traced: Mote[] = [];
    let down = false;
    let last: { x: number; y: number } | null = null;

    const at = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };

    const sprinkle = (x: number, y: number, n: number, into: Mote[], life: number, spread: number) => {
      const now = performance.now();
      for (let i = 0; i < n; i++) {
        into.push({
          x: x + (Math.random() - 0.5) * spread,
          y: y + (Math.random() - 0.5) * spread,
          vx: (Math.random() - 0.5) * 0.25,
          vy: Math.random() * 0.18 + 0.02,
          r: Math.random() * 1.3 + 0.4,
          born: now,
          life: life * (0.6 + Math.random() * 0.6),
        });
      }
    };

    const move = (e: PointerEvent) => {
      const p = at(e);
      if (down && last) {
        // fill the gap so a fast stroke stays continuous
        const steps = Math.ceil(Math.hypot(p.x - last.x, p.y - last.y) / 3);
        for (let i = 0; i <= steps; i++) {
          const t = steps ? i / steps : 0;
          sprinkle(last.x + (p.x - last.x) * t, last.y + (p.y - last.y) * t, 3, traced, 9000, 5);
        }
      } else if (!reduced) {
        sprinkle(p.x, p.y, 3, motes, 1400, 10);
      }
      last = p;
    };
    const press = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest("a,button,input,select,textarea,[data-drag]")) return;
      down = true;
      last = at(e);
    };
    const release = () => {
      down = false;
    };
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerdown", press);
    window.addEventListener("pointerup", release);

    let raf = 0;
    const draw = () => {
      const now = performance.now();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, el.width, el.height);
      for (const list of [traced, motes]) {
        for (let i = list.length - 1; i >= 0; i--) {
          const m = list[i];
          const age = (now - m.born) / m.life;
          if (age >= 1) {
            list.splice(i, 1);
            continue;
          }
          if (list === motes) {
            m.x += m.vx;
            m.y += m.vy;
          }
          const a = (1 - age) * (list === traced ? 0.9 : 0.75);
          // a speck of shadow under each grain so it reads on white marble
          ctx.fillStyle = `rgba(120, 100, 78, ${a * 0.22})`;
          ctx.beginPath();
          ctx.arc(m.x + 0.6, m.y + 0.8, m.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(255, 255, 252, ${a})`;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerdown", press);
      window.removeEventListener("pointerup", release);
    };
  }, []);

  return <canvas ref={canvas} className={`pointer-events-none absolute inset-0 z-20 ${className}`} aria-hidden />;
}
