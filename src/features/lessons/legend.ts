/**
 * Défis légendaires (frappe Pro) : un chapitre terminé peut être repassé en
 * version légendaire, chronométrée et sans aucune faute. Réussi, il marque
 * le chapitre d'une couronne et donne un badge doré.
 */

import { LEGEND_PREFIX, type Chapter, type Lesson } from "./catalog";
import { progressStore, type LessonProgress } from "./progress";

/** Nombre de mots au plus : sans faute permise, plus serait décourageant. */
export const LEGEND_MAX_WORDS = 40;

/** Identifiant de leçon (adresse) du défi d'un chapitre. */
export function legendId(chapter: Chapter): string {
  return `${LEGEND_PREFIX}${chapter.id}`;
}

/** Leçon qui porte le défi (et son résultat) : la dernière du chapitre. */
export function legendBase(chapter: Chapter): Lesson | undefined {
  return chapter.lessons.at(-1);
}

/** Leçon jouée pendant le défi : la dernière du chapitre, raccourcie. */
export function legendLesson(chapter: Chapter): Lesson | undefined {
  const base = legendBase(chapter);
  return (
    base && {
      ...base,
      id: legendId(chapter),
      name: {
        fr: `${chapter.title.fr} légendaire`,
        en: `Legendary ${chapter.title.en.toLowerCase()}`,
      },
      length: Math.min(base.length, LEGEND_MAX_WORDS),
    }
  );
}

/** Toutes les leçons du chapitre sont validées : le défi est ouvert. */
export function chapterComplete(
  chapter: Chapter,
  progress: LessonProgress,
): boolean {
  return chapter.lessons.every((l) => progress[l.id]?.passed === true);
}

export function isLegend(chapter: Chapter, progress: LessonProgress): boolean {
  const base = legendBase(chapter);
  return base !== undefined && progress[base.id]?.legend === true;
}

/**
 * Temps accordé, en secondes : celui de la vitesse visée de la leçon
 * (2 étoiles), pour un texte de `chars` caractères (5 par mot).
 */
export function legendSeconds(lesson: Lesson, chars: number): number {
  return Math.ceil((chars / 5 / lesson.targetWpm) * 60);
}

/** Enregistre un défi réussi. */
export function saveLegend(
  progress: LessonProgress,
  chapter: Chapter,
): LessonProgress {
  const base = legendBase(chapter);
  const cur = base && progress[base.id];
  if (!base || !cur) return progress;
  const next: LessonProgress = {
    ...progress,
    [base.id]: { ...cur, legend: true },
  };
  progressStore.save(next);
  return next;
}
