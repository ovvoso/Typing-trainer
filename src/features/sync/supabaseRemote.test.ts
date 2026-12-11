import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { supabaseRemote } from "./supabaseRemote";

/** Faux client : une table sans certaines colonnes (migrations pas lancées). */
function legacyClient(
  absent: readonly string[] = ["rewards", "words", "coach"],
) {
  const selects: string[] = [];
  const writes: Record<string, unknown>[] = [];
  const has = (columns: string) =>
    absent.some((column) => columns.split(", ").includes(column));
  const missing = (columns: string) =>
    has(columns)
      ? { data: null, error: { code: "42703", message: "column missing" } }
      : null;
  const client = {
    from: () => ({
      select: (columns: string) => {
        selects.push(columns);
        return {
          eq: () => ({
            maybeSingle: () =>
              Promise.resolve(
                missing(columns) ?? {
                  data: {
                    revision: 4,
                    history: null,
                    lessons: null,
                    daily: null,
                    heatmap: null,
                  },
                  error: null,
                },
              ),
          }),
        };
      },
      update: (row: Record<string, unknown>) => {
        const bad = absent.some((column) => column in row);
        const result = bad
          ? { data: null, error: { code: "PGRST204", message: "no column" } }
          : { data: [{ revision: 5 }], error: null };
        if (!bad) writes.push(row);
        return {
          eq: () => ({ eq: () => ({ select: () => Promise.resolve(result) }) }),
        };
      },
    }),
  };
  return { client: client as unknown as SupabaseClient, selects, writes };
}

describe("table Supabase sans la dernière colonne", () => {
  it("continue la synchro sans elle", async () => {
    const { client, selects, writes } = legacyClient();
    const remote = supabaseRemote(client, "user");
    const row = await remote.fetch();
    expect(row).toEqual({
      revision: 4,
      history: null,
      lessons: null,
      daily: null,
      heatmap: null,
    });
    expect(row && "rewards" in row).toBe(false);
    // Sans `coach`, puis sans `words`, puis sans `rewards`.
    expect(selects).toHaveLength(4);
    const ok = await remote.update(
      {
        revision: 5,
        history: 1,
        lessons: 2,
        daily: 3,
        heatmap: 4,
        rewards: 5,
        words: 6,
        coach: 7,
      },
      4,
    );
    expect(ok).toBe(true);
    expect(writes).toEqual([
      { revision: 5, history: 1, lessons: 2, daily: 3, heatmap: 4 },
    ]);
  });

  it("ne retire que la colonne manquante", async () => {
    const { client, selects, writes } = legacyClient(["coach"]);
    const remote = supabaseRemote(client, "user");
    await remote.fetch();
    expect(selects[1]).toContain("words");
    expect(selects[1]).not.toContain("coach");
    await remote.update(
      {
        revision: 5,
        history: 1,
        lessons: 2,
        daily: 3,
        heatmap: 4,
        rewards: 5,
        words: 6,
        coach: 7,
      },
      4,
    );
    expect(writes).toEqual([
      {
        revision: 5,
        history: 1,
        lessons: 2,
        daily: 3,
        heatmap: 4,
        rewards: 5,
        words: 6,
      },
    ]);
  });
});
