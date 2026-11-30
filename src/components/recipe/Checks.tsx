"use client";

import { useState } from "react";
import type { Repo, Stamp as StampT } from "@/lib/ast";
import { Stamp as Stamps } from "@/lib/ast";
import { short } from "@/lib/hash";
import { DEFAULT_BRANCH, headCommit, isAncestor } from "@/lib/repo";
import { GuestCheck } from "@/components/objects/Paper";
import { Stamp } from "@/components/Tag";
import { Polaroid } from "@/components/objects/Polaroid";

/** log a bake: what changed, how the crumb was, what it tasted like */
export function BakeCheck({
  repo,
  dirty,
  userId,
  onLog,
  onDiscard,
}: {
  repo: Repo;
  dirty: boolean;
  userId?: string;
  onLog: (msg: string, tasting?: { crumb_score: number; notes: string }, photo?: string) => void;
  onDiscard: () => void;
}) {
  const [photo, setPhoto] = useState<string>();
  const [msg, setMsg] = useState("");
  const [score, setScore] = useState(0);
  const [notes, setNotes] = useState("");

  return (
    <GuestCheck title="guest check" number={short(repo.branches[repo.head])} tilt={1.2}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onLog(msg, score || notes ? { crumb_score: score, notes } : undefined, photo);
          setPhoto(undefined);
          setMsg("");
          setNotes("");
          setScore(0);
        }}
        className="space-y-4"
      >
        <label className="block">
          <span className="label text-[10px] text-muted">{dirty ? "what changed" : "a rebake"}</span>
          <input value={msg} onChange={(e) => setMsg(e.target.value)} placeholder={dirty ? "browned the butter" : "same again"} className="field font-hand text-[22px]" />
        </label>
        <div>
          <span className="label text-[10px] text-muted">crumb</span>
          <div className="mt-1 flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setScore(score === n ? 0 : n)}
                className={`h-7 w-7 rounded-full font-cond text-[12px] transition-all ${n <= score ? "bg-cobalt text-white shadow-object" : "text-ink/40 ring-1 ring-ink/20 hover:ring-ink/50"}`}
                aria-label={`${n} of 5`}
              >
                {n}
              </button>
            ))}
            {score > 0 && score < 5 && (
              <button type="button" onClick={() => setScore(score + 0.5)} className="font-hand text-[18px] text-muted hover:text-ink">
                +½
              </button>
            )}
          </div>
        </div>
        <label className="block">
          <span className="label text-[10px] text-muted">tasting notes</span>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            placeholder="flaky, a little dense in the middle…"
            className="field resize-none font-hand text-[21px] leading-tight"
          />
        </label>
        <div className="flex justify-center pt-1">
          <Polaroid photo={photo} onChange={setPhoto} userId={userId} caption={photo ? "this bake" : undefined} tilt={-2.5} />
        </div>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button type="submit" className="btn-brass" disabled={!dirty && !score && !notes && !photo}>
            log a bake
          </button>
          {dirty && (
            <button type="button" onClick={onDiscard} className="font-hand text-[19px] text-muted hover:text-ink">
              scrap the changes
            </button>
          )}
        </div>
      </form>
    </GuestCheck>
  );
}

/** forks, merges, borrowing a component, stamping, throwing it out */
export function KitchenCheck({
  repo,
  library,
  onFork,
  onMerge,
  onDeleteBranch,
  onGraft,
  onStamp,
  onDelete,
}: {
  repo: Repo;
  library: Repo[];
  onFork: (name: string) => void;
  onMerge: (b: string) => void;
  onDeleteBranch: (b: string) => void;
  onGraft: (source: string, commit: string, component: string) => void;
  onStamp: (s: StampT | undefined) => void;
  onDelete: () => void;
}) {
  const [name, setName] = useState("");
  const [src, setSrc] = useState(library.find((r) => r.slug !== repo.slug)?.slug ?? repo.slug);
  const [comp, setComp] = useState("");
  const source = library.find((r) => r.slug === src);
  const tip = source ? headCommit(source) : undefined;
  const components = tip?.recipe.components ?? [];
  const chosen = components.find((c) => c.id === comp) ?? components[0];
  const mergeable = Object.keys(repo.branches).filter(
    (b) => b !== repo.head && !isAncestor(repo, repo.branches[b], repo.branches[repo.head]),
  );

  return (
    <GuestCheck title="kitchen notes" tilt={-1}>
      <div className="space-y-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) onFork(name);
            setName("");
          }}
        >
          <span className="label text-[10px] text-muted">try something (new branch)</span>
          <div className="flex items-end gap-3">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="eggless test" className="field font-hand text-[22px]" />
            <button className="btn-quiet shrink-0" disabled={!name.trim()}>
              fork
            </button>
          </div>
        </form>

        {mergeable.length > 0 && (
          <div>
            <span className="label text-[10px] text-muted">fold back into {repo.head}</span>
            <div className="mt-1 flex flex-wrap gap-x-4">
              {mergeable.map((b) => (
                <button key={b} onClick={() => onMerge(b)} className="font-hand text-[21px] text-cobalt hover:underline">
                  {b}
                </button>
              ))}
            </div>
          </div>
        )}

        {Object.keys(repo.branches).length > 1 && (
          <div>
            <span className="label text-[10px] text-muted">put away a branch</span>
            <div className="mt-1 flex flex-wrap gap-x-4">
              {Object.keys(repo.branches)
                .filter((b) => b !== DEFAULT_BRANCH && b !== repo.head)
                .map((b) => (
                  <button key={b} onClick={() => onDeleteBranch(b)} className="font-hand text-[20px] text-muted line-through decoration-transparent hover:decoration-ink">
                    {b}
                  </button>
                ))}
            </div>
          </div>
        )}

        <div>
          <span className="label text-[10px] text-muted">borrow a part from another recipe</span>
          <select value={src} onChange={(e) => { setSrc(e.target.value); setComp(""); }} className="field text-[17px]">
            {library.map((r) => (
              <option key={r.slug} value={r.slug}>
                {headCommit(r).recipe.title}
              </option>
            ))}
          </select>
          <div className="mt-2 flex items-end gap-3">
            <select value={chosen?.id ?? ""} onChange={(e) => setComp(e.target.value)} className="field text-[17px]">
              {components.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <button className="btn-quiet shrink-0" disabled={!chosen || !tip} onClick={() => chosen && tip && source && onGraft(source.slug, tip.hash, chosen.id)}>
              borrow
            </button>
          </div>
        </div>

        <div>
          <span className="label text-[10px] text-muted">stamp it</span>
          <div className="mt-1 grid grid-cols-3 gap-2">
            {Stamps.options.map((k) => {
              const on = repo.stamp === k;
              return (
                <button
                  key={k}
                  onClick={() => onStamp(on ? undefined : k)}
                  className={`transition-all ${on ? "scale-105" : "opacity-30 grayscale hover:opacity-70"}`}
                  aria-pressed={on}
                  aria-label={k}
                >
                  <Stamp kind={k} color="#23468C" className="h-auto w-full" />
                </button>
              );
            })}
          </div>
        </div>

        <button
          onClick={() => window.confirm(`throw out ${headCommit(repo).recipe.title} and all its history?`) && onDelete()}
          className="font-hand text-[19px] text-muted hover:text-ink"
        >
          throw this recipe out
        </button>
      </div>
    </GuestCheck>
  );
}
