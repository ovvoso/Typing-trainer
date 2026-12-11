import { findLesson, lessons, starsFor, passes, type Lesson } from "./catalog";
import {
  createCollection,
  isFiniteNumber,
  isRecord,
} from "../../shared/storage";

export interface LessonStat {
  passed: boolean;
  bestWpm: number;
  bestAcc: number;
  /** Meilleur nombre d'étoiles obtenu en une partie (0 à 3). */
  stars: number;
  /**
   * Défi légendaire du chapitre réussi (frappe Pro). Porté par la dernière
   * leçon du chapitre.
   */
  legend?: boolean;
}
export type LessonProgress = Record<string, LessonStat>;

function isLessonStat(value: unknown): value is LessonStat {
  return (
    isRecord(value) &&
    typeof value.passed === "boolean" &&
    isFiniteNumber(value.bestWpm) &&
    isFiniteNumber(value.bestAcc) &&
    isFiniteNumber(value.stars) &&
    (value.legend === undefined || typeof value.legend === "boolean")
  );
}

/** Version 1 : pas d'étoiles. On les déduit des meilleurs scores. */
function migrateV1(data: unknown): unknown {
  if (!isRecord(data)) return data;
  const out: Record<string, unknown> = {};
  for (const [id, stat] of Object.entries(data)) {
    if (!isRecord(stat)) continue;
    const lesson = findLesson(id);
    const wpm = isFiniteNumber(stat.bestWpm) ? stat.bestWpm : 0;
    const acc = isFiniteNumber(stat.bestAcc) ? stat.bestAcc : 0;
    const stars =
      stat.passed === true
        ? Math.max(1, lesson ? starsFor(lesson, wpm, acc) : 1)
        : 0;
    out[id] = { ...stat, stars };
  }
  return out;
}

export const progressStore = createCollection<LessonProgress>({
  name: "lessons",
  version: 2,
  migrations: { 1: migrateV1 },
  legacyKey: "frappe.lessons.v1",
  defaultValue: () => ({}),
  parse: (data) => {
    if (!isRecord(data)) return null;
    const out: LessonProgress = {};
    for (const [id, stat] of Object.entries(data)) {
      if (isLessonStat(stat)) out[id] = stat;
    }
    return out;
  },
});

export function loadProgress(): LessonProgress {
  return progressStore.load();
}

/**
 * Une leçon est ouverte si c'est la première, si la précédente est validée,
 * ou si elle a déjà été validée (parcours enrichi après coup).
 */
export function isUnlocked(index: number, progress: LessonProgress): boolean {
  if (index <= 0) return true;
  const lesson = lessons[index];
  const previous = lessons[index - 1];
  return (
    (lesson ? progress[lesson.id]?.passed : false) === true ||
    (previous ? (progress[previous.id]?.passed ?? false) : false)
  );
}

/** Première leçon ouverte et pas encore validée (la leçon « en cours »). */
export function currentLesson(progress: LessonProgress): Lesson | null {
  return (
    lessons.find(
      (l, i) => isUnlocked(i, progress) && !progress[l.id]?.passed,
    ) ?? null
  );
}

export interface LessonOutcome {
  passed: boolean;
  stars: number;
  /** Première validation de cette leçon. */
  firstPass: boolean;
}

/** Résultat d'une partie de leçon (validation et étoiles). */
export function lessonOutcome(
  progress: LessonProgress,
  lesson: Lesson,
  wpm: number,
  accuracy: number,
): LessonOutcome {
  const passed = passes(lesson, wpm, accuracy);
  return {
    passed,
    stars: starsFor(lesson, wpm, accuracy),
    firstPass: passed && !progress[lesson.id]?.passed,
  };
}

/** Enregistre une partie : garde les meilleurs scores et étoiles. */
export function saveLessonResult(
  progress: LessonProgress,
  lesson: Lesson,
  wpm: number,
  accuracy: number,
): LessonProgress {
  const cur = progress[lesson.id] ?? {
    passed: false,
    bestWpm: 0,
    bestAcc: 0,
    stars: 0,
  };
  const next: LessonProgress = {
    ...progress,
    [lesson.id]: {
      ...cur,
      passed: cur.passed || passes(lesson, wpm, accuracy),
      bestWpm: Math.max(cur.bestWpm, wpm),
      bestAcc: Math.max(cur.bestAcc, accuracy),
      stars: Math.max(cur.stars, starsFor(lesson, wpm, accuracy)),
    },
  };
  progressStore.save(next);
  return next;
}

export function nextLesson(current: Lesson): Lesson | null {
  const i = lessons.findIndex((l) => l.id === current.id);
  return i >= 0 && i < lessons.length - 1 ? (lessons[i + 1] ?? null) : null;
}

/**
 * Fusion de deux progressions (ex. deux appareils) : une leçon validée le
 * reste, et on garde les meilleurs scores. Commutative et idempotente.
 */
export function mergeProgress(
  a: Readonly<LessonProgress>,
  b: Readonly<LessonProgress>,
): LessonProgress {
  const out: LessonProgress = { ...a };
  for (const [id, stat] of Object.entries(b)) {
    const cur = out[id];
    out[id] = cur
      ? {
          passed: cur.passed || stat.passed,
          bestWpm: Math.max(cur.bestWpm, stat.bestWpm),
          bestAcc: Math.max(cur.bestAcc, stat.bestAcc),
          stars: Math.max(cur.stars, stat.stars),
          ...(cur.legend === true || stat.legend === true
            ? { legend: true }
            : {}),
        }
      : stat;
  }
  return out;
}
