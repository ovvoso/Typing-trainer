import { beforeEach, describe, expect, it } from "vitest";
import { lessons } from "./catalog";
import {
  isUnlocked,
  loadProgress,
  mergeProgress,
  nextLesson,
  saveLessonResult,
} from "./progress";

describe("progression des leçons", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("débloque la première leçon, puis la suivante une fois validée", () => {
    const [first] = lessons;
    if (!first) throw new Error("aucune leçon définie");

    expect(isUnlocked(0, {})).toBe(true);
    expect(isUnlocked(1, {})).toBe(false);

    const progress = saveLessonResult({}, first.id, 20, 95, true);
    expect(isUnlocked(1, progress)).toBe(true);
    expect(loadProgress()).toEqual(progress);
  });

  it("garde les meilleurs scores et ne perd jamais une validation", () => {
    let progress = saveLessonResult({}, "l1", 30, 96, true);
    progress = saveLessonResult(progress, "l1", 25, 80, false);

    expect(progress.l1).toEqual({ passed: true, bestWpm: 30, bestAcc: 96 });
  });

  it("enchaîne sur la leçon suivante, et rien après la dernière", () => {
    const [first, second] = lessons;
    const last = lessons[lessons.length - 1];
    if (!first || !second || !last) throw new Error("leçons manquantes");

    expect(nextLesson(first)).toBe(second);
    expect(nextLesson(last)).toBeNull();
  });
});

describe("fusion des progressions", () => {
  const a = {
    l1: { passed: true, bestWpm: 30, bestAcc: 92 },
    l2: { passed: false, bestWpm: 25, bestAcc: 80 },
  };
  const b = {
    l2: { passed: true, bestWpm: 22, bestAcc: 95 },
    l3: { passed: false, bestWpm: 10, bestAcc: 70 },
  };

  it("garde les validations et les meilleurs scores", () => {
    expect(mergeProgress(a, b)).toEqual({
      l1: { passed: true, bestWpm: 30, bestAcc: 92 },
      l2: { passed: true, bestWpm: 25, bestAcc: 95 },
      l3: { passed: false, bestWpm: 10, bestAcc: 70 },
    });
  });

  it("est commutative et idempotente", () => {
    const merged = mergeProgress(a, b);
    expect(mergeProgress(b, a)).toEqual(merged);
    expect(mergeProgress(merged, b)).toEqual(merged);
  });
});
