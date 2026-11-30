"use client";

import type { Component, Ingredient, IngredientKind, Recipe, Step } from "@/lib/ast";
import { IngredientKind as Kinds } from "@/lib/ast";
import { guessKind } from "@/lib/density";
import { diffRecipes, type ComponentDiff, type IngredientDelta, type StepDelta } from "@/lib/diff";
import { minutes, signed } from "@/lib/format";
import { uid } from "@/lib/hash";
import { bakersPct, totalFlour } from "@/lib/math";
import { cToF, round } from "@/lib/units";
import { Parchment } from "@/components/objects/Paper";

type Edit = (fn: (r: Recipe) => Recipe) => void;

const patch = (r: Recipe, id: string, fn: (c: Component) => Component): Recipe => ({
  ...r,
  components: r.components.map((c) => (c.id === id ? fn(c) : c)),
});

/** a single fountain-pen stroke through whatever it covers */
function Struck({ children }: { children: React.ReactNode }) {
  return (
    <span className="relative inline-block text-ink/45">
      {children}
      <svg className="absolute inset-x-[-3px] top-1/2 h-3 w-[calc(100%+6px)] -translate-y-1/2" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden>
        <path d="M1 6 C 20 3, 40 7, 60 4 S 90 6, 99 3" fill="none" stroke="#23468C" strokeWidth="1.6" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
    </span>
  );
}

/** written in above, in the margin's blue ink */
function Ink({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <span className={`font-hand text-[21px] leading-none text-cobalt ${className}`}>{children}</span>;
}

function Num({ value, onChange, className = "" }: { value: number | undefined; onChange: (n: number | undefined) => void; className?: string }) {
  return (
    <input
      type="number"
      inputMode="decimal"
      min={0}
      value={value ?? ""}
      placeholder="—"
      onChange={(e) => onChange(e.target.value === "" ? undefined : Number(e.target.value))}
      className={`w-full border-b border-transparent bg-transparent text-right tabular-nums outline-none placeholder:text-ink/25 focus:border-brass ${className}`}
    />
  );
}

function IngredientLine({
  ing,
  recipe,
  readOnly,
  delta,
  onChange,
  onRemove,
}: {
  ing: Ingredient;
  recipe: Recipe;
  readOnly: boolean;
  delta?: IngredientDelta;
  onChange: (i: Ingredient) => void;
  onRemove: () => void;
}) {
  const flour = totalFlour(recipe);
  const pct = bakersPct(ing, recipe);
  const changed = delta?.change === "changed" && delta.dGrams !== 0;
  const added = delta?.change === "added";

  return (
    <li className="group grid grid-cols-[1fr_76px_60px_20px] items-baseline gap-x-3 border-b border-dotted border-ink/15 py-[7px]">
      <span className="min-w-0">
        {readOnly ? (
          <span className="font-serif text-[18px]">
            {added ? <Ink>+ {ing.name}</Ink> : delta?.renamed ? (
              <>
                <Struck>{delta.renamed}</Struck> <Ink>{ing.name}</Ink>
              </>
            ) : (
              ing.name
            )}
          </span>
        ) : (
          <input
            value={ing.name}
            onChange={(e) => onChange({ ...ing, name: e.target.value })}
            onBlur={(e) => ing.kind === "other" && onChange({ ...ing, kind: guessKind(e.target.value) })}
            className="w-full border-b border-transparent bg-transparent font-serif text-[18px] outline-none focus:border-brass"
            placeholder="ingredient"
          />
        )}
        {ing.replaces && <span className="ml-2 font-hand text-[17px] text-muted">for {ing.replaces}</span>}
        {ing.source && <span className="label ml-2 text-[9px] text-terracotta">weigh this: “{ing.source}”</span>}
      </span>
      <span className="font-cond text-[15px] font-semibold">
        {readOnly ? (
          <span className="flex flex-col items-end">
            {changed && <Ink className="-mb-0.5">{ing.grams} g</Ink>}
            {changed ? <Struck>{delta!.before!.grams} g</Struck> : added ? <Ink>{ing.grams} g</Ink> : <span>{ing.grams} g</span>}
          </span>
        ) : (
          <span className="flex items-baseline gap-1">
            <Num value={ing.grams} onChange={(n) => onChange({ ...ing, grams: n ?? 0, source: undefined })} />
            <span className="text-muted">g</span>
          </span>
        )}
      </span>
      <span className="text-right font-cond text-[13px] text-muted">
        {readOnly || !flour ? (
          `${pct}%`
        ) : (
          <span className="flex items-baseline gap-0.5">
            <Num value={pct} onChange={(n) => onChange({ ...ing, grams: round(((n ?? 0) * flour) / 100, 1), source: undefined })} />%
          </span>
        )}
      </span>
      <span className="text-right">
        {!readOnly && (
          <span className="flex items-center justify-end gap-1 opacity-0 transition-opacity group-hover:opacity-100">
            <select
              value={ing.kind}
              onChange={(e) => onChange({ ...ing, kind: e.target.value as IngredientKind })}
              className="w-3 cursor-pointer appearance-none bg-transparent text-[10px] text-muted outline-none"
              title={`kind: ${ing.kind}`}
            >
              {Kinds.options.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
            <button onClick={onRemove} className="font-hand text-[20px] leading-none text-muted hover:text-terracotta" aria-label={`cross out ${ing.name}`}>
              ×
            </button>
          </span>
        )}
      </span>
    </li>
  );
}

function StepLine({
  step,
  n,
  readOnly,
  delta,
  onChange,
  onRemove,
}: {
  step: Step;
  n: number;
  readOnly: boolean;
  delta?: StepDelta;
  onChange: (s: Step) => void;
  onRemove: () => void;
}) {
  return (
    <li className="group grid grid-cols-[28px_1fr] gap-x-3 py-2">
      <span className="font-serif text-[26px] italic leading-none text-brass-dark">{n}</span>
      <div>
        <div className="flex flex-wrap items-baseline gap-x-3">
          {readOnly ? (
            <span className="label text-[10.5px]">{step.action}</span>
          ) : (
            <input
              value={step.action}
              onChange={(e) => onChange({ ...step, action: e.target.value })}
              className="label w-28 border-b border-transparent bg-transparent text-[10.5px] outline-none focus:border-brass"
            />
          )}
          {readOnly ? (
            <>
              {step.duration_min !== undefined && <span className="label text-[10px] text-muted">{minutes(step.duration_min)}</span>}
              {step.temp_c !== undefined && (
                <span className="label text-[10px] text-muted">
                  {step.temp_c}°c · {cToF(step.temp_c)}°f
                </span>
              )}
              {delta?.dTemp !== undefined && <Ink>{signed(delta.dTemp, "°")}</Ink>}
              {delta?.dDuration !== undefined && <Ink>{delta.dDuration > 0 ? "+" : "−"}{minutes(Math.abs(delta.dDuration))}</Ink>}
            </>
          ) : (
            <>
              <span className="label flex w-20 items-baseline gap-1 text-[10px] text-muted">
                <Num value={step.duration_min} onChange={(v) => onChange({ ...step, duration_min: v })} /> min
              </span>
              <span className="label flex w-16 items-baseline gap-1 text-[10px] text-muted">
                <Num value={step.temp_c} onChange={(v) => onChange({ ...step, temp_c: v })} /> °c
              </span>
              <button onClick={onRemove} className="ml-auto font-hand text-[20px] leading-none text-muted opacity-0 hover:text-terracotta group-hover:opacity-100">
                ×
              </button>
            </>
          )}
        </div>
        {readOnly ? (
          delta?.change === "changed" && delta.textChanged && delta.before ? (
            <p className="font-serif text-[17px] leading-snug">
              <Struck>{delta.before.text}</Struck> <Ink className="text-[19px]">{step.text}</Ink>
            </p>
          ) : delta?.change === "added" ? (
            <Ink className="text-[19px]">{step.text}</Ink>
          ) : (
            <p className="font-serif text-[17px] leading-snug">{step.text}</p>
          )
        ) : (
          <textarea
            value={step.text}
            rows={Math.max(1, Math.ceil(step.text.length / 64))}
            onChange={(e) => onChange({ ...step, text: e.target.value })}
            className="w-full resize-none border-b border-transparent bg-transparent font-serif text-[17px] leading-snug outline-none focus:border-brass"
          />
        )}
      </div>
    </li>
  );
}

/**
 * The recipe, written out on parchment. Editable in place; given a `base`
 * it turns read-only and shows the differences as pen corrections.
 */
export function Sheet({ recipe, base, readOnly, edit }: { recipe: Recipe; base?: Recipe; readOnly: boolean; edit: Edit }) {
  const ro = readOnly || !!base;
  const diff = base ? diffRecipes(base, recipe) : undefined;
  const compFor = (c: Component): ComponentDiff | undefined => diff?.components.find((d) => d.name === c.name);

  return (
    <Parchment seed={23} className="w-full">
      <div className="px-7 pb-10 pt-12 sm:px-12">
        {recipe.components.map((c, ci) => {
          const cd = compFor(c);
          const removedIngs = cd?.ingredients.filter((d) => d.change === "removed") ?? [];
          const removedSteps = cd?.steps.filter((d) => d.change === "removed") ?? [];
          return (
            <section key={c.id} className={ci ? "mt-10" : ""}>
              <header className="mb-2 flex items-baseline justify-between gap-3 border-b-[1.5px] border-ink/70 pb-1.5">
                {ro ? (
                  <h3 className="font-cond text-[14px] font-bold uppercase tracking-[0.22em]">
                    {cd?.change === "added" ? <Ink>+ {c.name}</Ink> : c.name}
                  </h3>
                ) : (
                  <input
                    value={c.name}
                    onChange={(e) => edit((r) => patch(r, c.id, (x) => ({ ...x, name: e.target.value })))}
                    className="min-w-0 flex-1 bg-transparent font-cond text-[14px] font-bold uppercase tracking-[0.22em] outline-none"
                  />
                )}
                {c.origin && <span className="font-hand text-[18px] text-muted">borrowed from the {c.origin.repo.replace(/-/g, " ")}</span>}
                {!ro && (
                  <button
                    onClick={() => edit((r) => ({ ...r, components: r.components.filter((x) => x.id !== c.id) }))}
                    className="label text-[9.5px] text-muted hover:text-terracotta"
                  >
                    tear off
                  </button>
                )}
              </header>

              <ul>
                {c.ingredients.map((ing) => (
                  <IngredientLine
                    key={ing.id}
                    ing={ing}
                    recipe={recipe}
                    readOnly={ro}
                    delta={cd?.ingredients.find((d) => d.name === ing.name && d.change !== "removed")}
                    onChange={(next) => edit((r) => patch(r, c.id, (x) => ({ ...x, ingredients: x.ingredients.map((i) => (i.id === ing.id ? next : i)) })))}
                    onRemove={() => edit((r) => patch(r, c.id, (x) => ({ ...x, ingredients: x.ingredients.filter((i) => i.id !== ing.id) })))}
                  />
                ))}
                {removedIngs.map((d) => (
                  <li key={`gone-${d.name}`} className="grid grid-cols-[1fr_76px_60px_20px] gap-x-3 border-b border-dotted border-ink/15 py-[7px] font-serif text-[18px]">
                    <Struck>{d.name}</Struck>
                    <span className="text-right font-cond text-[15px]">
                      <Struck>{d.before?.grams} g</Struck>
                    </span>
                  </li>
                ))}
              </ul>
              {!ro && (
                <button
                  onClick={() => edit((r) => patch(r, c.id, (x) => ({ ...x, ingredients: [...x.ingredients, { id: uid("ing"), name: "", grams: 0, kind: "other" }] })))}
                  className="mt-2 font-hand text-[19px] text-muted hover:text-ink"
                >
                  + add a line
                </button>
              )}

              {(c.steps.length > 0 || !ro) && (
                <ol className="mt-4">
                  {c.steps.map((s, i) => (
                    <StepLine
                      key={s.id}
                      step={s}
                      n={i + 1}
                      readOnly={ro}
                      delta={cd?.steps.find((d) => d.after?.id === s.id || (d.after && d.after.action === s.action && d.after.text === s.text))}
                      onChange={(next) => edit((r) => patch(r, c.id, (x) => ({ ...x, steps: x.steps.map((y) => (y.id === s.id ? next : y)) })))}
                      onRemove={() => edit((r) => patch(r, c.id, (x) => ({ ...x, steps: x.steps.filter((y) => y.id !== s.id) })))}
                    />
                  ))}
                  {removedSteps.map((d, i) => (
                    <li key={`gone-step-${i}`} className="grid grid-cols-[28px_1fr] gap-x-3 py-2 font-serif text-[17px]">
                      <span />
                      <Struck>{d.before?.text}</Struck>
                    </li>
                  ))}
                </ol>
              )}
              {!ro && (
                <button
                  onClick={() => edit((r) => patch(r, c.id, (x) => ({ ...x, steps: [...x.steps, { id: uid("step"), action: "step", text: "" }] })))}
                  className="font-hand text-[19px] text-muted hover:text-ink"
                >
                  + add a step
                </button>
              )}
            </section>
          );
        })}

        {diff?.components
          .filter((d) => d.change === "removed")
          .map((d) => (
            <section key={`gone-${d.name}`} className="mt-10">
              <h3 className="border-b-[1.5px] border-ink/30 pb-1.5 font-cond text-[14px] font-bold uppercase tracking-[0.22em]">
                <Struck>{d.name}</Struck>
              </h3>
            </section>
          ))}

        {!ro && (
          <button
            onClick={() => edit((r) => ({ ...r, components: [...r.components, { id: uid("comp"), name: "new part", ingredients: [], steps: [] }] }))}
            className="mt-10 font-hand text-[21px] text-muted hover:text-ink"
          >
            + start another part (a filling, a glaze…)
          </button>
        )}
      </div>
    </Parchment>
  );
}
