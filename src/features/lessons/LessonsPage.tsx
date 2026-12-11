import { useMemo } from "react";
import { hrefFor, navigate } from "../../app/routes";
import type { Heatmap } from "../keyboard/heatmap";
import { findWeakKeys } from "../review/review";
import { wordsToReview } from "../review/missedWords";
import { ReviewCard } from "../review/ReviewCard";
import { NotFoundPage } from "../errors/NotFoundPage";
import { useLayout } from "../keyboard/LayoutContext";
import { useUserData } from "../sync/userData";
import { chaptersFor, type Lesson } from "./catalog";
import { legendId, legendLesson } from "./legend";
import { LegendPlayer } from "./LegendPlayer";
import { LessonMap } from "./LessonMap";
import { LessonPlayer } from "./LessonPlayer";
import type { LessonProgress } from "./progress";

interface Props {
  progress: LessonProgress;
  /** Leçon ouverte (adresse `#/lecons/<id>`), déjà vérifiée débloquée. */
  lesson: Lesson | null;
  /** Défi légendaire ouvert (adresse `#/lecons/legende-<chapitre>`). */
  legend: string | null;
  heatmap: Heatmap;
  /** Abonné frappe Pro (révision ciblée, défis légendaires). */
  pro: boolean;
  onType: (correct: boolean) => void;
  onPlayed: (now: number) => void;
}

/** Onglet Leçons : la carte du parcours, ou la leçon ouverte. */
export function LessonsPage({
  progress,
  lesson,
  legend,
  heatmap,
  pro,
  onType,
  onPlayed,
}: Props) {
  const chapters = chaptersFor(useLayout().id);
  const weak = useMemo(() => findWeakKeys(heatmap), [heatmap]);
  const { words } = useUserData();
  const missed = useMemo(() => wordsToReview(words).length, [words]);
  if (legend !== null) {
    const index = chapters.findIndex((c) => c.id === legend);
    const chapter = chapters[index];
    const played = chapter && legendLesson(chapter);
    if (!chapter || !played) return <NotFoundPage />;
    return (
      <LegendPlayer
        key={legendId(chapter)}
        chapter={chapter}
        lesson={played}
        number={index + 1}
        heatmap={heatmap}
        pro={pro}
        onType={onType}
        onPlayed={onPlayed}
      />
    );
  }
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
        pro={pro}
        onStart={(next) => {
          navigate(hrefFor("lessons", next.id));
        }}
      />
    </>
  );
}
