/**
 * Parcours métiers (frappe Pro) : quelques leçons pour un objectif précis,
 * terminées par un test. La première leçon de chaque parcours est offerte,
 * les suivantes demandent frappe Pro. La progression est enregistrée avec
 * celle des leçons (même identifiant de leçon, mêmes étoiles).
 */

import { hrefFor } from "../../app/routes";
import type { ChapterColor, Lesson } from "../lessons/catalog";
import type { ContentId } from "../lessons/content";
import type { LessonProgress } from "../lessons/store";

/** Préfixe des adresses des parcours (`#/lecons/metiers…`). */
export const TRACKS_PREFIX = "metier";
/** Liste des parcours. */
export const TRACKS_HOME = "metiers";

export type TrackIcon = "briefcase" | "table" | "code" | "graduation";

export interface Track {
  id: string;
  title: string;
  /** Pour qui, en une phrase. */
  pitch: string;
  icon: TrackIcon;
  color: ChapterColor;
  lessons: readonly Lesson[];
}

interface Step {
  name: string;
  content: ContentId;
  /** Mots tirés d'une liste plutôt que des textes recopiés. */
  list?: boolean;
  length: number;
  targetWpm: number;
}

function track(
  id: string,
  head: Omit<Track, "id" | "lessons">,
  steps: readonly Step[],
  test: Step & { minWpm: number },
): Track {
  const lesson = (step: Step, n: number): Lesson => ({
    id: `${TRACKS_PREFIX}-${id}-${String(n)}`,
    name: step.name,
    kind: n > steps.length ? "test" : step.list ? "words" : "speed",
    keys: "",
    newKeys: "",
    words: true,
    length: step.length,
    targetWpm: step.targetWpm,
    content: step.content,
  });
  return {
    id,
    ...head,
    lessons: [
      ...steps.map((s, i) => lesson(s, i + 1)),
      { ...lesson(test, steps.length + 1), minWpm: test.minWpm },
    ],
  };
}

export const TRACKS: readonly Track[] = [
  track(
    "secretariat",
    {
      title: "Secrétariat et courriers",
      pitch:
        "Lettres administratives, courriels et comptes rendus, sans fautes et vite.",
      icon: "briefcase",
      color: "blue",
    },
    [
      {
        name: "Formules de politesse",
        content: "track-politeness",
        length: 40,
        targetWpm: 25,
      },
      {
        name: "Lieux, dates et objets",
        content: "track-headers",
        length: 40,
        targetWpm: 25,
      },
      {
        name: "Courriels professionnels",
        content: "track-emails",
        length: 45,
        targetWpm: 28,
      },
      {
        name: "Compte rendu de réunion",
        content: "track-minutes",
        length: 50,
        targetWpm: 28,
      },
    ],
    {
      name: "Test : lettre administrative",
      content: "track-letter",
      length: 60,
      targetWpm: 30,
      minWpm: 25,
    },
  ),
  track(
    "saisie",
    {
      title: "Saisie de données et chiffres",
      pitch:
        "Montants, dates, références et fiches clients, comme en comptabilité ou à l'accueil.",
      icon: "table",
      color: "green",
    },
    [
      {
        name: "Montants et pourcentages",
        content: "track-amounts",
        list: true,
        length: 25,
        targetWpm: 18,
      },
      {
        name: "Dates, heures et téléphones",
        content: "track-dates",
        length: 35,
        targetWpm: 20,
      },
      {
        name: "Références et codes",
        content: "track-codes",
        list: true,
        length: 20,
        targetWpm: 16,
      },
      {
        name: "Fiches clients",
        content: "track-records",
        length: 40,
        targetWpm: 22,
      },
    ],
    {
      name: "Test : facture",
      content: "track-invoice",
      length: 50,
      targetWpm: 25,
      minWpm: 20,
    },
  ),
  track(
    "code",
    {
      title: "Programmeur",
      pitch:
        "Symboles, JavaScript, HTML, CSS et SQL : les touches que les développeurs tapent toute la journée.",
      icon: "code",
      color: "purple",
    },
    [
      {
        name: "Symboles du code",
        content: "track-symbols",
        list: true,
        length: 25,
        targetWpm: 15,
      },
      {
        name: "JavaScript",
        content: "track-js",
        length: 35,
        targetWpm: 18,
      },
      {
        name: "HTML et CSS",
        content: "track-web",
        length: 30,
        targetWpm: 18,
      },
      {
        name: "Requêtes SQL",
        content: "track-sql",
        length: 35,
        targetWpm: 20,
      },
    ],
    {
      name: "Test : code",
      content: "track-code-test",
      length: 40,
      targetWpm: 22,
      minWpm: 18,
    },
  ),
  track(
    "etudes",
    {
      title: "Études et prise de notes",
      pitch:
        "Abréviations, définitions et résumés de cours pour noter aussi vite que le professeur parle.",
      icon: "graduation",
      color: "orange",
    },
    [
      {
        name: "Abréviations utiles",
        content: "track-abbrev",
        list: true,
        length: 25,
        targetWpm: 20,
      },
      {
        name: "Définitions de cours",
        content: "track-definitions",
        length: 45,
        targetWpm: 28,
      },
      {
        name: "Résumés et idées clés",
        content: "track-summaries",
        length: 45,
        targetWpm: 28,
      },
      {
        name: "Références de livres",
        content: "track-references",
        length: 40,
        targetWpm: 24,
      },
    ],
    {
      name: "Test : prise de notes",
      content: "track-notes",
      length: 60,
      targetWpm: 32,
      minWpm: 25,
    },
  ),
];

/** Adresse de la liste des parcours. */
export const tracksHref = () => hrefFor("lessons", TRACKS_HOME);

/** Adresse d'un parcours. */
export const trackHref = (track: Track) =>
  hrefFor("lessons", `${TRACKS_HOME}-${track.id}`);

export function findTrack(id: string): Track | undefined {
  return TRACKS.find((t) => t.id === id);
}

/** Le parcours et le rang (à partir de 0) d'une leçon de parcours. */
export function trackOfLesson(
  lessonId: string,
): { track: Track; index: number } | undefined {
  for (const t of TRACKS) {
    const index = t.lessons.findIndex((l) => l.id === lessonId);
    if (index >= 0) return { track: t, index };
  }
  return undefined;
}

/** Leçons offertes sans frappe Pro (pour découvrir chaque parcours). */
export const FREE_LESSONS = 1;

export type TrackLessonState = "done" | "open" | "locked" | "pro";

/**
 * État d'une leçon : validée, ouverte, verrouillée (la précédente n'est pas
 * validée) ou réservée à frappe Pro.
 */
export function trackLessonState(
  track: Track,
  index: number,
  progress: LessonProgress,
  pro: boolean,
): TrackLessonState {
  const lesson = track.lessons[index];
  if (!lesson) return "locked";
  if (progress[lesson.id]?.passed) return "done";
  if (index >= FREE_LESSONS && !pro) return "pro";
  const previous = track.lessons[index - 1];
  if (previous && !progress[previous.id]?.passed) return "locked";
  return "open";
}

/** Leçons validées et étoiles gagnées dans un parcours. */
export function trackSummary(track: Track, progress: LessonProgress) {
  let passed = 0;
  let stars = 0;
  for (const lesson of track.lessons) {
    const stat = progress[lesson.id];
    if (stat?.passed) passed += 1;
    stars += stat?.stars ?? 0;
  }
  return {
    passed,
    stars,
    total: track.lessons.length,
    certified: passed === track.lessons.length,
  };
}
