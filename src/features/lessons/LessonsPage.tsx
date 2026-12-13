import { lazy, Suspense, useEffect, useMemo } from "react";
import { hrefFor, navigate } from "../../app/routes";
import type { Heatmap } from "../keyboard/heatmap";
import { findWeakKeys } from "../review/review";
import { wordsToReview } from "../review/missedWords";
import { ReviewCard } from "../review/ReviewCard";
import { HomeworkCard } from "../classes/HomeworkCard";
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
import { TrackPage, TracksCard, TracksHome } from "../tracks/TracksPages";
import {
  CERTIFICATE_SUFFIX,
  findTrack,
  trackHref,
  trackLessonState,
  trackOfLesson,
  TRACKS_HOME,
} from "../tracks/tracks";
import { useT } from "../../shared/i18n";

const TrackCertificate = lazy(() =>
  import("../tracks/TrackCertificate").then((m) => ({
    default: m.TrackCertificate,
  })),
);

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
  /** Nom du compte connecté (certificats de parcours). */
  accountName?: string | null;
  onType: (correct: boolean) => void;
  onPlayed: (now: number) => void;
}

/** Onglet Leçons : la carte du parcours, ou la leçon ouverte. */
export function LessonsPage({
  progress,
  lessonId,
  heatmap,
  pro,
  accountName = null,
  onType,
  onPlayed,
}: Props) {
  const t = useT();
  const layout = useLayout().id;
  // Parcours métiers : liste, parcours, ou une de leurs leçons.
  const trackId = lessonId?.startsWith(`${TRACKS_HOME}-`)
    ? lessonId.slice(TRACKS_HOME.length + 1)
    : null;
  const inTrack = lessonId === null ? undefined : trackOfLesson(lessonId);
  const trackState = inTrack
    ? trackLessonState(inTrack.track, inTrack.index, progress, pro)
    : null;
  const trackBlocked = trackState === "locked" || trackState === "pro";
  // Leçon de parcours fermée : retour au parcours (offre Pro, ordre).
  useEffect(() => {
    if (inTrack && trackBlocked) navigate(trackHref(inTrack.track), true);
  }, [inTrack, trackBlocked]);
  const chapters = chaptersFor(layout);
  const legend = lessonId?.startsWith(LEGEND_PREFIX)
    ? lessonId.slice(LEGEND_PREFIX.length)
    : null;
  // Leçon de l'adresse : `undefined` si elle n'existe pas.
  const special =
    legend !== null ||
    lessonId === TRACKS_HOME ||
    trackId !== null ||
    inTrack !== undefined;
  const found =
    lessonId === null || special ? null : findLesson(lessonId, layout);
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
  if (lessonId === TRACKS_HOME) return <TracksHome progress={progress} />;
  if (trackId?.endsWith(CERTIFICATE_SUFFIX)) {
    const track = findTrack(trackId.slice(0, -CERTIFICATE_SUFFIX.length));
    if (!track) return <NotFoundPage />;
    return (
      <Suspense fallback={null}>
        <TrackCertificate
          track={track}
          progress={progress}
          pro={pro}
          accountName={accountName}
        />
      </Suspense>
    );
  }
  if (trackId !== null) {
    const track = findTrack(trackId);
    if (!track) return <NotFoundPage />;
    return <TrackPage track={track} progress={progress} pro={pro} />;
  }
  if (inTrack) {
    if (trackBlocked) return null;
    const { track, index } = inTrack;
    const lesson = track.lessons[index];
    if (!lesson) return <NotFoundPage />;
    const last = index === track.lessons.length - 1;
    return (
      <LessonPlayer
        key={lesson.id}
        lesson={lesson}
        heatmap={heatmap}
        onType={onType}
        onPlayed={onPlayed}
        place={{
          label: `${t({ fr: "Parcours métier", en: "Career track" })} · ${t(track.title)}`,
          back: trackHref(track),
          next: last ? null : (track.lessons[index + 1] ?? null),
        }}
      />
    );
  }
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
      <HomeworkCard />
      <ReviewCard weak={weak} missed={missed} pro={pro} />
      <TracksCard />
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
