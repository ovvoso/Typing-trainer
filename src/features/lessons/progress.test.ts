import { beforeEach, describe, expect, it } from "vitest";
import {
  chapters,
  findLesson,
  lessons,
  passes,
  PASS_ACCURACY,
  starsFor,
  type Lesson,
} from "./catalog";
import {
  currentLesson,
  isUnlocked,
  lessonOutcome,
  loadProgress,
  mergeProgress,
  nextLesson,
  progressStore,
  saveLessonResult,
} from "./progress";
import { creditInserted, INSERTED, V1_TARGETS } from "./store";
import { lessonWordPool } from "../typing/generate";

function lesson(id: string): Lesson {
  const found = findLesson(id);
  if (!found) throw new Error(`leçon ${id} introuvable`);
  return found;
}

describe("catalogue", () => {
  it("garde les seuils des leçons de la version 1 recopiés dans le stockage", () => {
    for (const [id, targetWpm] of Object.entries(V1_TARGETS)) {
      expect(lesson(id).targetWpm).toBe(targetWpm);
      expect(lesson(id).minWpm).toBeUndefined();
    }
  });

  it("place chaque leçon ajoutée juste avant celle qui la suit", () => {
    const ids = lessons.map((l) => l.id);
    for (const [id, next] of Object.entries(INSERTED)) {
      expect(ids[ids.indexOf(id) + 1], id).toBe(next);
    }
  });

  it("ne renvoie pas en arrière qui a déjà dépassé une leçon ajoutée", () => {
    const done = { passed: true, bestWpm: 20, bestAcc: 98, stars: 2 };
    const credited = creditInserted({ l1: done, "home-gh": done, l2: done });
    expect(credited["home-gh-mix"]?.passed).toBe(true);
    expect(credited["l2-mix"]).toBeUndefined();
    expect(creditInserted({ hands: done })).toEqual({ hands: done });
  });

  it("a des identifiants uniques et garde les anciens (l1 à l9)", () => {
    const ids = lessons.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (let i = 1; i <= 9; i++) expect(ids).toContain(`l${i}`);
  });

  it("finit chaque chapitre par un contrôle", () => {
    for (const chapter of chapters) {
      expect(chapter.lessons[chapter.lessons.length - 1]?.kind).toBe("test");
    }
  });

  it("trouve assez de vrais mots pour chaque leçon de mots", () => {
    for (const l of lessons.filter((x) => x.words && !x.content)) {
      expect(lessonWordPool(l.keys).length).toBeGreaterThanOrEqual(12);
    }
  });

  it("valide selon la précision et, si besoin, la vitesse", () => {
    const drill = lesson("l1");
    expect(passes(drill, 5, PASS_ACCURACY)).toBe(true);
    expect(passes(drill, 50, PASS_ACCURACY - 1)).toBe(false);
    const speed = lesson("speed-25");
    expect(passes(speed, 24, 100)).toBe(false);
    expect(passes(speed, 25, 95)).toBe(true);
  });

  it("donne 1 à 3 étoiles selon la vitesse et la précision", () => {
    const l = lesson("l4"); // vitesse visée : 15
    expect(starsFor(l, 10, 85)).toBe(0);
    expect(starsFor(l, 10, 92)).toBe(1);
    expect(starsFor(l, 15, 95)).toBe(2);
    expect(starsFor(l, 21, 98)).toBe(3);
    expect(starsFor(l, 30, 96)).toBe(2);
  });
});

describe("progression des leçons", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("débloque la première leçon, puis la suivante une fois validée", () => {
    expect(isUnlocked(0, {})).toBe(true);
    expect(isUnlocked(1, {})).toBe(false);
    expect(currentLesson({})?.id).toBe("hands");

    const hands = { passed: true, bestWpm: 0, bestAcc: 100, stars: 3 };
    const progress = saveLessonResult({ hands }, lesson("l1"), 20, 95);
    expect(isUnlocked(2, progress)).toBe(true);
    expect(currentLesson(progress)?.id).toBe("home-gh");
    expect(loadProgress()).toEqual(progress);
  });

  it("garde ouverte une leçon déjà validée, même si une leçon a été ajoutée avant", () => {
    const progress = {
      l6: { passed: true, bestWpm: 30, bestAcc: 95, stars: 2 },
    };
    expect(
      isUnlocked(
        lessons.findIndex((l) => l.id === "l6"),
        progress,
      ),
    ).toBe(true);
  });

  it("garde les meilleurs scores et ne perd jamais une validation", () => {
    let progress = saveLessonResult({}, lesson("l1"), 30, 99);
    progress = saveLessonResult(progress, lesson("l1"), 25, 80);
    expect(progress.l1).toEqual({
      passed: true,
      bestWpm: 30,
      bestAcc: 99,
      stars: 3,
    });
  });

  it("date la meilleure partie réussie d'un examen", () => {
    const exam = { ...lesson("l1"), minWpm: 10, minAccuracy: 95 };
    let progress = saveLessonResult({}, exam, 20, 96, 1000);
    progress = saveLessonResult(progress, exam, 30, 90, 2000);
    progress = saveLessonResult(progress, exam, 25, 97, 3000);
    expect(progress.l1?.record).toEqual({ wpm: 25, accuracy: 97, date: 3000 });
    // Une leçon ordinaire ne garde pas de date.
    expect(
      saveLessonResult({}, lesson("l1"), 30, 99).l1?.record,
    ).toBeUndefined();
  });

  it("signale la première validation", () => {
    const outcome = lessonOutcome({}, lesson("l1"), 20, 95);
    expect(outcome).toEqual({ passed: true, stars: 2, firstPass: true });
    const again = saveLessonResult({}, lesson("l1"), 20, 95);
    expect(lessonOutcome(again, lesson("l1"), 20, 95).firstPass).toBe(false);
  });

  it("migre l'ancien format (sans étoiles)", () => {
    localStorage.setItem(
      "frappe.lessons",
      JSON.stringify({
        version: 1,
        data: {
          l1: { passed: true, bestWpm: 20, bestAcc: 96 },
          l2: { passed: false, bestWpm: 8, bestAcc: 70 },
        },
      }),
    );
    expect(progressStore.load()).toEqual({
      hands: { passed: true, bestWpm: 0, bestAcc: 0, stars: 1 },
      l1: { passed: true, bestWpm: 20, bestAcc: 96, stars: 2 },
      l2: { passed: false, bestWpm: 8, bestAcc: 70, stars: 0 },
    });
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
    l1: { passed: true, bestWpm: 30, bestAcc: 92, stars: 1 },
    l2: { passed: false, bestWpm: 25, bestAcc: 80, stars: 0 },
  };
  const b = {
    l2: { passed: true, bestWpm: 22, bestAcc: 95, stars: 2 },
    l3: { passed: false, bestWpm: 10, bestAcc: 70, stars: 0 },
  };

  it("garde les validations, les meilleurs scores et les étoiles", () => {
    expect(mergeProgress(a, b)).toMatchObject({
      l1: { passed: true, bestWpm: 30, bestAcc: 92, stars: 1 },
      l2: { passed: true, bestWpm: 25, bestAcc: 95, stars: 2 },
      l3: { passed: false, bestWpm: 10, bestAcc: 70, stars: 0 },
    });
  });

  it("est commutative et idempotente", () => {
    const merged = mergeProgress(a, b);
    expect(mergeProgress(b, a)).toEqual(merged);
    expect(mergeProgress(merged, b)).toEqual(merged);
  });
});
