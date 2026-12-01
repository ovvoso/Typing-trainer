import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { rawStorage } from "../../shared/storage";
import { historyStore, type RunResult } from "../stats/history";
import { progressStore } from "../lessons/progress";
import { sameJson, syncOnce, type Remote, type RemoteRow } from "./engine";
import { userData } from "./userData";
import { PUSH_DELAY_MS, startSync } from "./scheduler";
import { getSyncStatus } from "./status";

const USER = "user-a";

function run(id: string, date: number): RunResult {
  return {
    id,
    date,
    mode: "time",
    amount: 30,
    wpm: 50,
    raw: 50,
    accuracy: 98,
    chars: 100,
    errors: 2,
  };
}

/** Ligne du serveur telle qu'un autre appareil l'aurait écrite. */
function rowWithRuns(revision: number, runs: RunResult[]): RemoteRow {
  return {
    revision,
    history: historyStore.encode({ runs, clearedAt: 0 }),
    lessons: null,
    daily: null,
    heatmap: null,
  };
}

/** Serveur en mémoire, avec la même règle de révision que la vraie table. */
function fakeRemote(initial: RemoteRow | null = null) {
  const server = { row: initial, updates: 0, inserts: 0 };
  const remote: Remote = {
    fetch: () => Promise.resolve(server.row && structuredClone(server.row)),
    insert: (row) => {
      if (server.row) return Promise.resolve(false);
      server.inserts++;
      server.row = structuredClone(row);
      return Promise.resolve(true);
    },
    update: (row, expected) => {
      if (server.row?.revision !== expected) return Promise.resolve(false);
      server.updates++;
      server.row = structuredClone(row);
      return Promise.resolve(true);
    },
  };
  return { server, remote };
}

function serverRuns(row: RemoteRow | null): string[] {
  const decoded = historyStore.decode(row?.history);
  return decoded.status === "ok" ? decoded.value.runs.map((r) => r.id) : [];
}

function playLocally(id: string, date: number): void {
  const history = userData.get().history;
  const next = { ...history, runs: [...history.runs, run(id, date)] };
  historyStore.save(next);
  userData.set({ history: next });
}

describe("synchronisation", () => {
  beforeEach(() => {
    localStorage.clear();
    userData.reload();
  });

  it("envoie les données de l'appareil à la première connexion", async () => {
    playLocally("local-1", 1);
    const { server, remote } = fakeRemote();

    expect(await syncOnce(remote, USER)).toBe("synced");
    expect(server.inserts).toBe(1);
    expect(serverRuns(server.row)).toEqual(["local-1"]);
    expect(server.row?.revision).toBe(1);
  });

  it("fusionne les parties des deux appareils, sans doublon", async () => {
    playLocally("local-1", 2);
    const { server, remote } = fakeRemote(
      rowWithRuns(4, [run("other-1", 1), run("local-1", 2)]),
    );

    await syncOnce(remote, USER);

    expect(userData.get().history.runs.map((r) => r.id)).toEqual([
      "other-1",
      "local-1",
    ]);
    // Enregistré localement aussi (pas seulement en mémoire).
    expect(historyStore.load().runs).toHaveLength(2);
    expect(serverRuns(server.row)).toEqual(["other-1", "local-1"]);
    expect(server.row?.revision).toBe(5);
  });

  it("n'écrit rien quand le serveur est déjà à jour", async () => {
    playLocally("local-1", 1);
    const { server, remote } = fakeRemote();
    await syncOnce(remote, USER);
    await syncOnce(remote, USER);

    expect(server.inserts).toBe(1);
    expect(server.updates).toBe(0);
  });

  it("ne perd rien si un autre appareil écrit en même temps", async () => {
    playLocally("local-1", 2);
    const { server, remote } = fakeRemote(rowWithRuns(1, [run("other-1", 1)]));
    // Un autre appareil écrit juste après notre lecture.
    const fetch = remote.fetch;
    remote.fetch = async () => {
      const row = await fetch();
      remote.fetch = fetch;
      server.row = rowWithRuns(2, [run("other-1", 1), run("other-2", 3)]);
      return row;
    };

    await syncOnce(remote, USER);

    expect(serverRuns(server.row)).toEqual(["other-1", "local-1", "other-2"]);
    expect(server.row?.revision).toBe(3);
  });

  it("ne touche pas aux données d'une version plus récente de l'app", async () => {
    playLocally("local-1", 1);
    const newer = {
      ...rowWithRuns(1, []),
      history: { version: historyStore.version + 1, data: {} },
    };
    const { server, remote } = fakeRemote(newer);

    expect(await syncOnce(remote, USER)).toBe("outdated");
    expect(server.row).toEqual(newer);
    expect(userData.get().history.runs).toHaveLength(1);
  });

  it("ne mélange pas les données de deux comptes sur un même appareil", async () => {
    playLocally("a-1", 1);
    progressStore.save({
      l1: { passed: true, bestWpm: 30, bestAcc: 99, stars: 1 },
    });
    userData.reload();
    await syncOnce(fakeRemote().remote, "user-a");

    const b = fakeRemote(rowWithRuns(1, [run("b-1", 5)]));
    await syncOnce(b.remote, "user-b");

    expect(userData.get().history.runs.map((r) => r.id)).toEqual(["b-1"]);
    expect(userData.get().lessons).toEqual({});
    expect(serverRuns(b.server.row)).toEqual(["b-1"]);
    expect(rawStorage.getItem("sync.owner")).toBe("user-b");
  });
});

describe("synchro en arrière-plan", () => {
  beforeEach(() => {
    localStorage.clear();
    userData.reload();
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("envoie peu après une partie, puis s'arrête à la déconnexion", async () => {
    const { server, remote } = fakeRemote();
    const stop = startSync(remote, USER);
    await vi.waitFor(() => {
      expect(getSyncStatus().phase).toBe("synced");
    });

    playLocally("local-1", 1);
    expect(serverRuns(server.row)).toEqual([]);
    await vi.advanceTimersByTimeAsync(PUSH_DELAY_MS);
    expect(serverRuns(server.row)).toEqual(["local-1"]);

    stop();
    expect(getSyncStatus().phase).toBe("off");
    playLocally("local-2", 2);
    await vi.advanceTimersByTimeAsync(PUSH_DELAY_MS);
    expect(serverRuns(server.row)).toEqual(["local-1"]);
  });

  it("attend le retour du réseau quand l'appareil est hors ligne", async () => {
    const online = vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    const { server, remote } = fakeRemote();
    const stop = startSync(remote, USER);
    playLocally("offline-1", 1);
    await vi.advanceTimersByTimeAsync(PUSH_DELAY_MS);
    expect(getSyncStatus().phase).toBe("offline");
    expect(server.row).toBeNull();

    online.mockReturnValue(true);
    window.dispatchEvent(new Event("online"));
    await vi.waitFor(() => {
      expect(serverRuns(server.row)).toEqual(["offline-1"]);
    });
    stop();
    online.mockRestore();
  });
});

describe("sameJson", () => {
  it("ignore l'ordre des clés", () => {
    expect(
      sameJson(
        { a: 1, b: [1, { c: 2, d: 3 }] },
        { b: [1, { d: 3, c: 2 }], a: 1 },
      ),
    ).toBe(true);
    expect(sameJson({ a: 1 }, { a: 1, b: 2 })).toBe(false);
    expect(sameJson([1, 2], [2, 1])).toBe(false);
    expect(sameJson({ a: null }, { a: 0 })).toBe(false);
  });
});
