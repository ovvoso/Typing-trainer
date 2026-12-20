import { describe, expect, it } from "vitest";
import { DEFAULT_GOAL, dayKey, type DailyState } from "../goals/daily";
import { chapters, lessons } from "../lessons/catalog";
import type { LessonProgress } from "../lessons/progress";
import type { UserData } from "../sync/userData";
import {
  BADGES,
  badgeProgress,
  longestStreak,
  newBadges,
  questTotals,
} from "./badges";
import { questsFor, type RewardsState } from "./rewards";
import { TRACKS } from "../tracks/tracks";

const day = (met: boolean, ms = 0) => ({ ms: { a: ms }, met });

function data(patch: Partial<UserData> = {}): UserData {
  return {
    history: { runs: [], clearedAt: 0 },
    lessons: {},
    daily: { goalMinutes: DEFAULT_GOAL, goalUpdatedAt: 0, days: {} },
    heatmap: {} as UserData["heatmap"],
    rewards: { days: {} },
    words: { devices: {}, mastered: {}, clearedAt: 0 },
    coach: { devices: {}, clearedAt: 0 },
    ...patch,
  };
}

const earned = (d: UserData) =>
  new Set(
    badgeProgress(d)
      .filter((p) => p.earned)
      .map((p) => p.badge.id),
  );

describe("badges", () => {
  it("a des identifiants uniques", () => {
    const ids = BADGES.map((b) => b.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(BADGES.filter((b) => b.category === "chapters")).toHaveLength(
      chapters.length,
    );
  });

  it("donne une couronne par défi légendaire réussi", () => {
    const [first] = chapters;
    const last = first?.lessons.at(-1);
    if (!first || !last) throw new Error("catalogue vide");
    expect(BADGES.filter((b) => b.metric.startsWith("legend:"))).toHaveLength(
      chapters.length,
    );
    const stat = { passed: true, bestWpm: 30, bestAcc: 100, stars: 3 };
    expect(
      earned(data({ lessons: { [last.id]: stat } })).has(`legend-${first.id}`),
    ).toBe(false);
    expect(
      earned(data({ lessons: { [last.id]: { ...stat, legend: true } } })).has(
        `legend-${first.id}`,
      ),
    ).toBe(true);
  });

  it("a des badges mythiques au sommet des échelles", () => {
    const mythic = BADGES.filter((b) => b.rarity === "mythic");
    expect(mythic.length).toBeGreaterThanOrEqual(8);
    expect(BADGES.length).toBeGreaterThanOrEqual(110);
  });

  it("récompense les certificats de parcours métiers", () => {
    const [track] = TRACKS;
    const exam = track?.lessons.at(-1);
    if (!track || !exam) throw new Error("parcours manquant");
    const stat = { passed: true, bestWpm: 30, bestAcc: 97, stars: 2 };
    const got = earned(data({ lessons: { [exam.id]: stat } }));
    expect(got.has(`track-${track.id}`)).toBe(true);
    expect(got.has("tracks-1")).toBe(true);
    expect(got.has("tracks-3")).toBe(false);
  });

  it("compte les jours d'entraînement", () => {
    const days: DailyState["days"] = {};
    for (let i = 1; i <= 7; i++)
      days[`2026-11-0${String(i)}`] = day(false, 60_000);
    days["2026-11-08"] = day(false, 0);
    const got = earned(
      data({ daily: { goalMinutes: DEFAULT_GOAL, goalUpdatedAt: 0, days } }),
    );
    expect(got.has("days-7")).toBe(true);
    expect(got.has("days-30")).toBe(false);
  });

  it("trouve la plus longue série, même ancienne", () => {
    const daily: DailyState = {
      goalMinutes: DEFAULT_GOAL,
      goalUpdatedAt: 0,
      days: {
        "2026-10-30": day(true),
        "2026-10-31": day(true),
        "2026-11-01": day(true),
        "2026-11-02": day(true),
        "2026-11-03": day(false),
        "2026-11-04": day(true),
        "2026-11-20": day(true),
      },
    };
    expect(longestStreak(daily)).toBe(4);
    expect(longestStreak({ ...daily, days: {} })).toBe(0);
    const got = earned(data({ daily }));
    expect(got.has("streak-3")).toBe(true);
    expect(got.has("streak-5")).toBe(false);
  });

  it("se déduit des leçons", () => {
    const progress: LessonProgress = {};
    for (const lesson of lessons.slice(0, 20)) {
      progress[lesson.id] = {
        passed: true,
        bestWpm: 35,
        bestAcc: 100,
        stars: 3,
      };
    }
    const got = earned(data({ lessons: progress }));
    for (const id of ["lessons-10", "perfect-10", "speed-30", "flawless-10"]) {
      expect(got.has(id)).toBe(true);
    }
    for (const id of ["lessons-25", "speed-40", "flawless-25"]) {
      expect(got.has(id)).toBe(false);
    }
    const first = chapters[0];
    if (!first) throw new Error("catalogue vide");
    expect(got.has(`chapter-${first.id}`)).toBe(first.lessons.length <= 20);
  });

  it("compte le temps de frappe en heures", () => {
    const got = earned(
      data({
        daily: {
          goalMinutes: DEFAULT_GOAL,
          goalUpdatedAt: 0,
          days: { "2026-11-01": day(true, 3_600_000 * 5.5) },
        },
      }),
    );
    expect(got.has("hours-5")).toBe(true);
    expect(got.has("hours-10")).toBe(false);
  });

  it("compte les quêtes et les journées parfaites", () => {
    const key = dayKey(new Date(2026, 10, 1, 12).getTime());
    const full = {
      xp: 999,
      plays: 99,
      lessons: 99,
      perfect: 99,
      accurate: 99,
      ms: 99 * 3_600_000,
    };
    const rewards: RewardsState = { days: { [key]: { a: full } } };
    expect(questTotals(rewards)).toEqual({ quests: 3, perfectDays: 1 });
    expect(questsFor(key)).toHaveLength(3);
    const got = earned(data({ rewards }));
    expect(got.has("quests-1")).toBe(true);
    expect(got.has("quests-10")).toBe(false);
  });

  it("signale seulement les badges nouvellement gagnés", () => {
    const first = lessons[0];
    if (!first) throw new Error("catalogue vide");
    const before = data();
    const after = data({
      lessons: {
        [first.id]: { passed: true, bestWpm: 22, bestAcc: 100, stars: 3 },
      },
    });
    const ids = newBadges(before, after).map((b) => b.id);
    expect(ids).toEqual(["lessons-1", "perfect-1", "speed-20", "flawless-1"]);
    expect(newBadges(after, after)).toEqual([]);
  });
});
