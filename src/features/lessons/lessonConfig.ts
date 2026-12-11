import type { EngineConfig } from "../typing/useTypingEngine";
import type { Lesson } from "./catalog";
import { LESSON_CONTENT } from "./content";

/** Réglages du moteur de frappe pour une leçon. */
export function lessonConfig(lesson: Lesson): EngineConfig {
  const content = lesson.content ? LESSON_CONTENT[lesson.content] : undefined;
  return {
    mode: "words",
    amount: lesson.length,
    lang: "fr",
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
