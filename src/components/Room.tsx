"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { cloudConfigured } from "@/lib/supabase";
import { useLibrary } from "@/lib/store";

const LINKS = [
  { href: "/", label: "the counter" },
  { href: "/new", label: "new bake" },
  { href: "/graph", label: "flavor map" },
  { href: "/cookbook", label: "cookbook" },
];

type Light = "morning" | "golden";
const LIGHT_KEY = "fiche.light";

/**
 * Window light thrown across the top-left of the room. Panes are warm,
 * mullions are faint shadow, everything soft-edged. Multiplied onto
 * whatever is underneath, so it falls on the objects too.
 */
function WindowLight() {
  const cols = 3;
  const rows = 4;
  const pane = { w: 200, h: 230, gap: 22 };
  const W = cols * pane.w + (cols - 1) * pane.gap;
  const H = rows * pane.h + (rows - 1) * pane.gap;
  return (
    <div className="no-print pointer-events-none fixed inset-0 z-40 overflow-hidden" style={{ mixBlendMode: "multiply" }} aria-hidden>
      <div className="sun-drift absolute" style={{ left: "-14vw", top: "-30vh", width: "min(78vw, 1100px)", transformOrigin: "0 0" }}>
        <svg viewBox={`-60 -60 ${W + 120} ${H + 120}`} className="h-auto w-full" style={{ filter: "blur(16px)" }}>
          {/* the frame's shadow around the light */}
          <rect x="-60" y="-60" width={W + 120} height={H + 120} fill="var(--sun-shadow)" />
          {Array.from({ length: rows * cols }, (_, i) => {
            const c = i % cols;
            const r = Math.floor(i / cols);
            return (
              <rect
                key={i}
                x={c * (pane.w + pane.gap)}
                y={r * (pane.h + pane.gap)}
                width={pane.w}
                height={pane.h}
                fill="#fff6e2"
                style={{ fill: "var(--sun)" }}
              />
            );
          })}
        </svg>
      </div>
      {/* late light pooling from the brass lamps */}
      <div className="absolute inset-0 transition-colors duration-1000" style={{ background: "radial-gradient(70% 60% at 85% 10%, var(--glow), transparent 70%)" }} />
    </div>
  );
}

function LightSwitch() {
  const [light, setLight] = useState<Light>("morning");
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LIGHT_KEY) as Light | null;
      if (saved === "golden" || saved === "morning") setLight(saved);
    } catch {}
  }, []);
  useEffect(() => {
    document.documentElement.dataset.light = light;
    try {
      window.localStorage.setItem(LIGHT_KEY, light);
    } catch {}
  }, [light]);

  const golden = light === "golden";
  return (
    <button
      onClick={() => setLight(golden ? "morning" : "golden")}
      className="label flex items-center gap-2 text-[10.5px] text-muted hover:text-ink"
      aria-label={golden ? "switch to morning light" : "switch to golden hour"}
    >
      <span className={golden ? "" : "text-ink"}>9:00</span>
      <span className="relative h-4 w-8 rounded-full bg-ink/10 ring-1 ring-brass/60">
        <span
          className="brass absolute top-[2px] h-3 w-3 rounded-full shadow-object transition-all duration-500"
          style={{ left: golden ? 16 : 2 }}
        />
      </span>
      <span className={golden ? "text-ink" : ""}>17:00</span>
    </button>
  );
}

/** a tiny S-hook hanging off the rail */
function Hook() {
  return (
    <svg viewBox="0 0 10 18" className="h-[18px] w-[10px]" aria-hidden>
      <path d="M5 0 V6 a3 3 0 1 0 3 3" fill="none" stroke="#B89355" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function Account() {
  const { session, sync } = useLibrary();
  if (!cloudConfigured()) return null;
  const label = !session ? "sign in" : sync === "error" ? "not saved" : sync === "saving" ? "saving…" : "saved";
  return (
    <Link href="/account" className="label text-[10.5px] text-muted hover:text-ink">
      {label}
    </Link>
  );
}

export function Room({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return (
    <div className="relative min-h-screen">
      <WindowLight />

      <header className="no-print relative z-10 bg-plaster transition-colors duration-1000">
        <div className="mx-auto flex max-w-6xl items-end justify-between px-5 pt-6 sm:px-8">
          <Link href="/" className="pb-5 font-serif text-[44px] leading-none tracking-[-0.01em]" aria-label="fiche">
            fiche
          </Link>
          <div className="flex items-center gap-5 pb-6">
            <Account />
            <LightSwitch />
          </div>
        </div>
        {/* the picture rail */}
        <div className="brass h-[5px] w-full shadow-[0_3px_6px_rgba(45,35,25,0.18)]" />
        <nav className="mx-auto flex max-w-6xl flex-wrap gap-x-9 gap-y-2 px-5 pb-4 sm:px-8">
          {LINKS.map((l) => {
            const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
            return (
              <Link key={l.href} href={l.href} className="group flex flex-col items-center">
                <span className="h-2 w-px bg-brass/70" />
                <Hook />
                <span
                  className={`-mt-0.5 font-serif text-[19px] italic leading-none transition-colors ${active ? "text-ink" : "text-muted group-hover:text-ink"}`}
                >
                  {l.label}
                </span>
                <span className={`mt-1 h-px w-full ${active ? "bg-brass" : "bg-transparent"}`} />
              </Link>
            );
          })}
        </nav>
        {/* where wall meets counter */}
        <div className="h-px bg-ink/10" />
      </header>

      <main className="relative z-0 mx-auto w-full max-w-6xl px-5 pb-24 pt-10 sm:px-8">{children}</main>

      <footer className="no-print mx-auto flex max-w-6xl items-center justify-between px-5 pb-8 sm:px-8">
        <span className="label text-[10px] text-muted">fiche · every bake has a hash</span>
        <span className="font-serif text-[17px] italic text-muted">à demain</span>
      </footer>
    </div>
  );
}
