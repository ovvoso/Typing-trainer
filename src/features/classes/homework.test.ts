import { describe, expect, it } from "vitest";
import { dayKey, shiftDays } from "../../shared/day";
import {
  completion,
  isOverdue,
  parseAssignment,
  parseDone,
  type Assignment,
} from "./classes";
import { homeworkStore } from "./homework";

const NOW = Date.UTC(2026, 11, 12, 12);

const SPEED: Assignment = {
  id: "a1",
  classId: "c1",
  kind: "speed",
  lessonId: null,
  targetWpm: 30,
  targetAccuracy: 95,
  dueOn: null,
  createdAt: NOW - 1000,
};

function run(wpm: number, accuracy: number, date: number) {
  return {
    id: `r${String(date)}${String(wpm)}`,
    date,
    mode: "time" as const,
    amount: 60,
    wpm,
    raw: wpm,
    accuracy,
    chars: 100,
    errors: 0,
  };
}

describe("devoirs", () => {
  it("lit un devoir et refuse un devoir incomplet", () => {
    expect(
      parseAssignment({
        id: "a1",
        class_id: "c1",
        kind: "lesson",
        lesson_id: "l4",
        due_on: "2026-12-19",
        created_at: "2026-12-12T10:00:00Z",
      }),
    ).toMatchObject({ kind: "lesson", lessonId: "l4", dueOn: "2026-12-19" });
    expect(
      parseAssignment({ id: "a1", class_id: "c1", kind: "lesson" }),
    ).toBeNull();
    expect(
      parseAssignment({
        id: "a1",
        class_id: "c1",
        kind: "speed",
        target_wpm: 30,
      }),
    ).toBeNull();
    expect(
      parseDone({ assignment_id: "a1", user_id: "u1", wpm: 31 }),
    ).toMatchObject({ wpm: 31, accuracy: 0 });
  });

  it("valide une leçon réussie", () => {
    const lesson = { ...SPEED, kind: "lesson" as const, lessonId: "l4" };
    const history = { runs: [], clearedAt: 0 };
    expect(completion(lesson, { history, lessons: {} })).toBeNull();
    expect(
      completion(lesson, {
        history,
        lessons: { l4: { passed: true, bestWpm: 22.4, bestAcc: 97, stars: 2 } },
      }),
    ).toEqual({ wpm: 22, accuracy: 97 });
  });

  it("valide un objectif de vitesse atteint après le devoir", () => {
    const lessons = {};
    const before = run(50, 100, SPEED.createdAt - 1);
    expect(
      completion(SPEED, { history: { runs: [before], clearedAt: 0 }, lessons }),
    ).toBeNull();
    const slow = run(29, 99, NOW);
    const sloppy = run(40, 90, NOW);
    expect(
      completion(SPEED, {
        history: { runs: [slow, sloppy], clearedAt: 0 },
        lessons,
      }),
    ).toBeNull();
    expect(
      completion(SPEED, {
        history: { runs: [slow, run(30.2, 95, NOW)], clearedAt: 0 },
        lessons,
      }),
    ).toEqual({ wpm: 30, accuracy: 95 });
  });

  it("repère un devoir en retard", () => {
    expect(isOverdue({ ...SPEED, dueOn: dayKey(NOW) }, NOW)).toBe(false);
    expect(
      isOverdue({ ...SPEED, dueOn: dayKey(shiftDays(NOW, -1)) }, NOW),
    ).toBe(true);
    expect(isOverdue(SPEED, NOW)).toBe(false);
  });

  it("garde les devoirs sur l'appareil", () => {
    const item = { ...SPEED, className: "Soir", done: true };
    const envelope = homeworkStore.encode({ items: [item] });
    expect(homeworkStore.decode(envelope)).toMatchObject({
      value: { items: [item] },
    });
  });
});
