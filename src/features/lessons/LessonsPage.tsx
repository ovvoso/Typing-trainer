import { useMemo } from "react";
import { hrefFor, navigate } from "../../app/routes";
import type { Heatmap } from "../keyboard/heatmap";
import { findWeakKeys } from "../review/review";
import { ReviewCard } from "../review/ReviewCard";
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
  const weak = useMemo(() => findWeakKeys(heatmap), [heatmap]);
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
    <>
      <ReviewCard weak={weak} />
      <LessonMap
        progress={progress}
        onStart={(next) => {
          navigate(hrefFor("lessons", next.id));
        }}
      />
    </>
  );
}
