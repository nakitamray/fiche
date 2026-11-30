"use client";

import { motion } from "framer-motion";
import type { Recipe, Repo } from "@/lib/ast";
import { diffRecipes, isEmpty } from "@/lib/diff";
import { short } from "@/lib/hash";

export type Ref = string; // "branch:<name>" | <commit hash>

export function resolveRef(repo: Repo, ref: Ref): Recipe | undefined {
  if (ref.startsWith("branch:")) {
    const h = repo.branches[ref.slice(7)];
    return h ? repo.commits[h]?.recipe : undefined;
  }
  return repo.commits[ref]?.recipe;
}

const LABEL: Record<string, string> = {
  flour_g: "flour",
  hydration_pct: "hydration",
  fat_pct: "fat",
  sugar_pct: "sugar",
  salt_pct: "salt",
  egg_pct: "egg",
};

/** one panel of the receipt, unfolding down from the crease above it */
function Fold({ i, children }: { i: number; children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ rotateX: -92, opacity: 0 }}
      animate={{ rotateX: 0, opacity: 1 }}
      exit={{ rotateX: -92, opacity: 0, transition: { delay: (2 - i) * 0.08, duration: 0.25 } }}
      transition={{ delay: 0.12 + i * 0.14, type: "spring", stiffness: 120, damping: 16 }}
      style={{ transformOrigin: "50% 0%", backfaceVisibility: "hidden" }}
      className="relative bg-[#fffdf7] px-6 py-4"
    >
      {/* the crease */}
      {i > 0 && <span className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-ink/15 to-transparent" />}
      {children}
    </motion.div>
  );
}

/**
 * Compare-with, as a till receipt that unfolds from the header in three
 * creased panels: what's being compared, the ratios, the edits.
 */
export function Receipt({
  repo,
  base,
  setBase,
  current,
}: {
  repo: Repo;
  base: Ref;
  setBase: (r: Ref) => void;
  current: Recipe;
}) {
  const before = resolveRef(repo, base);
  const diff = before ? diffRecipes(before, current) : undefined;
  const commits = Object.values(repo.commits).sort((a, b) => (a.date < b.date ? 1 : -1));

  return (
    <div className="mx-auto w-full max-w-md drop-shadow-object [perspective:900px]">
      <Fold i={0}>
        <p className="text-center font-cond text-[12px] font-bold uppercase tracking-[0.3em]">fiche · boulangerie</p>
        <p className="mt-1 text-center font-cond text-[11px] uppercase tracking-[0.14em] text-muted">comparing</p>
        <div className="mt-2 flex items-center justify-center gap-2 font-cond text-[13px] uppercase tracking-[0.1em]">
          <select value={base} onChange={(e) => setBase(e.target.value)} className="border-b border-ink/30 bg-transparent font-cond uppercase outline-none">
            {Object.keys(repo.branches).map((b) => (
              <option key={b} value={`branch:${b}`}>
                {b}
              </option>
            ))}
            {commits.map((c) => (
              <option key={c.hash} value={c.hash}>
                {short(c.hash)} · {c.message.slice(0, 28)}
              </option>
            ))}
          </select>
          <span>→ the plate</span>
        </div>
      </Fold>
      <Fold i={1}>
        {!diff || isEmpty(diff) ? (
          <p className="text-center font-serif text-[18px] italic">identical, gram for gram.</p>
        ) : (
          <ul className="space-y-1 font-cond text-[13px] uppercase tracking-[0.1em]">
            {diff.ratios
              .filter((r) => r.delta !== 0)
              .map((r) => (
                <li key={r.key} className="flex items-baseline gap-2">
                  <span>{LABEL[r.key]}</span>
                  <span className="flex-1 translate-y-[-0.2em] border-b border-dotted border-ink/30" />
                  <span className="text-muted">{r.before}</span>
                  <span>→</span>
                  <span className="text-cobalt">{r.after}</span>
                </li>
              ))}
          </ul>
        )}
      </Fold>
      <Fold i={2}>
        {diff && !isEmpty(diff) ? (
          <ul className="space-y-0.5">
            {diff.summary.map((s, i) => (
              <li key={i} className="font-hand text-[21px] leading-tight text-cobalt">
                {s}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-center font-hand text-[20px] text-muted">nothing to write in</p>
        )}
        <p className="mt-3 text-center font-cond text-[10px] uppercase tracking-[0.3em] text-muted">merci · à bientôt</p>
        {/* torn bottom edge */}
        <span
          className="absolute inset-x-0 -bottom-[6px] h-[6px] bg-[#fffdf7]"
          style={{ clipPath: "polygon(0 0,100% 0,100% 20%,96% 100%,92% 20%,88% 100%,84% 20%,80% 100%,76% 20%,72% 100%,68% 20%,64% 100%,60% 20%,56% 100%,52% 20%,48% 100%,44% 20%,40% 100%,36% 20%,32% 100%,28% 20%,24% 100%,20% 20%,16% 100%,12% 20%,8% 100%,4% 20%,0 100%)" }}
        />
      </Fold>
    </div>
  );
}
