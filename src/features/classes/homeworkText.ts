import type { Text } from "../../shared/i18n";
import { useLayout } from "../keyboard/LayoutContext";
import { findLesson } from "../lessons/catalog";
import type { Assignment } from "./classes";

/** Ce qu'il faut faire, en une phrase. */
export function homeworkGoal(
  assignment: Assignment,
  lessonName: (id: string) => Text | null,
): Text {
  if (assignment.kind === "lesson") {
    const name = lessonName(assignment.lessonId ?? "");
    return name
      ? {
          fr: `Réussir la leçon « ${name.fr} »`,
          en: `Pass the lesson “${name.en}”`,
        }
      : { fr: "Réussir une leçon", en: "Pass a lesson" };
  }
  const wpm = String(assignment.targetWpm ?? 0);
  const accuracy = String(assignment.targetAccuracy ?? 0);
  return {
    fr: `Une partie à ${wpm} mpm avec ${accuracy} % de précision`,
    en: `One game at ${wpm} wpm with ${accuracy}% accuracy`,
  };
}

/** Nom d'une leçon, d'après la disposition du clavier de l'utilisateur. */
export function useLessonName(): (id: string) => Text | null {
  const layout = useLayout().id;
  return (id) => findLesson(id, layout)?.name ?? null;
}
