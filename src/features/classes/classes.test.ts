import { describe, expect, it } from "vitest";
import { dayKey, shiftDays } from "../../shared/day";
import type { RunResult } from "../stats/history";
import {
  classSummary,
  formatCode,
  isClassCode,
  isInactive,
  joinLink,
  lastDays,
  parseDay,
  membersCsv,
  normalizeCode,
  parseClass,
  parseMember,
  sortMembers,
  studentStats,
  type ClassMember,
} from "./classes";

const NOW = Date.UTC(2026, 11, 12, 12);
const DAY = 24 * 60 * 60 * 1000;

function run(wpm: number, accuracy: number, date: number): RunResult {
  return {
    id: `r${String(date)}`,
    date,
    mode: "time",
    amount: 60,
    wpm,
    raw: wpm,
    accuracy,
    chars: wpm * 5,
    errors: 0,
  };
}

function member(over: Partial<ClassMember>): ClassMember {
  return {
    userId: "u",
    name: "Awa",
    avatarUrl: null,
    joinedAt: 0,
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
    ...over,
  };
}

describe("codes de classe", () => {
  it("nettoie, valide et met en forme", () => {
    expect(normalizeCode(" abcd-efgh ")).toBe("ABCDEFGH");
    expect(isClassCode("ABCDEFGH")).toBe(true);
    // Pas de 0, 1, I ni O : trop faciles à confondre.
    expect(isClassCode("ABCDEFG0")).toBe(false);
    expect(isClassCode("ABCDEFGI")).toBe(false);
    expect(isClassCode("ABCDEFG")).toBe(false);
    expect(formatCode("ABCDEFGH")).toBe("ABCD-EFGH");
    expect(joinLink("https://x.dev", "ABCDEFGH")).toBe(
      "https://x.dev/#/classes/rejoindre/ABCDEFGH",
    );
  });
});

describe("chiffres de l'élève", () => {
  it("résume parties, leçons et temps de la semaine", () => {
    const runs = Array.from({ length: 12 }, (_, i) =>
      run(i === 0 ? 90 : 30 + i, 95, NOW - (12 - i) * 1000),
    );
    const stats = studentStats(
      {
        history: { runs, clearedAt: 0 },
        lessons: {
          a: { passed: true, bestWpm: 100, bestAcc: 98, stars: 3 },
          b: { passed: false, bestWpm: 20, bestAcc: 80, stars: 0 },
        },
        daily: {
          goalMinutes: 5,
          goalUpdatedAt: 0,
          days: {
            [dayKey(NOW)]: { ms: { d1: 3 * 60_000 }, met: false },
            [dayKey(shiftDays(NOW, -6))]: { ms: { d1: 60_000 }, met: false },
            // Hors de la semaine.
            [dayKey(shiftDays(NOW, -7))]: { ms: { d1: 60_000 }, met: false },
          },
        },
        rewards: { days: {} },
        heatmap: {
          clearedAt: 0,
          devices: {
            d1: {
              since: 0,
              updatedAt: 0,
              keys: {
                q: { attempts: 10, errors: 5 },
                m: { attempts: 10, errors: 2 },
                a: { attempts: 10, errors: 0 },
                " ": { attempts: 10, errors: 9 },
              },
            },
          },
        },
      },
      NOW,
    );
    expect(stats.weakKeys).toEqual(["q", "m"]);
    expect(stats.day).toBe(dayKey(NOW));
    expect(stats.minutes).toBe(3);
    expect(stats.bestWpm).toBe(100);
    // Les 10 dernières parties : 32 à 41.
    expect(stats.recentWpm).toBe(37);
    expect(stats.accuracy).toBe(95);
    expect(stats.lessonsPassed).toBe(1);
    expect(stats.stars).toBe(3);
    expect(stats.weekMinutes).toBe(4);
    expect(stats.lastPlayedAt).toBe(NOW - 1000);
  });

  it("vaut zéro sans aucune partie", () => {
    const stats = studentStats(
      {
        history: { runs: [], clearedAt: 0 },
        lessons: {},
        daily: { goalMinutes: 5, goalUpdatedAt: 0, days: {} },
        rewards: { days: {} },
        heatmap: { clearedAt: 0, devices: {} },
      },
      NOW,
    );
    expect(stats).toMatchObject({
      weakKeys: [],
      minutes: 0,
      bestWpm: 0,
      recentWpm: 0,
      accuracy: 0,
      lastPlayedAt: null,
    });
  });
});

describe("lecture des lignes du serveur", () => {
  it("lit une classe et refuse une ligne incomplète", () => {
    expect(
      parseClass({
        id: "c1",
        name: "6e B",
        owner_name: "M. Diallo",
        code: "ABCDEFGH",
        owner_id: "t1",
        created_at: "2026-12-12T10:00:00Z",
      }),
    ).toMatchObject({ id: "c1", ownerName: "M. Diallo", ownerId: "t1" });
    expect(parseClass({ id: "c1" })).toBeNull();
  });

  it("lit un élève, avec des chiffres par défaut", () => {
    const parsed = parseMember({
      user_id: "u1",
      name: "Awa",
      best_wpm: 42,
      last_played_at: "2026-12-11T10:00:00Z",
    });
    expect(parsed).toMatchObject({
      userId: "u1",
      bestWpm: 42,
      xp: 0,
      avatarUrl: null,
      lastPlayedAt: Date.parse("2026-12-11T10:00:00Z"),
      weakKeys: [],
    });
    expect(
      parseMember({ user_id: "u1", name: "Awa", weak_keys: ["q", 3, "m"] })
        ?.weakKeys,
    ).toEqual(["q", "m"]);
    expect(parseMember({ name: "Awa" })).toBeNull();
  });
});

describe("tableau du formateur", () => {
  const members = [
    member({ userId: "1", name: "Moussa", recentWpm: 30, lastPlayedAt: NOW }),
    member({ userId: "2", name: "awa", recentWpm: 30 }),
    member({ userId: "3", name: "Binta", recentWpm: 45, accuracy: 90 }),
  ];

  it("trie par nom ou du plus grand au plus petit", () => {
    expect(sortMembers(members, "name", "fr").map((m) => m.userId)).toEqual([
      "2",
      "3",
      "1",
    ]);
    // Égalité : ordre alphabétique.
    expect(
      sortMembers(members, "recentWpm", "fr").map((m) => m.userId),
    ).toEqual(["3", "2", "1"]);
    expect(
      sortMembers(members, "lastPlayedAt", "fr").map((m) => m.userId),
    ).toEqual(["1", "2", "3"]);
  });

  it("repère les élèves inactifs depuis une semaine", () => {
    expect(isInactive(member({ lastPlayedAt: null }), NOW)).toBe(true);
    expect(isInactive(member({ lastPlayedAt: NOW - 6 * DAY }), NOW)).toBe(
      false,
    );
    expect(isInactive(member({ lastPlayedAt: NOW - 7 * DAY }), NOW)).toBe(true);
  });

  it("fait les moyennes de la classe", () => {
    expect(classSummary(members, NOW)).toEqual({
      students: 3,
      active: 1,
      recentWpm: 35,
      accuracy: 30,
      weekMinutes: 0,
    });
  });

  it("exporte un CSV lisible par un tableur", () => {
    const csv = membersCsv(
      [
        member({ name: 'Awa "la rapide"; Diop', lastPlayedAt: NOW }),
        member({ name: "=HYPERLINK(1)" }),
      ],
      "fr",
    );
    const lines = csv.split("\r\n");
    expect(lines[0]?.startsWith("Élève;XP;")).toBe(true);
    expect(lines[1]?.startsWith('"Awa ""la rapide""; Diop";0;')).toBe(true);
    expect(lines[1]?.endsWith(";2026-12-12;")).toBe(true);
    // Jamais interprété comme une formule.
    expect(lines[2]?.startsWith("'=HYPERLINK(1);")).toBe(true);
    expect(membersCsv([], "en")).toMatch(/^Student,XP,/);
  });
});

describe("historique d'un élève", () => {
  it("lit les jours et refuse une date invalide", () => {
    expect(
      parseDay({ day: "2026-12-10", recent_wpm: 30, minutes: 12 }),
    ).toEqual({
      day: "2026-12-10",
      recentWpm: 30,
      accuracy: 0,
      minutes: 12,
      lessonsPassed: 0,
      xp: 0,
    });
    expect(parseDay({ day: "10/12/2026" })).toBeNull();
  });

  it("aligne les derniers jours, avec des trous", () => {
    const today = dayKey(NOW);
    const days = lastDays(
      [
        {
          day: today,
          recentWpm: 30,
          accuracy: 90,
          minutes: 5,
          lessonsPassed: 1,
          xp: 10,
        },
      ],
      3,
      NOW,
    );
    expect(days.map((d) => d.day)).toEqual([
      dayKey(shiftDays(NOW, -2)),
      dayKey(shiftDays(NOW, -1)),
      today,
    ]);
    expect(days.map((d) => d.value?.recentWpm ?? null)).toEqual([
      null,
      null,
      30,
    ]);
  });
});
