/**
 * Touches déjà apprises dans le parcours : la révision et le coach ne
 * proposent que des mots écrits avec elles (pas de « ï » avant le chapitre
 * des accents, pas de majuscules avant le chapitre des phrases).
 */

import type { LayoutId } from "../keyboard/layout";
import type { Lang } from "../typing/generate";
import {
  accentsPreference,
  drillGroups,
  langPreference,
  lessonWordPool,
  wordPool,
} from "../typing/generate";
import { chaptersFor } from "./catalog";
import type { LessonProgress } from "./store";

/** Mots minimum pour une séance variée ; en dessous, des groupes de lettres. */
const MIN_POOL = 30;
const DRILL_POOL = 80;

/**
 * Touches des leçons validées (minuscules), ou `null` si aucune leçon n'est
 * validée : l'utilisateur s'entraîne librement, sans parcours à respecter.
 */
export function learnedKeys(
  progress: Readonly<LessonProgress>,
  layout: LayoutId,
): string | null {
  const keys = new Set<string>();
  for (const chapter of chaptersFor(layout)) {
    for (const lesson of chapter.lessons) {
      if (progress[lesson.id]?.passed !== true) continue;
      for (const char of lesson.keys) keys.add(char.toLowerCase());
    }
  }
  return keys.size === 0 ? null : [...keys].join("");
}

/** Majuscules déjà travaillées dans le parcours. */
export function capitalsLearned(
  progress: Readonly<LessonProgress>,
  layout: LayoutId,
): boolean {
  return chaptersFor(layout).some((chapter) =>
    chapter.lessons.some(
      (l) => l.capitals !== undefined && progress[l.id]?.passed === true,
    ),
  );
}

/** Le mot ne demande que des touches apprises. */
export function usesOnly(
  word: string,
  keys: string | null,
  capitals: boolean,
): boolean {
  if (keys === null) return true;
  return Array.from(word).every((char) => {
    const lower = char.toLowerCase();
    if (lower !== char && !capitals) return false;
    return keys.includes(lower);
  });
}

/**
 * Mots pour la révision et le coach : le dictionnaire limité aux touches
 * apprises, ou des groupes de lettres si elles forment trop peu de mots.
 */
export function learnedPool(
  progress: Readonly<LessonProgress>,
  layout: LayoutId,
  lang: Lang = langPreference.load(),
): { keys: string | null; capitals: boolean; pool: readonly string[] } {
  const keys = learnedKeys(progress, layout);
  const capitals = keys === null || capitalsLearned(progress, layout);
  if (keys === null) {
    return {
      keys,
      capitals,
      pool: wordPool(lang, accentsPreference.load() === "true"),
    };
  }
  const pool = lessonWordPool(keys, lang);
  return {
    keys,
    capitals,
    pool: pool.length >= MIN_POOL ? pool : drillGroups(keys, "", DRILL_POOL),
  };
}
