import { beforeEach, describe, expect, it } from "vitest";
import { lessons } from "../data/lessons";
import {
  isUnlocked,
  loadProgress,
  nextLesson,
  saveLessonResult,
} from "./lessons";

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
