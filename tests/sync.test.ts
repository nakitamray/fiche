import { describe, expect, it } from "vitest";
import { seedLibrary } from "@/lib/seed";
import { branchRows, commitRow, parentRows, repoFromRows, repositoryRow, type CommitRow } from "@/lib/sync";

describe("sync rows", () => {
  it("round-trips every seed repo through the table shapes", () => {
    for (const repo of seedLibrary().repos) {
      const id = `id-${repo.slug}`;
      const commits = Object.values(repo.commits);
      // jsonb drops undefined keys, timestamps come back in a different format
      const commitRows = JSON.parse(JSON.stringify(commits.map((c) => commitRow(c, id)))) as CommitRow[];
      for (const r of commitRows) r.committed_at = r.committed_at.replace("Z", "+00:00");
      const back = repoFromRows(
        { ...JSON.parse(JSON.stringify(repositoryRow(repo))), id },
        commitRows,
        commits.flatMap((c) => parentRows(c, id)).reverse(),
        branchRows(repo, id),
      );
      expect(back).toEqual(JSON.parse(JSON.stringify(repo)));
    }
  });

  it("stores a 12-dim flavor vector per commit", () => {
    const repo = seedLibrary().repos[0];
    const row = commitRow(Object.values(repo.commits)[0], "x");
    expect(row.flavor!.slice(1, -1).split(",")).toHaveLength(12);
  });

  it("drops a repo whose head branch is missing", () => {
    const repo = seedLibrary().repos[1];
    const bad = repoFromRows({ ...repositoryRow(repo), head: "nope", id: "x" }, [], [], []);
    expect(bad).toBeUndefined();
  });
});

describe("pushRepo", () => {
  /** just enough of the supabase client to record what gets written */
  function fakeDb() {
    const writes: Array<{ table: string; op: string; payload: unknown; filters: unknown[] }> = [];
    const chain = (table: string, op: string, payload: unknown) => {
      const entry = { table, op, payload, filters: [] as unknown[] };
      writes.push(entry);
      const q: Record<string, unknown> = {
        select: () => q,
        single: async () => ({ data: { id: "repo-1" }, error: null }),
        eq: (...a: unknown[]) => (entry.filters.push(a), q),
        not: (...a: unknown[]) => (entry.filters.push(a), q),
        then: (res: (v: { error: null }) => void) => res({ error: null }),
      };
      return q;
    };
    const db = {
      from: (table: string) => ({
        upsert: (payload: unknown) => chain(table, "upsert", payload),
        update: (payload: unknown) => chain(table, "update", payload),
        delete: () => chain(table, "delete", null),
      }),
    };
    return { db: db as unknown as import("@supabase/supabase-js").SupabaseClient, writes };
  }

  it("uploads browser-only photos and updates photos added later", async () => {
    const { pushRepo } = await import("@/lib/sync");
    const { initRepo, commit, setPhoto } = await import("@/lib/repo");
    const recipe = seedLibrary().repos[1].commits[seedLibrary().repos[1].branches.main].recipe;
    let repo = initRepo("x", recipe, { date: "2026-01-01T00:00:00.000Z" });
    repo = commit(repo, "with a picture", { date: "2026-01-02T00:00:00.000Z", photo: "data:image/jpeg;base64,AAAA" });

    const uploads: string[] = [];
    const { db, writes } = fakeDb();
    const known = await pushRepo(db, "user-1", repo, new Map(), async (d) => {
      uploads.push(d);
      return "user-1/abc.jpg";
    });
    expect(uploads).toHaveLength(1);
    const rows = writes.find((w) => w.table === "commits" && w.op === "upsert")!.payload as Array<{ photo: string | null }>;
    expect(rows.map((r) => r.photo)).toContain("user-1/abc.jpg");
    expect(known.size).toBe(2);

    // later: a photo pinned to the first bake becomes an update, not a new row
    const first = repo.branches.main && Object.values(repo.commits).find((c) => c.parents.length === 0)!.hash;
    repo = setPhoto(repo, first, "user-1/later.jpg");
    const second = fakeDb();
    await pushRepo(second.db, "user-1", repo, known);
    expect(second.writes.some((w) => w.table === "commits" && w.op === "upsert")).toBe(false);
    const upd = second.writes.find((w) => w.table === "commits" && w.op === "update")!;
    expect(upd.payload).toEqual({ photo: "user-1/later.jpg" });
  });
});
