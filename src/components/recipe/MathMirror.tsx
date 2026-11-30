"use client";

import type { Recipe } from "@/lib/ast";
import { guardrails, ratios, scaleToFlour, setHydration } from "@/lib/math";
import { Mirror, MenuLine } from "@/components/objects/Mirror";
import { Odometer } from "@/components/objects/Odometer";

const pct = (v: number, flour: number) => (flour >= 100 && v > 0 && v <= 150 ? `${v.toFixed(1)}%` : "—");

/**
 * Baker's math lettered on the brass mirror. The figures sit on little
 * drums, so dragging the flour weight ticks them over like a scale.
 */
export function MathMirror({ recipe, edit, readOnly }: { recipe: Recipe; edit: (fn: (r: Recipe) => Recipe) => void; readOnly: boolean }) {
  const r = ratios(recipe);
  const rails = guardrails(recipe);
  const rows: Array<[string, number]> = [
    ["hydration", r.hydration_pct],
    ["fat", r.fat_pct],
    ["sugar", r.sugar_pct],
    ["salt", r.salt_pct],
    ["egg", r.egg_pct],
    ["yeast", r.leavening_pct],
  ];

  return (
    <Mirror className="w-full">
      <p className="text-center font-serif text-[38px] italic leading-none text-[#e7c27a]">la balance</p>
      <p className="mt-3 text-center font-cond text-[34px] font-semibold leading-none tracking-[0.04em] text-[#f0dcae]">
        <Odometer value={String(Math.round(r.flour_g))} />
        <span className="ml-1 text-[18px]">g</span>
      </p>
      <p className="label mt-1 text-center text-[9.5px] text-[#f0dcae]/55">of flour, and everything against it</p>

      <div className="mt-6 space-y-2.5">
        {rows.map(([k, v]) => (
          <MenuLine key={k} name={k}>
            <Odometer value={pct(v, r.flour_g)} />
          </MenuLine>
        ))}
      </div>

      {!readOnly && r.flour_g > 0 && (
        <div className="mt-6 space-y-3">
          <label className="block">
            <span className="label flex justify-between text-[10px] text-[#f0dcae]/70">
              <span>flour</span>
              <span>{Math.round(r.flour_g)} g</span>
            </span>
            <input
              type="range"
              className="brass-range"
              min={50}
              max={Math.max(2000, r.flour_g)}
              step={10}
              value={r.flour_g}
              onChange={(e) => edit((x) => scaleToFlour(x, Number(e.target.value)))}
            />
          </label>
          <label className="block">
            <span className="label flex justify-between text-[10px] text-[#f0dcae]/70">
              <span>hydration</span>
              <span>{r.hydration_pct}%</span>
            </span>
            <input
              type="range"
              className="brass-range"
              min={40}
              max={Math.max(100, Math.ceil(r.hydration_pct))}
              step={0.5}
              value={r.hydration_pct}
              onChange={(e) => edit((x) => setHydration(x, Number(e.target.value)))}
            />
          </label>
        </div>
      )}

      {rails.length > 0 && (
        <ul className="mt-6 space-y-2 border-t border-[#d9b36a]/25 pt-4">
          {rails.map((g) => (
            <li key={g.id} className={`font-hand text-[19px] leading-[1.15] ${g.severity === "warn" ? "text-[#f0a48c]" : "text-[#f0dcae]/85"}`}>
              {g.text}
            </li>
          ))}
        </ul>
      )}
    </Mirror>
  );
}
