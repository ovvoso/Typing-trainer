import { describe, expect, it } from "vitest";
import { DEFAULT_GOAL, type DailyState } from "../goals/daily";
import { chapters, lessons } from "../lessons/catalog";
import type { LessonProgress } from "../lessons/progress";
import type { UserData } from "../sync/userData";
import { badgeProgress, longestStreak, newBadges } from "./badges";

const day = (met: boolean, ms = 0) => ({ ms: { a: ms }, met });

function data(patch: Partial<UserData> = {}): UserData {
  return {
    history: { runs: [], clearedAt: 0 },
    lessons: {},
    daily: { goalMinutes: DEFAULT_GOAL, goalUpdatedAt: 0, days: {} },
    heatmap: {} as UserData["heatmap"],
    rewards: { days: {} },
    ...patch,
  };
}

const level = (d: UserData, id: string) =>
  badgeProgress(d).find((p) => p.badge.id === id)?.level;

describe("badges", () => {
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
  });

  it("calcule les niveaux depuis les progrès", () => {
    const progress: LessonProgress = {};
    for (const lesson of lessons.slice(0, 20)) {
      progress[lesson.id] = {
        passed: true,
        bestWpm: 35,
        bestAcc: 100,
        stars: 3,
      };
    }
    const d = data({ lessons: progress });
    expect(level(d, "lessons")).toBe(2); // 5 et 20
    expect(level(d, "perfect")).toBe(2); // 3 et 10
    expect(level(d, "speed")).toBe(2); // 20 et 30
    expect(level(d, "flawless")).toBe(3); // 1, 5 et 15
    expect(level(d, "streak")).toBe(0);
    const firstChapter = chapters[0]?.lessons.length ?? 0;
    expect(level(d, "chapters")).toBe(firstChapter <= 20 ? 1 : 0);
  });

  it("compte le temps de frappe en heures", () => {
    const d = data({
      daily: {
        goalMinutes: DEFAULT_GOAL,
        goalUpdatedAt: 0,
        days: { "2026-11-01": day(true, 3_600_000 * 5.5) },
      },
    });
    expect(level(d, "time")).toBe(2);
  });

  it("signale seulement les niveaux nouvellement gagnés", () => {
    const first = lessons[0];
    if (!first) throw new Error("catalogue vide");
    const before = data();
    const after = data({
      lessons: {
        [first.id]: { passed: true, bestWpm: 22, bestAcc: 100, stars: 3 },
      },
    });
    const unlocked = newBadges(before, after).map(
      (u) => `${u.badge.id}:${String(u.level)}`,
    );
    expect(unlocked).toEqual(["speed:1", "flawless:1"]);
    expect(newBadges(after, after)).toEqual([]);
  });
});
