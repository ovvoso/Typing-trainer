import { describe, expect, it } from "vitest";
import {
  DIVISIONS,
  divisionOf,
  outcomeOf,
  rankMembers,
  timeLeft,
  weekKey,
  weekStart,
  weekXp,
  zoneOf,
  type LeagueMember,
} from "./leagues";

const DAY = 86_400_000;
// Mercredi 3 décembre 2025, 12 h UTC.
const WEDNESDAY = Date.UTC(2025, 11, 3, 12);

function member(patch: Partial<LeagueMember>): LeagueMember {
  return {
    userId: "u",
    groupId: "g",
    week: "2025-12-01",
    division: 0,
    xp: 0,
    name: "Awa",
    avatarUrl: null,
    previousDivision: null,
    previousRank: null,
    previousSize: null,
    ...patch,
  };
}

describe("semaine des ligues", () => {
  it("commence le lundi à 0 h UTC", () => {
    expect(weekKey(WEDNESDAY)).toBe("2025-12-01");
    expect(weekStart(WEDNESDAY)).toBe(Date.UTC(2025, 11, 1));
    expect(weekKey(Date.UTC(2025, 11, 7, 23, 59))).toBe("2025-12-01");
    expect(weekKey(Date.UTC(2025, 11, 8))).toBe("2025-12-08");
  });

  it("annonce le temps restant", () => {
    expect(timeLeft(WEDNESDAY)).toBe("4 jours");
    expect(timeLeft(Date.UTC(2025, 11, 7, 18))).toBe("6 h");
    expect(timeLeft(Date.UTC(2025, 11, 7, 23, 50))).toBe("10 min");
    expect(timeLeft(Date.UTC(2025, 11, 6, 12))).toBe("1 jour");
    expect(timeLeft(WEDNESDAY, "en")).toBe("4 days");
  });

  it("compte l'XP des jours de la semaine seulement", () => {
    const counters = (xp: number) => ({
      xp,
      plays: 0,
      lessons: 0,
      perfect: 0,
      accurate: 0,
      ms: 0,
    });
    const state = {
      days: {
        "2025-11-30": { a: counters(500) },
        "2025-12-01": { a: counters(20), b: counters(5) },
        "2025-12-03": { a: counters(30) },
      },
    };
    const xp = weekXp(state, WEDNESDAY);
    // 55 XP de parties, plus d'éventuelles quêtes : jamais le dimanche.
    expect(xp).toBeGreaterThanOrEqual(55);
    expect(xp).toBeLessThan(500);
    expect(weekXp({ days: {} }, WEDNESDAY + 7 * DAY)).toBe(0);
  });
});

describe("règles des ligues", () => {
  it("donne les zones de montée et de descente", () => {
    expect(zoneOf(1, 30, 0, 100)).toBe("promote");
    expect(zoneOf(7, 30, 0, 100)).toBe("promote");
    expect(zoneOf(8, 30, 0, 100)).toBe("stay");
    expect(zoneOf(26, 30, 2, 10)).toBe("demote");
    expect(zoneOf(26, 30, 0, 10)).toBe("stay");
    // Petit groupe : seuls les inactifs descendent.
    expect(zoneOf(8, 9, 2, 10)).toBe("stay");
    expect(zoneOf(3, 9, 2, 0)).toBe("demote");
    // Personne ne monte sans XP, ni au-dessus du Diamant.
    expect(zoneOf(1, 30, 0, 0)).toBe("stay");
    expect(zoneOf(1, 30, DIVISIONS.length - 1, 100)).toBe("stay");
  });

  it("borne les divisions", () => {
    expect(divisionOf(-1).name.fr).toBe("Bronze");
    expect(divisionOf(99).name.fr).toBe("Diamant");
    expect(divisionOf(99).name.en).toBe("Diamond");
  });

  it("annonce le résultat de la semaine passée", () => {
    expect(outcomeOf(member({}))).toBeNull();
    expect(outcomeOf(member({ division: 1, previousDivision: 0 }))).toBe(
      "promoted",
    );
    expect(outcomeOf(member({ division: 1, previousDivision: 1 }))).toBe(
      "stayed",
    );
    expect(outcomeOf(member({ division: 0, previousDivision: 1 }))).toBe(
      "demoted",
    );
  });

  it("classe par XP puis par nom", () => {
    const ranked = rankMembers([
      member({ name: "Binta", xp: 10 }),
      member({ name: "Awa", xp: 10 }),
      member({ name: "Moussa", xp: 40 }),
    ]);
    expect(ranked.map((m) => m.name)).toEqual(["Moussa", "Awa", "Binta"]);
  });
});
