import type { Locale } from "../../shared/i18n";
import type { EngineConfig } from "../typing/useTypingEngine";
import type { Lesson } from "./catalog";
import { LESSON_CONTENT } from "./content";

/**
 * Réglages du moteur de frappe pour une leçon. Les mots suivent la langue
 * de l'interface, sauf pour les leçons de français (accents, contenus).
 */
export function lessonConfig(
  lesson: Lesson,
  locale: Locale = "fr",
): EngineConfig {
  const content = lesson.content ? LESSON_CONTENT[lesson.content] : undefined;
  return {
    mode: "words",
    amount: lesson.length,
    lang: lesson.french ? "fr" : locale,
    punctuation: !!lesson.punctuation,
    accents: true,
    numbers: !!lesson.numbers,
    lesson: {
      keys: lesson.keys,
      newKeys: lesson.newKeys,
      words: lesson.words,
      capitals: lesson.capitals,
      list: content?.list,
      texts: content?.texts,
    },
    focus: null,
    session: lesson.id,
  };
}
