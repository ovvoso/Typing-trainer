import { lessons, type Lesson } from "./catalog";
import {
  createCollection,
  isFiniteNumber,
  isRecord,
} from "../../shared/storage";

export interface LessonStat {
  passed: boolean;
  bestWpm: number;
  bestAcc: number;
}
export type LessonProgress = Record<string, LessonStat>;

function isLessonStat(value: unknown): value is LessonStat {
  return (
    isRecord(value) &&
    typeof value.passed === "boolean" &&
    isFiniteNumber(value.bestWpm) &&
    isFiniteNumber(value.bestAcc)
  );
}

export const progressStore = createCollection<LessonProgress>({
  name: "lessons",
  version: 1,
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

/** Une leçon est débloquée si c'est la première ou si la précédente est validée. */
export function isUnlocked(index: number, progress: LessonProgress): boolean {
  if (index <= 0) return true;
  const previous = lessons[index - 1];
  return previous ? (progress[previous.id]?.passed ?? false) : false;
}

export function saveLessonResult(
  progress: LessonProgress,
  lessonId: string,
  wpm: number,
  acc: number,
  passed: boolean,
): LessonProgress {
  const cur = progress[lessonId] ?? {
    passed: false,
    bestWpm: 0,
    bestAcc: 0,
  };
  const next: LessonProgress = {
    ...progress,
    [lessonId]: {
      passed: cur.passed || passed,
      bestWpm: Math.max(cur.bestWpm, wpm),
      bestAcc: Math.max(cur.bestAcc, acc),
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
        }
      : stat;
  }
  return out;
}
