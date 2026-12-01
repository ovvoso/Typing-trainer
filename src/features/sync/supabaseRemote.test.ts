import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { supabaseRemote } from "./supabaseRemote";

/** Faux client : une table sans la colonne `rewards` (migration pas lancée). */
function legacyClient() {
  const selects: string[] = [];
  const writes: Record<string, unknown>[] = [];
  const missing = (columns: string) =>
    columns.includes("rewards")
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
        const result =
          "rewards" in row
            ? { data: null, error: { code: "PGRST204", message: "no column" } }
            : { data: [{ revision: 5 }], error: null };
        if (!("rewards" in row)) writes.push(row);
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
    expect(selects).toHaveLength(2);
    const ok = await remote.update(
      { revision: 5, history: 1, lessons: 2, daily: 3, heatmap: 4, rewards: 5 },
      4,
    );
    expect(ok).toBe(true);
    expect(writes).toEqual([
      { revision: 5, history: 1, lessons: 2, daily: 3, heatmap: 4 },
    ]);
  });
});
