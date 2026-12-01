import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { fetchGroup, LeaguesUnavailableError, syncLeague } from "./api";

const ROW = {
  user_id: "u1",
  group_id: "g1",
  week: "2025-12-01",
  division: 1,
  xp: 120,
  name: "Awa",
  avatar_url: null,
  previous_division: 0,
  previous_rank: 2,
  previous_size: 30,
};

interface Result {
  data: unknown;
  error: { code?: string; message: string } | null;
}

function fakeClient(rpc: Result, select: Result = { data: [], error: null }) {
  const calls: unknown[] = [];
  const client = {
    rpc: (name: string, args: unknown) => {
      calls.push([name, args]);
      return Promise.resolve(rpc);
    },
    from: () => ({
      select: () => ({
        eq: () => ({ limit: () => Promise.resolve(select) }),
      }),
    }),
  };
  return { client: client as unknown as SupabaseClient, calls };
}

describe("API des ligues", () => {
  it("inscrit le joueur et lit sa ligne", async () => {
    const { client, calls } = fakeClient({ data: ROW, error: null });
    const member = await syncLeague(
      client,
      { name: "Awa", avatarUrl: null },
      120.4,
    );
    expect(calls).toEqual([
      ["league_sync", { p_name: "Awa", p_avatar_url: null, p_xp: 120 }],
    ]);
    expect(member).toMatchObject({
      userId: "u1",
      division: 1,
      previousDivision: 0,
      previousRank: 2,
      avatarUrl: null,
    });
  });

  it("signale un serveur sans les ligues", async () => {
    const { client } = fakeClient({
      data: null,
      error: { code: "PGRST202", message: "not found" },
    });
    await expect(
      syncLeague(client, { name: "Awa", avatarUrl: null }, 0),
    ).rejects.toBeInstanceOf(LeaguesUnavailableError);
  });

  it("ignore les lignes mal formées du groupe", async () => {
    const { client } = fakeClient(
      { data: null, error: null },
      { data: [ROW, { user_id: 3 }], error: null },
    );
    const members = await fetchGroup(client, "g1");
    expect(members).toHaveLength(1);
  });
});
