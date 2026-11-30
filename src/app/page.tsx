"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { CardTag, Stamp } from "@/components/Tag";
import { Cloche } from "@/components/objects/Cloche";
import { Linen, linenFor } from "@/components/objects/Linen";
import { Mirror, MenuLine } from "@/components/objects/Mirror";
import { Odometer } from "@/components/objects/Odometer";
import { Parchment } from "@/components/objects/Paper";
import { Plate } from "@/components/objects/Plate";
import type { Repo } from "@/lib/ast";
import { ratios } from "@/lib/math";
import { DEFAULT_BRANCH, isDirty, lastTasting, latestPhoto, workingTree } from "@/lib/repo";
import { useLibrary } from "@/lib/store";

/** ratios only mean something against real flour; frangipane on day-old croissants reads 600% */
const pct = (v: number, flour: number) => (flour >= 100 && v > 0 && v <= 150 ? `${v}%` : "—");

// a hand-set table, not a grid: each place is nudged and turned a little
const PLACES = [
  { y: 0, rot: -6 },
  { y: 46, rot: 5 },
  { y: 10, rot: -3 },
  { y: 30, rot: 8 },
  { y: -8, rot: -7 },
  { y: 40, rot: 3 },
  { y: 6, rot: 6 },
  { y: 38, rot: -5 },
  { y: 0, rot: 2 },
];

function Place({ repo, index }: { repo: Repo; index: number }) {
  const recipe = workingTree(repo);
  const r = ratios(recipe);
  const last = lastTasting(repo);
  const place = PLACES[index % PLACES.length];
  const dirty = isDirty(repo);
  const photo = latestPhoto(repo)?.photo;

  return (
    <motion.div
      initial={{ opacity: 0, y: place.y + 18 }}
      animate={{ opacity: 1, y: place.y }}
      transition={{ delay: 0.08 * index, type: "spring", stiffness: 120, damping: 18 }}
      className="relative mx-auto flex w-full max-w-[300px] flex-col items-center"
    >
      <Link href={`/r/${repo.slug}`} className="group relative block aspect-square w-full">
        <Linen kind={linenFor(repo.head)} className="absolute inset-[4%]" style={{ transform: `rotate(${place.rot}deg)` }} />
        <div className="absolute inset-[11%] transition-transform duration-500 group-hover:-translate-y-1 group-hover:rotate-[-3deg]">
          <Plate size="100%" rim="terracotta" photo={photo} photoAlt={recipe.title}>
            {photo ? (
              <span className="mt-[62%] bg-[#fffdf8]/95 px-2.5 py-1 font-serif text-[15px] italic leading-tight shadow-object">{recipe.title}</span>
            ) : (
            <span className="flex flex-col items-center gap-1.5">
              <span className="font-serif text-[22px] italic leading-[1.02] text-ink">{recipe.title}</span>
              <span className="label text-[9.5px] text-muted">hyd {pct(r.hydration_pct, r.flour_g)}</span>
              {last && (
                <span className="flex gap-[3px]" aria-label={`crumb ${last.tasting.crumb_score} of 5`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <span key={n} className={`h-1 w-1 rounded-full ${n <= Math.round(last.tasting.crumb_score) ? "bg-terracotta" : "bg-ink/15"}`} />
                  ))}
                </span>
              )}
            </span>
            )}
          </Plate>
        </div>
        <AnimatePresence>
          {dirty && (
            <motion.div
              initial={{ y: -40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -80, opacity: 0 }}
              className="pointer-events-none absolute inset-x-[6%] bottom-[8%] top-[-6%]"
            >
              <Cloche className="h-full w-full" />
            </motion.div>
          )}
        </AnimatePresence>
        {repo.stamp && <Stamp kind={repo.stamp} className="absolute -right-1 top-0 h-[78px] w-[78px]" />}
      </Link>
      <div className="-mt-3">
        <CardTag stand tilt={place.rot / 2} tone={repo.head === DEFAULT_BRANCH ? "ink" : "terracotta"}>
          {repo.head === DEFAULT_BRANCH ? "main" : repo.head}
        </CardTag>
      </div>
    </motion.div>
  );
}

export default function TheCounter() {
  const { library } = useLibrary();
  const repos = library.repos;
  const trials = repos.flatMap((r) =>
    Object.keys(r.branches)
      .filter((b) => b !== DEFAULT_BRANCH)
      .map((b) => ({ slug: r.slug, branch: b, title: workingTree(r).title })),
  );

  return (
    <div className="space-y-20">
      <section className="grid items-start gap-12 lg:grid-cols-[1.25fr_1fr]">
        <div className="pt-4">
          <p className="label text-terracotta">ouvert dès 7h</p>
          <h1 className="mt-4 font-serif text-[62px] leading-[0.92] tracking-[-0.015em] sm:text-[88px]">
            what&apos;s on
            <br />
            <span className="italic">the counter</span>
          </h1>
          <p className="mt-6 max-w-md font-serif text-[21px] leading-snug text-ink/80">
            every plate is a recipe at the tip of its branch. the cloth underneath tells you which branch. a glass dome means
            there&apos;s something not yet baked.
          </p>
          <Link href="/new" className="btn-brass mt-8">
            start a new bake
          </Link>

          {trials.length > 0 && (
            <Parchment seed={11} tilt={-1.5} className="mt-14 max-w-md">
              <div className="px-8 pb-7 pt-9">
                <p className="label text-[10.5px] text-muted">en essai</p>
                <ul className="mt-2 space-y-1">
                  {trials.map((t) => (
                    <li key={`${t.slug}:${t.branch}`}>
                      <Link href={`/r/${t.slug}`} className="font-hand text-[26px] leading-tight text-terracotta hover:underline">
                        {t.branch.replace(/-/g, " ")}
                      </Link>
                      <span className="ml-2 font-serif text-[15px] italic text-muted">on the {t.title}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Parchment>
          )}
        </div>

        <Mirror className="mx-auto w-full max-w-[420px] lg:mt-2">
          <p className="text-center font-serif text-[42px] italic leading-none text-[#e7c27a]">aujourd&apos;hui</p>
          <p className="label mt-2 text-center text-[10px] text-[#f0dcae]/60">hydration, at the tip of each branch</p>
          <div className="mt-6 space-y-2.5">
            {repos.map((r) => {
              const x = ratios(workingTree(r));
              return (
                <Link key={r.slug} href={`/r/${r.slug}`} className="block hover:opacity-80">
                  <MenuLine name={workingTree(r).title}>
                    <Odometer value={pct(x.hydration_pct, x.flour_g)} />
                  </MenuLine>
                </Link>
              );
            })}
          </div>
        </Mirror>
      </section>

      <section>
        <div className="mb-10 flex items-baseline justify-between">
          <h2 className="font-serif text-[40px] italic leading-none">the table</h2>
          <span className="label text-muted">{repos.length} places set</span>
        </div>
        {repos.length ? (
          <div className="grid grid-cols-1 gap-x-10 gap-y-16 pb-12 sm:grid-cols-2 lg:grid-cols-3">
            {repos.map((repo, i) => (
              <Place key={repo.slug} repo={repo} index={i} />
            ))}
          </div>
        ) : (
          <Parchment seed={3} className="mx-auto max-w-lg">
            <div className="px-10 py-12 text-center">
              <p className="font-serif text-4xl italic">nothing on the table yet</p>
              <Link href="/new" className="btn-brass mt-6">
                start one
              </Link>
            </div>
          </Parchment>
        )}
      </section>
    </div>
  );
}
