import { describe, expect, it } from "vitest";
import { LESSON_CONTENT } from "../lessons/content";
import { findLesson } from "../lessons/catalog";
import {
  EXAM_ACCURACY,
  TRACKS,
  trackCertificate,
  trackLessonState,
  trackOfLesson,
  trackSummary,
} from "./tracks";

describe("parcours métiers", () => {
  it("propose dix parcours qui finissent chacun par un examen", () => {
    expect(TRACKS.map((t) => t.id)).toEqual([
      "secretariat",
      "saisie",
      "code",
      "etudes",
      "client",
      "compta",
      "juridique",
      "medical",
      "redaction",
      "commerce",
    ]);
    // Chaque parcours a 12 leçons : 4, 4 et 3 par étape, puis l'examen.
    for (const track of TRACKS) {
      expect(track.lessons, track.id).toHaveLength(12);
      expect(
        track.stages.map((s) => s.lessons.length),
        track.id,
      ).toEqual([4, 4, 3, 1]);
    }
    for (const track of TRACKS) {
      const last = track.lessons.at(-1);
      expect(last?.kind, track.id).toBe("test");
      expect(last?.minWpm, track.id).toBeGreaterThan(0);
    }
  });

  it("a des identifiants uniques, distincts des leçons de la carte", () => {
    const ids = TRACKS.flatMap((t) => t.lessons.map((l) => l.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      expect(id).toMatch(/^metier-/);
      expect(findLesson(id)).toBeUndefined();
      expect(trackOfLesson(id)?.track.lessons.some((l) => l.id === id)).toBe(
        true,
      );
    }
  });

  it("garde les anciens numéros des quatre premiers parcours", () => {
    for (const id of ["secretariat", "saisie", "code", "etudes"]) {
      const track = TRACKS.find((t) => t.id === id);
      expect(track?.lessons[0]?.id).toBe(`metier-${id}-1`);
      // L'examen garde son numéro d'avant l'ajout des leçons 6 à 12.
      expect(track?.lessons.at(-1)?.id).toBe(`metier-${id}-5`);
      expect(track?.lessons.map((l) => l.id).sort()).toEqual(
        Array.from(
          { length: 12 },
          (_, i) => `metier-${id}-${String(i + 1)}`,
        ).sort(),
      );
    }
  });

  it("a du contenu pour chaque leçon", () => {
    for (const lesson of TRACKS.flatMap((t) => t.lessons)) {
      expect(lesson.content, lesson.id).toBeDefined();
      const content = lesson.content ? LESSON_CONTENT[lesson.content] : {};
      const size = (content.list?.length ?? 0) + (content.texts?.length ?? 0);
      expect(size, lesson.id).toBeGreaterThanOrEqual(content.list ? 12 : 4);
    }
  });

  it("offre la première leçon, puis demande frappe Pro", () => {
    const track = TRACKS[0];
    if (!track) throw new Error("parcours manquant");
    expect(trackLessonState(track, 0, {}, false)).toBe("open");
    expect(trackLessonState(track, 1, {}, false)).toBe("pro");
    expect(trackLessonState(track, 1, {}, true)).toBe("locked");
    const first = track.lessons[0]?.id ?? "";
    const progress = {
      [first]: { passed: true, bestWpm: 30, bestAcc: 97, stars: 2 },
    };
    expect(trackLessonState(track, 0, progress, false)).toBe("done");
    expect(trackLessonState(track, 1, progress, true)).toBe("open");
    expect(trackSummary(track, progress)).toMatchObject({
      passed: 1,
      stars: 2,
      certified: false,
    });
  });

  it("range les leçons en étapes, puis l'examen", () => {
    for (const track of TRACKS) {
      const ids = track.stages.map((s) => s.id);
      expect(ids.at(-1), track.id).toBe("exam");
      expect(ids.slice(0, -1), track.id).toEqual([...ids.slice(0, -1)].sort());
      expect(
        track.stages.flatMap((s) => s.lessons),
        track.id,
      ).toEqual(track.lessons);
      const exam = track.lessons.at(-1);
      expect(exam?.minAccuracy, track.id).toBe(EXAM_ACCURACY);
    }
  });

  it("donne un certificat avec les résultats datés de l'examen", () => {
    const track = TRACKS[0];
    const exam = track?.lessons.at(-1);
    if (!track || !exam) throw new Error("parcours manquant");
    expect(trackCertificate(track, {})).toBeNull();
    const record = { wpm: 31, accuracy: 96, date: 1000 };
    const progress = {
      [exam.id]: { passed: true, bestWpm: 31, bestAcc: 96, stars: 2, record },
    };
    expect(trackCertificate(track, progress)).toEqual(record);
  });
});
