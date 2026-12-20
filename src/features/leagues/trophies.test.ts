import { describe, expect, it } from "vitest";
import type { WeekResult } from "./api";
import { PODIUM_TROPHIES, SPECIAL_TROPHIES, showcase } from "./trophies";

const week = (
  division: number,
  rank: number,
  xp = 120,
  size = 20,
): WeekResult => ({ week: "2026-12-07", division, rank, size, xp });

const count = (results: WeekResult[], id: string) =>
  [...showcase(results).podium, ...showcase(results).specials].find(
    (t) => t.trophy.id === id,
  );

describe("vitrine de trophées", () => {
  it("a une coupe par place du podium dans chaque ligue", () => {
    expect(PODIUM_TROPHIES).toHaveLength(21);
    expect(SPECIAL_TROPHIES).toHaveLength(5);
  });

  it("compte les podiums ligue par ligue", () => {
    const results = [week(2, 1), week(2, 1), week(2, 3), week(0, 2)];
    expect(count(results, "podium-2-1")).toMatchObject({
      count: 2,
      earned: true,
    });
    expect(count(results, "podium-2-3")?.count).toBe(1);
    expect(count(results, "podium-0-2")?.count).toBe(1);
    expect(count(results, "podium-1-1")?.earned).toBe(false);
  });

  it("ne donne rien pour une semaine sans XP", () => {
    expect(showcase([week(3, 1, 0)]).total).toBe(0);
  });

  it("donne les trophées spéciaux", () => {
    const results = [week(6, 1), week(6, 1), week(5, 1), week(4, 9)];
    expect(count(results, "promotion")).toMatchObject({
      count: 1,
      earned: true,
    });
    expect(count(results, "summit")?.earned).toBe(true);
    expect(count(results, "victories")).toMatchObject({
      count: 3,
      earned: true,
    });
    expect(count(results, "regular")).toMatchObject({
      count: 4,
      earned: false,
    });
  });

  it("compte le total des trophées", () => {
    // 2 podiums et 2 montées ; aucun palier atteint.
    expect(showcase([week(1, 1), week(1, 2)]).total).toBe(4);
  });
});
