"use client";

/**
 * Numbers that roll like the drum on a mechanical scale. Each digit is a
 * strip of 0–9 slid into place; everything else (., %, g) stays put.
 */
export function Odometer({ value, className = "" }: { value: string; className?: string }) {
  return (
    <span className={`inline-flex overflow-hidden tabular-nums ${className}`} aria-label={value}>
      {value.split("").map((ch, i) => {
        if (!/\d/.test(ch)) {
          return (
            <span key={`${i}-${ch}`} aria-hidden>
              {ch}
            </span>
          );
        }
        const d = Number(ch);
        return (
          <span key={i} className="relative inline-block h-[1em] w-[0.6em] overflow-hidden leading-none" aria-hidden>
            <span
              className="absolute left-0 top-0 flex flex-col transition-transform duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)]"
              style={{ transform: `translateY(${-d}em)` }}
            >
              {Array.from({ length: 10 }, (_, n) => (
                <span key={n} className="block h-[1em] leading-none">
                  {n}
                </span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
}
