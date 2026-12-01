import { describe, expect, it } from "vitest";
import type { RunResult } from "../stats/history";
import { ghostChars, ghostDelta, ghostFor, raceLength } from "./ghost";

const run = (
  mode: RunResult["mode"],
  amount: number,
  wpm: number,
  date = 1,
): RunResult => ({
  id: `${mode}-${String(amount)}-${String(wpm)}`,
  date,
  mode,
  amount,
  wpm,
  raw: wpm,
  accuracy: 100,
  chars: 0,
  errors: 0,
});

describe("fantôme", () => {
  it("prend le record du même mode", () => {
    const runs = [
      run("time", 30, 40, 1),
      run("time", 30, 52, 2),
      run("time", 60, 70, 3),
      run("words", 25, 80, 4),
    ];
    expect(ghostFor(runs, "time", 30)).toEqual({ wpm: 52, date: 2 });
    expect(ghostFor(runs, "words", 25)?.wpm).toBe(80);
    expect(ghostFor(runs, "time", 15)).toBeNull();
    expect(ghostFor([run("time", 30, 0)], "time", 30)).toBeNull();
  });

  it("avance de 5 caractères par mot", () => {
    expect(ghostChars(60, 60_000)).toBe(300);
    expect(ghostChars(60, 1000)).toBe(5);
    expect(ghostChars(60, -10)).toBe(0);
  });

  it("mesure la piste selon le mode", () => {
    expect(raceLength("words", 25, 60, 140)).toBe(140);
    expect(raceLength("time", 30, 60, 999)).toBe(150);
  });

  it("donne l'écart final", () => {
    expect(ghostDelta(55, { wpm: 52, date: 0 })).toBe(3);
    expect(ghostDelta(50, { wpm: 52, date: 0 })).toBe(-2);
  });
});
