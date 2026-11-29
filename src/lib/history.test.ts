import { beforeEach, describe, expect, it } from "vitest";
import {
  bestWpm,
  clearHistory,
  loadHistory,
  saveRun,
  type RunResult,
} from "./history";

function run(wpm: number): RunResult {
  return {
    date: 0,
    mode: "time",
    amount: 30,
    wpm,
    raw: wpm,
    accuracy: 100,
    chars: 0,
    errors: 0,
  };
}

describe("historique", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("conserve uniquement les 100 dernières parties", () => {
    for (let i = 0; i < 105; i++) saveRun(run(i));
    const history = loadHistory();

    expect(history).toHaveLength(100);
    expect(history[0]?.wpm).toBe(5);
    expect(history[99]?.wpm).toBe(104);
  });

  it("calcule le record de vitesse", () => {
    expect(bestWpm([])).toBe(0);
    expect(bestWpm([run(40), run(72), run(55)])).toBe(72);
  });

  it("efface l'historique", () => {
    saveRun(run(10));
    expect(clearHistory()).toEqual([]);
    expect(loadHistory()).toEqual([]);
  });
});
