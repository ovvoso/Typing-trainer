import { useEffect, useMemo } from "react";
import { hrefFor, navigate } from "../../app/routes";
import type { Heatmap } from "../keyboard/heatmap";
import { findWeakKeys } from "../review/review";
import { wordsToReview } from "../review/missedWords";
import { ReviewCard } from "../review/ReviewCard";
import { NotFoundPage } from "../errors/NotFoundPage";
import { useLayout } from "../keyboard/LayoutContext";
import { useUserData } from "../sync/userData";
import { chaptersFor, findLesson, LEGEND_PREFIX, lessonIndex } from "./catalog";
import { legendId, legendLesson } from "./legend";
import { LegendPlayer } from "./LegendPlayer";
import { HandsGuide } from "../hands/HandsGuide";
import { LessonMap } from "./LessonMap";
import { LessonPlayer } from "./LessonPlayer";
import { isUnlocked, type LessonProgress } from "./progress";

interface Props {
  progress: LessonProgress;
  /**
   * Identifiant de l'adresse : leçon (`#/lecons/<id>`) ou défi légendaire
   * (`#/lecons/legende-<chapitre>`), vérifié ici.
   */
  lessonId: string | null;
  heatmap: Heatmap;
  /** Abonné frappe Pro (révision ciblée, défis légendaires). */
  pro: boolean;
  onType: (correct: boolean) => void;
  onPlayed: (now: number) => void;
}

/** Onglet Leçons : la carte du parcours, ou la leçon ouverte. */
export function LessonsPage({
  progress,
  lessonId,
  heatmap,
  pro,
  onType,
  onPlayed,
}: Props) {
  const layout = useLayout().id;
  const chapters = chaptersFor(layout);
  const legend = lessonId?.startsWith(LEGEND_PREFIX)
    ? lessonId.slice(LEGEND_PREFIX.length)
    : null;
  // Leçon de l'adresse : `undefined` si elle n'existe pas.
  const found =
    lessonId === null || legend !== null ? null : findLesson(lessonId, layout);
  // Ouverte seulement si elle est débloquée.
  const lesson =
    found && isUnlocked(lessonIndex(found), progress) ? found : null;
  const locked = found != null && lesson === null;
  // Leçon verrouillée : retour à la carte.
  useEffect(() => {
    if (locked) navigate(hrefFor("lessons"), true);
  }, [locked]);
  const weak = useMemo(() => findWeakKeys(heatmap), [heatmap]);
  const { words } = useUserData();
  const missed = useMemo(() => wordsToReview(words).length, [words]);
  if (found === undefined) return <NotFoundPage />;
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
  if (lesson?.kind === "guide") {
    return <HandsGuide key={lesson.id} lesson={lesson} />;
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
