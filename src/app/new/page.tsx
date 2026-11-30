"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Recipe } from "@/lib/ast";
import { uid } from "@/lib/hash";
import { ingestText } from "@/lib/ingest";
import { initRepo } from "@/lib/repo";
import { uniqueSlug, useLibrary } from "@/lib/store";
import { Parchment } from "@/components/objects/Paper";
import { MathMirror } from "@/components/recipe/MathMirror";
import { Sheet } from "@/components/recipe/Sheet";

type Mode = "paste" | "link" | "blank";

const EXAMPLE = `Brown Butter Madeleines

Ingredients
1/2 cup (113g) unsalted butter, browned
2 large eggs
1/2 cup granulated sugar
1 tsp vanilla
2/3 cup all-purpose flour
1/2 tsp baking powder
1/4 tsp salt
zest of 1 lemon

Method
Brown the butter until it smells like toffee, then let it cool.
Whisk the eggs and sugar for 5 minutes until pale and thick.
Fold in the flour, baking powder and salt, then the butter.
Chill the batter for at least 1 hour.
Bake at 375°F for 10-12 minutes, until the humps rise.`;

export default function NewRecipe() {
  const router = useRouter();
  const { library, add } = useLibrary();
  const [mode, setMode] = useState<Mode>("paste");
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [recipe, setRecipe] = useState<Recipe>();
  const [unconverted, setUnconverted] = useState<string[]>([]);

  const parse = (raw: string) => {
    const { recipe: r, unconverted: u } = ingestText(raw);
    setRecipe(r);
    setUnconverted(u);
  };

  const fetchUrl = async () => {
    setBusy(true);
    setError(undefined);
    try {
      const res = await fetch("/api/ingest", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = (await res.json()) as { text?: string; error?: string };
      if (!res.ok || !data.text) throw new Error(data.error ?? "nothing usable on that page");
      setText(data.text);
      parse(data.text);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const save = () => {
    if (!recipe) return;
    const slug = uniqueSlug(recipe.title, library.repos.map((r) => r.slug));
    add(initRepo(slug, recipe, { message: "first write-up" }));
    router.push(`/r/${slug}`);
  };

  return (
    <div>
      <section className="max-w-2xl">
        <p className="label text-cobalt">from the notebook</p>
        <h1 className="mt-4 font-serif text-[62px] leading-[0.92] tracking-[-0.015em] sm:text-[88px]">
          a new <span className="italic">bake</span>
        </h1>
        <p className="mt-5 font-serif text-[21px] leading-snug text-ink/80">
          paste a recipe or a link. cups and spoons turn into grams, everything gets a baker&apos;s percentage, and it goes on the
          table as the first bake on main.
        </p>
      </section>

      <div className="mt-10 flex gap-7">
        {(["paste", "link", "blank"] as Mode[]).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`font-serif text-[20px] italic transition-colors ${mode === m ? "text-ink underline decoration-brass underline-offset-[6px]" : "text-muted hover:text-ink"}`}
          >
            {m === "paste" ? "paste it in" : m === "link" ? "from a link" : "a blank page"}
          </button>
        ))}
      </div>

      <div className="mt-8 max-w-3xl">
        {mode === "paste" && (
          <Parchment seed={5} tilt={-0.6}>
            <div className="px-8 pb-8 pt-10 sm:px-12">
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={12}
                placeholder={EXAMPLE}
                className="w-full resize-y bg-transparent font-hand text-[21px] leading-[1.35] outline-none placeholder:text-ink/30"
              />
              <div className="mt-4 flex flex-wrap items-center gap-5">
                <button className="btn-brass" disabled={!text.trim()} onClick={() => parse(text)}>
                  read it
                </button>
                <button
                  className="font-serif text-[18px] italic text-muted underline decoration-brass/0 underline-offset-4 hover:text-ink hover:decoration-brass"
                  onClick={() => {
                    setText(EXAMPLE);
                    parse(EXAMPLE);
                  }}
                >
                  or try the madeleines
                </button>
              </div>
            </div>
          </Parchment>
        )}
        {mode === "link" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchUrl();
            }}
            className="flex flex-col gap-4 sm:flex-row sm:items-end"
          >
            <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" className="field text-[22px]" />
            <button className="btn-brass shrink-0" disabled={!url.trim() || busy}>
              {busy ? "reading…" : "fetch it"}
            </button>
          </form>
        )}
        {mode === "blank" && (
          <button
            className="btn-brass"
            onClick={() => {
              setRecipe({
                title: "untitled",
                components: [{ id: uid("comp"), name: "dough", ingredients: [{ id: uid("ing"), name: "bread flour", grams: 500, kind: "flour" }], steps: [] }],
              });
              setUnconverted([]);
            }}
          >
            open a blank page
          </button>
        )}
        {error && <p className="mt-4 font-hand text-[21px] text-cobalt">{error}</p>}
      </div>

      {recipe && (
        <section className="mt-16 grid items-start gap-12 lg:grid-cols-[1fr_300px] lg:gap-10">
          <div className="min-w-0">
            <input
              value={recipe.title}
              onChange={(e) => setRecipe({ ...recipe, title: e.target.value })}
              className="mb-8 block w-full bg-transparent font-serif text-[48px] italic leading-none outline-none"
              aria-label="title"
            />
            {unconverted.length > 0 && (
              <p className="mb-6 font-hand text-[21px] leading-tight text-cobalt">
                couldn&apos;t weigh {unconverted.length === 1 ? "one line" : `${unconverted.length} lines`}: {unconverted.join("; ")}. fill those in by hand.
              </p>
            )}
            <Sheet recipe={recipe} readOnly={false} edit={(fn) => setRecipe((r) => (r ? fn(r) : r))} />
          </div>
          <aside className="space-y-10">
            <MathMirror recipe={recipe} edit={(fn) => setRecipe((r) => (r ? fn(r) : r))} readOnly={false} />
            <div className="text-center">
              <button className="btn-brass" onClick={save}>
                put it on the table
              </button>
            </div>
          </aside>
        </section>
      )}
    </div>
  );
}
