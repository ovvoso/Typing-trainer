import { lessons, starsFor, passes, type Lesson } from "./catalog";
import { betterRecord, progressStore, type LessonProgress } from "./store";

export {
  loadProgress,
  mergeProgress,
  progressStore,
  type LessonProgress,
  type LessonStat,
} from "./store";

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
  now: number = Date.now(),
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
      // Résultats datés seulement pour les examens (certificat de parcours).
      ...(lesson.minAccuracy !== undefined && passes(lesson, wpm, accuracy)
        ? {
            record: betterRecord(cur.record, { wpm, accuracy, date: now }) ?? {
              wpm,
              accuracy,
              date: now,
            },
          }
        : {}),
    },
  };
  progressStore.save(next);
  return next;
}

export function nextLesson(current: Lesson): Lesson | null {
  const i = lessons.findIndex((l) => l.id === current.id);
  return i >= 0 && i < lessons.length - 1 ? (lessons[i + 1] ?? null) : null;
}
