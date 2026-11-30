import { beforeEach, describe, expect, it } from "vitest";
import {
  bestWpm,
  clearHistory,
  compareRun,
  loadHistory,
  mergeHistory,
  saveRun,
  type HistoryState,
  type RunResult,
} from "./history";

function run(wpm: number, date = 0, id = `r${wpm}-${date}`): RunResult {
  return {
    id,
    date,
    mode: "time",
    amount: 30,
    wpm,
    raw: wpm,
    accuracy: 100,
    chars: 0,
    errors: 0,
  };
}

/** Partie au format de la version 1 (sans identifiant). */
function legacyRun(wpm: number, date: number): Omit<RunResult, "id"> {
  const rest: Partial<RunResult> = { ...run(wpm, date) };
  delete rest.id;
  return rest as Omit<RunResult, "id">;
}

const empty = (): HistoryState => ({ runs: [], clearedAt: 0 });

describe("historique", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("conserve uniquement les 100 dernières parties", () => {
    let state = empty();
    for (let i = 0; i < 105; i++) state = saveRun(state, run(i, i));
    const { runs } = loadHistory();

    expect(runs).toHaveLength(100);
    expect(runs[0]?.wpm).toBe(5);
    expect(runs[99]?.wpm).toBe(104);
  });

  it("donne un identifiant unique à chaque partie", () => {
    const state = saveRun(saveRun(empty(), run(40)), run(40));
    const [a, b] = state.runs;
    expect(a?.id).toBeTruthy();
    expect(a?.id).not.toBe(b?.id);
  });

  it("calcule le record de vitesse", () => {
    expect(bestWpm([])).toBe(0);
    expect(bestWpm([run(40), run(72), run(55)])).toBe(72);
  });

  it("efface l'historique en retenant la date", () => {
    saveRun(empty(), run(10));
    expect(clearHistory(500)).toEqual({ runs: [], clearedAt: 500 });
    expect(loadHistory()).toEqual({ runs: [], clearedAt: 500 });
  });
});

describe("historique : stockage", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("reprend l'historique de l'ancienne version avec des identifiants stables", () => {
    const legacy = legacyRun(42, 1000);
    localStorage.setItem("frappe.history.v1", JSON.stringify([legacy]));
    const first = loadHistory();
    expect(first.runs).toHaveLength(1);
    expect(first.runs[0]).toMatchObject({ wpm: 42, date: 1000 });
    expect(first.runs[0]?.id).toBe("v1-1000-time-30-42");
    expect(localStorage.getItem("frappe.history.v1")).toBeNull();
    expect(loadHistory()).toEqual(first);
  });

  it("migre le format version 1 enveloppé", () => {
    const legacy = legacyRun(30, 7);
    localStorage.setItem(
      "frappe.history",
      JSON.stringify({ version: 1, data: [legacy, { wpm: "?" }, null] }),
    );
    const { runs } = loadHistory();
    expect(runs.map((r) => r.wpm)).toEqual([30]);
  });
});

describe("fusion des historiques", () => {
  const a: HistoryState = { runs: [run(40, 1), run(50, 3)], clearedAt: 0 };
  const b: HistoryState = { runs: [run(45, 2), run(50, 3)], clearedAt: 0 };

  it("réunit les parties sans doublon, dans l'ordre", () => {
    expect(mergeHistory(a, b).runs.map((r) => r.wpm)).toEqual([40, 45, 50]);
  });

  it("est commutative et idempotente", () => {
    const ab = mergeHistory(a, b);
    expect(mergeHistory(b, a)).toEqual(ab);
    expect(mergeHistory(ab, b)).toEqual(ab);
    expect(mergeHistory(ab, ab)).toEqual(ab);
  });

  it("n'annule pas un effacement fait sur un autre appareil", () => {
    const cleared: HistoryState = { runs: [run(60, 5)], clearedAt: 4 };
    const merged = mergeHistory(a, cleared);
    expect(merged.runs.map((r) => r.wpm)).toEqual([60]);
    expect(merged.clearedAt).toBe(4);
  });
});

describe("comparaison avec les parties précédentes", () => {
  it("compare au même mode seulement", () => {
    const history = [
      run(40),
      run(50),
      { ...run(90), mode: "words" as const, amount: 25 },
    ];
    expect(compareRun(history, { mode: "time", amount: 30, wpm: 52 })).toEqual({
      average: 45,
      previousBest: 50,
      isRecord: true,
    });
    expect(compareRun(history, { mode: "time", amount: 30, wpm: 44 })).toEqual({
      average: 45,
      previousBest: 50,
      isRecord: false,
    });
  });

  it("ne compare rien pour une première partie", () => {
    expect(compareRun([], { mode: "time", amount: 30, wpm: 40 })).toEqual({
      average: null,
      previousBest: null,
      isRecord: false,
    });
  });
});
