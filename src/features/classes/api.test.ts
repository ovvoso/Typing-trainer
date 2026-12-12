import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import {
  ClassError,
  ClassesUnavailableError,
  explainClassError,
  fetchClasses,
  joinClass,
  syncStats,
} from "./api";

const CLASS = {
  id: "c1",
  name: "6e B",
  owner_name: "M. Diallo",
  code: "ABCDEFGH",
  owner_id: "t1",
  created_at: "2026-12-12T10:00:00Z",
};

interface Result {
  data: unknown;
  error: { code?: string; message: string } | null;
}

function fakeClient(rpc: Result, select: Result = { data: [], error: null }) {
  const calls: unknown[] = [];
  const query = {
    select: () => query,
    order: () => query,
    eq: () => query,
    limit: () => Promise.resolve(select),
  };
  const client = {
    rpc: (name: string, args: unknown) => {
      calls.push([name, args]);
      return Promise.resolve(rpc);
    },
    from: () => query,
  };
  return { client: client as unknown as SupabaseClient, calls };
}

describe("API du Plan Classe", () => {
  it("rejoint une classe avec le code et le profil", async () => {
    const { client, calls } = fakeClient({ data: CLASS, error: null });
    const joined = await joinClass(client, "ABCDEFGH", {
      name: "Awa",
      avatarUrl: null,
    });
    expect(calls).toEqual([
      ["class_join", { p_code: "ABCDEFGH", p_name: "Awa", p_avatar_url: null }],
    ]);
    expect(joined).toMatchObject({ id: "c1", ownerName: "M. Diallo" });
  });

  it("traduit les refus du serveur", async () => {
    const { client } = fakeClient({
      data: null,
      error: { code: "P0010", message: "unknown code" },
    });
    const error = await joinClass(client, "ABCDEFGH", {
      name: "Awa",
      avatarUrl: null,
    }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ClassError);
    expect((error as ClassError).reason).toBe("unknownCode");
    expect(explainClassError(error).fr).toMatch(/code/i);
  });

  it("signale un serveur sans le Plan Classe", async () => {
    const { client } = fakeClient({
      data: null,
      error: { code: "PGRST202", message: "missing" },
    });
    await expect(
      syncStats(
        client,
        { name: "Awa", avatarUrl: null },
        {
          xp: 0,
          streak: 0,
          bestWpm: 0,
          recentWpm: 0,
          accuracy: 0,
          lessonsPassed: 0,
          stars: 0,
          weekMinutes: 0,
          lastPlayedAt: null,
          weakKeys: [],
          day: "2026-12-12",
          minutes: 0,
        },
      ),
    ).rejects.toBeInstanceOf(ClassesUnavailableError);
  });

  it("envoie les chiffres arrondis et compte les classes", async () => {
    const { client, calls } = fakeClient({ data: 2, error: null });
    const count = await syncStats(
      client,
      { name: "Awa", avatarUrl: "https://x/a.webp" },
      {
        xp: 120.6,
        streak: 3,
        bestWpm: 50,
        recentWpm: 40,
        accuracy: 96,
        lessonsPassed: 4,
        stars: 9,
        weekMinutes: 25,
        lastPlayedAt: Date.parse("2026-12-11T10:00:00Z"),
        weakKeys: ["q"],
        day: "2026-12-12",
        minutes: 9,
      },
    );
    expect(count).toBe(2);
    expect(calls[0]).toEqual([
      "class_sync",
      expect.objectContaining({
        p_xp: 121,
        p_last_played_at: "2026-12-11T10:00:00.000Z",
        p_weak_keys: ["q"],
        p_day: "2026-12-12",
        p_day_minutes: 9,
      }),
    ]);
  });

  it("retombe sur l'ancienne version du serveur", async () => {
    const answers: Result[] = [
      { data: null, error: { code: "PGRST202", message: "no match" } },
      { data: 1, error: null },
    ];
    const calls: [string, Record<string, unknown>][] = [];
    const client = {
      rpc: (name: string, args: Record<string, unknown>) => {
        calls.push([name, args]);
        return Promise.resolve(answers[calls.length - 1]);
      },
    } as unknown as SupabaseClient;
    const count = await syncStats(
      client,
      { name: "Awa", avatarUrl: null },
      {
        xp: 1,
        streak: 0,
        bestWpm: 0,
        recentWpm: 0,
        accuracy: 0,
        lessonsPassed: 0,
        stars: 0,
        weekMinutes: 0,
        lastPlayedAt: null,
        weakKeys: ["q"],
        day: "2026-12-12",
        minutes: 0,
      },
    );
    expect(count).toBe(1);
    expect(calls).toHaveLength(2);
    expect(calls[1]?.[1]).not.toHaveProperty("p_day");
  });

  it("sépare les classes animées et suivies", async () => {
    const { client } = fakeClient(
      { data: null, error: null },
      {
        data: [CLASS, { ...CLASS, id: "c2", owner_id: "t2" }, { bad: 1 }],
        error: null,
      },
    );
    const { teaching, joined } = await fetchClasses(client, "t1");
    expect(teaching.map((c) => c.id)).toEqual(["c1"]);
    expect(joined.map((c) => c.id)).toEqual(["c2"]);
  });
});
