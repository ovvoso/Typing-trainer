import type { Lesson } from "./catalog";

/** Ce qui décide de la validation et des étoiles d'une leçon. */
type Thresholds = Pick<Lesson, "targetWpm" | "minWpm">;

/** Précision minimale pour valider une leçon. */
export const PASS_ACCURACY = 90;

/** La leçon est validée par cette partie. */
export function passes(
  lesson: Thresholds,
  wpm: number,
  accuracy: number,
): boolean {
  return accuracy >= PASS_ACCURACY && wpm >= (lesson.minWpm ?? 0);
}

/**
 * Étoiles obtenues (0 à 3) : 1 pour une leçon validée, 2 en atteignant la
 * vitesse visée avec 95 % de précision, 3 avec 40 % de vitesse en plus et
 * 98 % de précision.
 */
export function starsFor(
  lesson: Thresholds,
  wpm: number,
  accuracy: number,
): number {
  if (!passes(lesson, wpm, accuracy)) return 0;
  if (wpm >= lesson.targetWpm * 1.4 && accuracy >= 98) return 3;
  if (wpm >= lesson.targetWpm && accuracy >= 95) return 2;
  return 1;
}
