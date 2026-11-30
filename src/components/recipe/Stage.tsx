"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useMemo, useState } from "react";
import type { Commit, Repo } from "@/lib/ast";
import { shortDate } from "@/lib/format";
import { short } from "@/lib/hash";
import { Cloche } from "@/components/objects/Cloche";
import { Linen, LINEN_NAME, LINEN_STYLE, linenFor } from "@/components/objects/Linen";
import { Plate } from "@/components/objects/Plate";
import { BakePhoto } from "@/components/objects/BakePhoto";
import { latestPhoto } from "@/lib/repo";

/**
 * The centre of the table: the plate on its branch's linen, the commit
 * history set around the rim like little tasting spoons, and a glass dome
 * over it while there are edits that haven't been baked.
 */
export function Stage({
  repo,
  title,
  dirty,
  viewing,
  onView,
  onCheckout,
}: {
  repo: Repo;
  title: string;
  dirty: boolean;
  viewing?: string;
  onView: (hash: string | undefined) => void;
  onCheckout: (branch: string) => void;
}) {
  const [hover, setHover] = useState<string>();
  const commits = useMemo(() => Object.values(repo.commits).sort((a, b) => (a.date < b.date ? -1 : 1)), [repo.commits]);
  const head = repo.branches[repo.head];
  const tips = useMemo(() => {
    const m: Record<string, string[]> = {};
    for (const [b, h] of Object.entries(repo.branches)) (m[h] ??= []).push(b);
    return m;
  }, [repo.branches]);

  // newest at the top; the arc closes up for short histories
  const n = commits.length;
  const step = Math.min(24, 320 / Math.max(1, n));
  const angleOf = (i: number) => -90 + (i - (n - 1)) * step;
  const focus = viewing ?? head;
  const focusIndex = Math.max(0, commits.findIndex((c) => c.hash === focus));
  const turn = -90 - angleOf(focusIndex);

  const shown: Commit | undefined = repo.commits[hover ?? viewing ?? ""];
  // the picture in the well: whichever bake you're looking at, or the latest on this branch
  const picture = shown ? shown.photo : dirty ? undefined : latestPhoto(repo)?.photo;
  const branches = Object.keys(repo.branches);
  const linen = linenFor(repo.head);

  const cycle = (dir: 1 | -1) => {
    const i = branches.indexOf(repo.head);
    onCheckout(branches[(i + dir + branches.length) % branches.length]);
  };

  return (
    <div className="flex flex-col items-center">
      <div className="relative aspect-square w-[min(480px,86vw)]">
        {/* the cloth: pulled out from under the plate when the branch changes */}
        <AnimatePresence initial={false} mode="popLayout">
          <motion.div
            key={repo.head}
            data-drag
            className="absolute inset-[6%] cursor-grab active:cursor-grabbing"
            initial={{ x: "115%", rotate: 10, opacity: 0.6 }}
            animate={{ x: 0, rotate: -5, opacity: 1 }}
            exit={{ x: "-125%", rotate: -14, opacity: 0 }}
            transition={{ type: "spring", stiffness: 90, damping: 17 }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.35}
            onDragEnd={(_, info) => {
              if (Math.abs(info.offset.x) > 110 && branches.length > 1) cycle(info.offset.x < 0 ? 1 : -1);
            }}
          >
            <Linen kind={linen} className="absolute inset-0" />
          </motion.div>
        </AnimatePresence>

        {/* plate + ring turn together; the writing in the well stays upright */}
        <motion.div
          className="pointer-events-none absolute inset-[13%]"
          animate={{ rotate: turn }}
          transition={{ type: "spring", stiffness: 70, damping: 14 }}
        >
          <Plate size="100%" rim="cobalt" />
          {commits.map((c, i) => {
            const a = (angleOf(i) * Math.PI) / 180;
            const r = 54.5; // % of the plate box, just outside the rim
            const isFocus = c.hash === focus;
            const isTip = !!tips[c.hash];
            return (
              <button
                key={c.hash}
                className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${(50 + r * Math.cos(a)).toFixed(3)}%`, top: `${(50 + r * Math.sin(a)).toFixed(3)}%` }}
                onPointerEnter={() => setHover(c.hash)}
                onPointerLeave={() => setHover(undefined)}
                onClick={() => onView(c.hash === head ? undefined : c.hash)}
                aria-label={`${short(c.hash)} ${c.message}`}
              >
                <span
                  className={`block rounded-full bg-[#fdfcf9] shadow-object transition-transform duration-200 hover:scale-125 ${
                    isFocus ? "h-[18px] w-[18px] ring-2 ring-cobalt" : "h-[13px] w-[13px] ring-1 ring-cobalt/50"
                  }`}
                >
                  {c.tasting && <span className="m-auto mt-[3px] block h-[55%] w-[55%] rounded-full bg-cobalt/80" />}
                </span>
                {isTip && <span className="absolute left-1/2 top-full mt-0.5 block h-1 w-1 -translate-x-1/2 rounded-full bg-brass" />}
              </button>
            );
          })}
        </motion.div>

        {/* a photo of the bake sits in the well, and doesn't turn with the plate */}
        <AnimatePresence>
          {picture && (
            <motion.div
              key={picture}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="pointer-events-none absolute inset-[25.3%] overflow-hidden rounded-full"
            >
              <BakePhoto photo={picture} alt={shown ? shown.message : title} className="h-full w-full" />
              <div className="absolute inset-0 rounded-full shadow-[inset_0_0_0_1px_rgba(255,255,255,0.55),inset_0_4px_16px_rgba(45,35,25,0.35)]" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* the well */}
        <div
          className={`pointer-events-none absolute flex flex-col items-center text-center ${
            picture ? "inset-x-[30%] bottom-[19%] top-auto justify-end" : "inset-[30%] justify-center"
          }`}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={shown?.hash ?? "working"}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className={`flex flex-col items-center ${picture ? "bg-[#fffdf8]/95 px-3 py-2 shadow-object" : ""}`}
            >
              {picture && !shown ? (
                <>
                  <span className="font-serif text-[17px] italic leading-none">{title}</span>
                  <span className="label mt-1 text-[8.5px] text-muted">{repo.head}</span>
                </>
              ) : shown && picture ? (
                <>
                  <span className="label text-[8.5px] text-cobalt">
                    {short(shown.hash)} · {shortDate(shown.date)}
                  </span>
                  <span className="mt-1 font-serif text-[15px] italic leading-tight">{shown.message}</span>
                </>
              ) : shown ? (
                <>
                  <span className="label text-[9.5px] text-cobalt">
                    {short(shown.hash)} · {shortDate(shown.date)}
                  </span>
                  <span className="mt-2 font-serif text-[21px] italic leading-[1.05]">{shown.message}</span>
                  {shown.tasting && (
                    <span className="mt-2 font-hand text-[19px] leading-tight text-cobalt">
                      {shown.tasting.crumb_score}/5 · {shown.tasting.notes.slice(0, 60)}
                      {shown.tasting.notes.length > 60 ? "…" : ""}
                    </span>
                  )}
                  {tips[shown.hash] && <span className="label mt-2 text-[9px] text-muted">tip of {tips[shown.hash].join(", ")}</span>}
                </>
              ) : (
                <>
                  <span className="label text-[9.5px] text-muted">{repo.head}</span>
                  <span className="mt-2 font-serif text-[26px] italic leading-[1.02]">{title}</span>
                  <span className="mt-2 font-hand text-[19px] text-cobalt">{dirty ? "not baked yet" : `${n} bakes so far`}</span>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* the dome over anything unbaked */}
        <AnimatePresence>
          {dirty && !viewing && (
            <motion.div
              key="cloche"
              className="pointer-events-none absolute inset-x-[9%] bottom-[11%] top-[2%]"
              initial={{ y: -120, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -260, opacity: 0, rotate: -4 }}
              transition={{ type: "spring", stiffness: 140, damping: 16 }}
            >
              <Cloche className="h-full w-full" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* the linen drawer: one folded cloth per branch */}
      <div className="mt-2 flex flex-wrap items-end justify-center gap-5">
        {branches.map((b) => {
          const k = linenFor(b);
          const on = b === repo.head;
          return (
            <button
              key={b}
              onClick={() => !on && onCheckout(b)}
              className={`group flex flex-col items-center gap-1.5 ${on ? "" : "opacity-75 hover:opacity-100"}`}
              title={`${b} · ${LINEN_NAME[k]}`}
            >
              <span
                className={`block h-9 w-14 shadow-object transition-transform duration-300 group-hover:-translate-y-1 ${on ? "-translate-y-1 ring-2 ring-brass" : ""}`}
                style={{ ...LINEN_STYLE[k], transform: `rotate(${on ? 0 : -4}deg)` }}
              />
              <span className={`font-serif text-[14px] italic ${on ? "text-ink" : "text-muted"}`}>{b}</span>
            </button>
          );
        })}
      </div>
      <p className="label mt-3 text-[9.5px] text-muted">pull the cloth sideways, or pick one, to change branch</p>
    </div>
  );
}
