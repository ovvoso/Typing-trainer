/**
 * Progression des leçons : stockage et fusion entre appareils. Sans le
 * catalogue, pour rester dans le chargement principal sans l'alourdir.
 */

import {
  createCollection,
  isFiniteNumber,
  isRecord,
} from "../../shared/storage";
import { starsFor } from "./scoring";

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

/**
 * Seuils des leçons de la version 1 (`l1` à `l9`, les seules qui existaient),
 * copiés ici pour que la progression ne charge pas tout le catalogue. Un test
 * vérifie qu'ils restent ceux du catalogue.
 */
export const V1_TARGETS: Readonly<Record<string, number>> = {
  l1: 10,
  l2: 11,
  l3: 12,
  l4: 14,
  l5: 17,
  l6: 15,
  l7: 20,
  l8: 20,
  l9: 20,
};

/** Version 1 : pas d'étoiles. On les déduit des meilleurs scores. */
function migrateV1(data: unknown): unknown {
  if (!isRecord(data)) return data;
  const out: Record<string, unknown> = {};
  for (const [id, stat] of Object.entries(data)) {
    if (!isRecord(stat)) continue;
    const targetWpm = V1_TARGETS[id];
    const lesson = targetWpm === undefined ? undefined : { targetWpm };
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
