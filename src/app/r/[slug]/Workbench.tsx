"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Recipe, Repo } from "@/lib/ast";
import { longDate, minutes } from "@/lib/format";
import { short } from "@/lib/hash";
import {
  DEFAULT_BRANCH,
  checkout,
  cherryPickComponent,
  commit,
  createBranch,
  deleteBranch,
  headCommit,
  isDirty,
  merge,
  setPhoto,
  workingTree,
} from "@/lib/repo";
import { useLibrary } from "@/lib/store";
import { CardTag, Stamp } from "@/components/Tag";
import { Polaroid } from "@/components/objects/Polaroid";
import { BakeCheck, KitchenCheck } from "@/components/recipe/Checks";
import { MathMirror } from "@/components/recipe/MathMirror";
import { Receipt, resolveRef, type Ref } from "@/components/recipe/Receipt";
import { Sheet } from "@/components/recipe/Sheet";
import { Stage } from "@/components/recipe/Stage";

export function Workbench({ slug }: { slug: string }) {
  const { repo: get, update, remove, library, ready, userId } = useLibrary();
  const repo = get(slug);
  const router = useRouter();
  const [viewing, setViewing] = useState<string>();
  const [comparing, setComparing] = useState(false);
  const [base, setBase] = useState<Ref>("branch:main");
  const [note, setNote] = useState<string>();

  if (!repo) {
    return (
      <div className="py-24 text-center">
        <p className="font-serif text-5xl italic">{ready ? "not on the table" : "…"}</p>
        {ready && (
          <Link href="/" className="font-hand mt-4 inline-block text-[22px] text-cobalt">
            back to the counter
          </Link>
        )}
      </div>
    );
  }

  const say = (t: string) => {
    setNote(t);
    window.setTimeout(() => setNote(undefined), 2600);
  };
  const run = (fn: (r: Repo) => Repo, msg?: string) => {
    try {
      update(slug, fn);
      if (msg) say(msg);
    } catch (e) {
      say((e as Error).message);
    }
  };

  const dirty = isDirty(repo);
  const viewed = viewing ? repo.commits[viewing] : undefined;
  const recipe: Recipe = viewed ? viewed.recipe : workingTree(repo);
  const readOnly = !!viewed;
  const head = headCommit(repo);
  const edit = (fn: (r: Recipe) => Recipe) => {
    if (!readOnly) update(slug, (r) => ({ ...r, draft: fn(workingTree(r)) }));
  };
  const switchTo = (b: string) => {
    if (dirty && !window.confirm("there are unbaked changes on this branch. switch anyway?")) return;
    setViewing(undefined);
    run((r) => checkout(r, b));
  };
  const totalTime = recipe.components.flatMap((c) => c.steps).reduce((n, s) => n + (s.duration_min ?? 0), 0);
  // compare against main, or against the last bake if we're already on main
  const defaultBase = repo.head === DEFAULT_BRANCH ? head.parents[0] ?? "branch:main" : "branch:main";
  const baseRecipe = comparing ? resolveRef(repo, base) : undefined;

  return (
    <div>
      {/* header */}
      <section className="relative">
        <Link href="/" className="font-serif text-[17px] italic text-muted hover:text-ink">
          ← the counter
        </Link>
        {readOnly ? (
          <h1 className="mt-2 font-serif text-[56px] leading-[0.92] tracking-[-0.015em] sm:text-[84px]">{recipe.title}</h1>
        ) : (
          <input
            value={recipe.title}
            onChange={(e) => edit((r) => ({ ...r, title: e.target.value }))}
            className="mt-2 block w-full bg-transparent font-serif text-[56px] leading-[0.92] tracking-[-0.015em] outline-none sm:text-[84px]"
            aria-label="title"
          />
        )}
        <div className="mt-6 flex flex-wrap items-end gap-x-4 gap-y-5">
          <CardTag tilt={-3} tone="cobalt">
            {repo.head}
          </CardTag>
          <CardTag tilt={2}>{short(head.hash)}</CardTag>
          {recipe.yield && <CardTag tilt={-1.5}>{recipe.yield}</CardTag>}
          {totalTime > 0 && <CardTag tilt={2.5}>{minutes(totalTime)} start to finish</CardTag>}
          <button
            onClick={() => {
              if (!comparing) setBase(defaultBase);
              setComparing(!comparing);
            }}
            className="btn-quiet ml-auto"
            aria-expanded={comparing}
          >
            {comparing ? "fold it away" : repo.head === DEFAULT_BRANCH ? "compare with the last bake" : "compare with main"}
          </button>
        </div>
        {repo.stamp && <Stamp kind={repo.stamp} color="#23468C" className="absolute right-0 top-0 hidden h-28 w-28 sm:block" />}
      </section>

      <AnimatePresence>
        {comparing && (
          <motion.div
            key="receipt"
            initial={{ height: 0 }}
            animate={{ height: "auto" }}
            exit={{ height: 0, transition: { delay: 0.25 } }}
            className="overflow-hidden"
          >
            <div className="py-10">
              <Receipt repo={repo} base={base} setBase={setBase} current={recipe} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* the table */}
      <section className="mt-12 grid items-start gap-12 lg:grid-cols-[300px_1fr_300px] lg:gap-8">
        <div className="order-2 lg:order-1 lg:pt-10">
          <MathMirror recipe={recipe} edit={edit} readOnly={readOnly} />
        </div>
        <div className="order-1 lg:order-2">
          <Stage repo={repo} title={recipe.title} dirty={dirty} viewing={viewing} onView={setViewing} onCheckout={switchTo} />
          {(viewed || !dirty) && (
            <div className="mt-8 flex justify-center">
              <Polaroid
                photo={(viewed ?? head).photo}
                onChange={(photo) => run((r) => setPhoto(r, (viewed ?? head).hash, photo), photo ? "pinned the photo" : "took the photo off")}
                userId={userId}
                caption={`${short((viewed ?? head).hash)} · ${(viewed ?? head).message.slice(0, 22)}`}
                tilt={2}
              />
            </div>
          )}
          {viewed && (
            <div className="mt-6 text-center">
              <p className="font-hand text-[22px] text-cobalt">
                looking back at {short(viewed.hash)}, {longDate(viewed.date)}
              </p>
              <div className="mt-2 flex justify-center gap-5">
                <button
                  onClick={() => {
                    const name = window.prompt("name the new branch", `from-${short(viewed.hash)}`);
                    if (name) {
                      run((r) => createBranch({ ...r, draft: undefined }, name, viewed.hash), `forked ${name}`);
                      setViewing(undefined);
                    }
                  }}
                  className="font-serif text-[17px] italic underline decoration-brass underline-offset-4"
                >
                  fork from here
                </button>
                <button onClick={() => setViewing(undefined)} className="font-serif text-[17px] italic underline decoration-brass underline-offset-4">
                  back to the plate
                </button>
              </div>
            </div>
          )}
        </div>
        <div className="order-3 lg:pt-16">
          {!readOnly && (
            <BakeCheck
              repo={repo}
              dirty={dirty}
              userId={userId}
              onLog={(msg, tasting, photo) =>
                run(
                  (r) =>
                    commit(r, msg || (isDirty(r) ? "tweaks" : "rebake"), {
                      tasting: tasting && { ...tasting, baked_on: new Date().toISOString().slice(0, 10) },
                      photo,
                    }),
                  "baked",
                )
              }
              onDiscard={() => run((r) => ({ ...r, draft: undefined }), "scrapped")}
            />
          )}
        </div>
      </section>

      <section className="mt-20 grid items-start gap-12 lg:grid-cols-[1fr_300px] lg:gap-10">
        <Sheet recipe={recipe} base={baseRecipe} readOnly={readOnly} edit={edit} />
        <KitchenCheck
          repo={repo}
          library={library.repos}
          onFork={(name) => run((r) => createBranch(r, name), `now on ${name}`)}
          onMerge={(b) => run((r) => merge(r, b), `folded ${b} in`)}
          onDeleteBranch={(b) => window.confirm(`put away ${b}?`) && run((r) => deleteBranch(r, b), `put away ${b}`)}
          onGraft={(src, hash, comp) => {
            const source = library.repos.find((r) => r.slug === src);
            if (source) run((r) => cherryPickComponent(r, source, hash, comp), "borrowed");
          }}
          onStamp={(stamp) => update(slug, (r) => ({ ...r, stamp }))}
          onDelete={() => {
            remove(slug);
            router.push("/");
          }}
        />
      </section>

      <div className="pointer-events-none fixed inset-x-0 bottom-8 z-50 flex justify-center">
        <AnimatePresence>
          {note && (
            <motion.div initial={{ y: 30, opacity: 0, rotate: -3 }} animate={{ y: 0, opacity: 1, rotate: -1.5 }} exit={{ y: 30, opacity: 0 }}>
              <CardTag tone="cobalt">{note}</CardTag>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
