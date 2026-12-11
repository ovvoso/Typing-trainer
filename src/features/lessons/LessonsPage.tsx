import { useMemo } from "react";
import { hrefFor, navigate } from "../../app/routes";
import type { Heatmap } from "../keyboard/heatmap";
import { findWeakKeys } from "../review/review";
import { wordsToReview } from "../review/missedWords";
import { ReviewCard } from "../review/ReviewCard";
import { useUserData } from "../sync/userData";
import type { Lesson } from "./catalog";
import { LessonMap } from "./LessonMap";
import { LessonPlayer } from "./LessonPlayer";
import type { LessonProgress } from "./progress";

interface Props {
  progress: LessonProgress;
  /** Leçon ouverte (adresse `#/lecons/<id>`), déjà vérifiée débloquée. */
  lesson: Lesson | null;
  heatmap: Heatmap;
  /** Abonné frappe Pro (révision ciblée). */
  pro: boolean;
  onType: (correct: boolean) => void;
  onPlayed: (now: number) => void;
}

/** Onglet Leçons : la carte du parcours, ou la leçon ouverte. */
export function LessonsPage({
  progress,
  lesson,
  heatmap,
  pro,
  onType,
  onPlayed,
}: Props) {
  const weak = useMemo(() => findWeakKeys(heatmap), [heatmap]);
  const { words } = useUserData();
  const missed = useMemo(() => wordsToReview(words).length, [words]);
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
      <ReviewCard weak={weak} missed={missed} pro={pro} />
      <LessonMap
        progress={progress}
        onStart={(next) => {
          navigate(hrefFor("lessons", next.id));
        }}
      />
    </>
  );
}
