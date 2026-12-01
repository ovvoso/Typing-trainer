import { hrefFor, navigate } from "../../app/routes";
import type { Heatmap } from "../keyboard/heatmap";
import type { Lesson } from "./catalog";
import { LessonMap } from "./LessonMap";
import { LessonPlayer } from "./LessonPlayer";
import type { LessonProgress } from "./progress";

interface Props {
  progress: LessonProgress;
  /** Leçon ouverte (adresse `#/lecons/<id>`), déjà vérifiée débloquée. */
  lesson: Lesson | null;
  heatmap: Heatmap;
  onType: (correct: boolean) => void;
  onPlayed: (now: number) => void;
}

/** Onglet Leçons : la carte du parcours, ou la leçon ouverte. */
export function LessonsPage({
  progress,
  lesson,
  heatmap,
  onType,
  onPlayed,
}: Props) {
  if (lesson) {
    return (
      <LessonPlayer
        key={lesson.id}
        lesson={lesson}
        heatmap={heatmap}
        onType={onType}
        onPlayed={onPlayed}
      />
    );
  }
  return (
    <LessonMap
      progress={progress}
      onStart={(next) => {
        navigate(hrefFor("lessons", next.id));
      }}
    />
  );
}
