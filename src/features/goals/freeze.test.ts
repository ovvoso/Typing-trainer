import { beforeEach, describe, expect, it } from "vitest";
import { longestStreak } from "../rewards/badges";
import {
  DEFAULT_GOAL,
  loadDaily,
  mergeDaily,
  summarize,
  type DailyState,
} from "./daily";
import { freezeMissedDays, freezeReady, protectStreak, weekOf } from "./freeze";

/** Midi, heure locale. Le 7 décembre 2026 est un lundi. */
function noon(day: number, month = 12): number {
  return new Date(2026, month - 1, day, 12).getTime();
}

function key(day: number, month = 12): string {
  return `2026-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function state(
  met: readonly string[],
  frozen: readonly string[] = [],
): DailyState {
  const days: DailyState["days"] = {};
  for (const k of met) days[k] = { ms: { a: 600_000 }, met: true };
  for (const k of frozen) days[k] = { ms: {}, met: false, frozen: true };
  return { goalMinutes: DEFAULT_GOAL, goalUpdatedAt: 0, days };
}

beforeEach(() => {
  localStorage.clear();
});

describe("gel de série", () => {
  it("rattache chaque jour à son lundi", () => {
    expect(weekOf(noon(7))).toBe(key(7));
    expect(weekOf(noon(13))).toBe(key(7));
    expect(weekOf(noon(6))).toBe(key(30, 11));
  });

  it("gèle le jour manqué d'hier et garde la série", () => {
    const before = state([key(7), key(8), key(9)]);
    expect(summarize(before, noon(11)).streak).toBe(0);
    const after = freezeMissedDays(before, noon(11));
    expect(after?.days[key(10)]).toEqual({ ms: {}, met: false, frozen: true });
    if (!after) throw new Error("pas de gel");
    // Le jour gelé ne compte pas, mais la série continue.
    expect(summarize(after, noon(11)).streak).toBe(3);
    expect(freezeReady(after, noon(11))).toBe(false);
    expect(freezeReady(after, noon(14))).toBe(true);
  });

  it("une seule fois par semaine", () => {
    const used = state([key(7), key(9)], [key(8)]);
    expect(freezeMissedDays(used, noon(11))).toBeNull();
  });

  it("couvre deux jours manqués s'ils tombent dans deux semaines", () => {
    const before = state([key(4), key(5)]);
    const after = freezeMissedDays(before, noon(8));
    expect(after?.days[key(6)]?.frozen).toBe(true);
    expect(after?.days[key(7)]?.frozen).toBe(true);
    // Deux jours de la même semaine : la série est perdue.
    expect(freezeMissedDays(state([key(7)]), noon(10))).toBeNull();
  });

  it("ne fait rien sans série à protéger ni jour manqué", () => {
    expect(freezeMissedDays(state([]), noon(11))).toBeNull();
    expect(freezeMissedDays(state([key(10)]), noon(11))).toBeNull();
    expect(
      freezeMissedDays(state([key(8)], [key(9), key(10)]), noon(11)),
    ).toBeNull();
  });

  it("enregistre le gel et le garde à la fusion", () => {
    const before = state([key(8), key(9)]);
    const after = protectStreak(before, noon(11));
    expect(loadDaily().days[key(10)]?.frozen).toBe(true);
    if (!after) throw new Error("pas de gel");
    expect(mergeDaily(before, after).days[key(10)]?.frozen).toBe(true);
    expect(mergeDaily(after, before).days[key(10)]?.frozen).toBe(true);
  });

  it("un jour gelé puis joué ailleurs ne consomme pas le gel", () => {
    const played = state([key(8), key(9), key(10)]);
    const merged = mergeDaily(played, state([], [key(10)]));
    expect(freezeReady(merged, noon(11))).toBe(true);
  });

  it("la plus longue série passe par les jours gelés", () => {
    expect(longestStreak(state([key(7), key(8), key(10)], [key(9)]))).toBe(3);
    expect(longestStreak(state([key(7), key(8), key(10)]))).toBe(2);
  });
});
