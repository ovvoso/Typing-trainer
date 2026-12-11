/**
 * Parcours métiers (frappe Pro) : quelques leçons pour un objectif précis,
 * terminées par un test. La première leçon de chaque parcours est offerte,
 * les suivantes demandent frappe Pro. La progression est enregistrée avec
 * celle des leçons (même identifiant de leçon, mêmes étoiles).
 */

import { hrefFor } from "../../app/routes";
import type { Text } from "../../shared/i18n";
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
  title: Text;
  /** Pour qui, en une phrase. */
  pitch: Text;
  icon: TrackIcon;
  color: ChapterColor;
  lessons: readonly Lesson[];
}

interface Step {
  name: Text;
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
      title: { fr: "Secrétariat et courriers", en: "Office work and letters" },
      pitch: {
        fr: "Lettres administratives, courriels et comptes rendus, sans fautes et vite.",
        en: "Official letters, emails and minutes, fast and without mistakes (in French).",
      },
      icon: "briefcase",
      color: "blue",
    },
    [
      {
        name: { fr: "Formules de politesse", en: "Polite phrases" },
        content: "track-politeness",
        length: 40,
        targetWpm: 25,
      },
      {
        name: {
          fr: "Lieux, dates et objets",
          en: "Places, dates and subjects",
        },
        content: "track-headers",
        length: 40,
        targetWpm: 25,
      },
      {
        name: { fr: "Courriels professionnels", en: "Business emails" },
        content: "track-emails",
        length: 45,
        targetWpm: 28,
      },
      {
        name: { fr: "Compte rendu de réunion", en: "Meeting minutes" },
        content: "track-minutes",
        length: 50,
        targetWpm: 28,
      },
    ],
    {
      name: { fr: "Test : lettre administrative", en: "Test: official letter" },
      content: "track-letter",
      length: 60,
      targetWpm: 30,
      minWpm: 25,
    },
  ),
  track(
    "saisie",
    {
      title: {
        fr: "Saisie de données et chiffres",
        en: "Data entry and figures",
      },
      pitch: {
        fr: "Montants, dates, références et fiches clients, comme en comptabilité ou à l'accueil.",
        en: "Amounts, dates, references and customer records, as in accounting or at a front desk.",
      },
      icon: "table",
      color: "green",
    },
    [
      {
        name: { fr: "Montants et pourcentages", en: "Amounts and percentages" },
        content: "track-amounts",
        list: true,
        length: 25,
        targetWpm: 18,
      },
      {
        name: {
          fr: "Dates, heures et téléphones",
          en: "Dates, times and phone numbers",
        },
        content: "track-dates",
        length: 35,
        targetWpm: 20,
      },
      {
        name: { fr: "Références et codes", en: "References and codes" },
        content: "track-codes",
        list: true,
        length: 20,
        targetWpm: 16,
      },
      {
        name: { fr: "Fiches clients", en: "Customer records" },
        content: "track-records",
        length: 40,
        targetWpm: 22,
      },
    ],
    {
      name: { fr: "Test : facture", en: "Test: invoice" },
      content: "track-invoice",
      length: 50,
      targetWpm: 25,
      minWpm: 20,
    },
  ),
  track(
    "code",
    {
      title: { fr: "Programmeur", en: "Programmer" },
      pitch: {
        fr: "Symboles, JavaScript, HTML, CSS et SQL : les touches que les développeurs tapent toute la journée.",
        en: "Symbols, JavaScript, HTML, CSS and SQL: the keys developers type all day long.",
      },
      icon: "code",
      color: "purple",
    },
    [
      {
        name: { fr: "Symboles du code", en: "Code symbols" },
        content: "track-symbols",
        list: true,
        length: 25,
        targetWpm: 15,
      },
      {
        name: { fr: "JavaScript", en: "JavaScript" },
        content: "track-js",
        length: 35,
        targetWpm: 18,
      },
      {
        name: { fr: "HTML et CSS", en: "HTML and CSS" },
        content: "track-web",
        length: 30,
        targetWpm: 18,
      },
      {
        name: { fr: "Requêtes SQL", en: "SQL queries" },
        content: "track-sql",
        length: 35,
        targetWpm: 20,
      },
    ],
    {
      name: { fr: "Test : code", en: "Test: code" },
      content: "track-code-test",
      length: 40,
      targetWpm: 22,
      minWpm: 18,
    },
  ),
  track(
    "etudes",
    {
      title: { fr: "Études et prise de notes", en: "Studies and note-taking" },
      pitch: {
        fr: "Abréviations, définitions et résumés de cours pour noter aussi vite que le professeur parle.",
        en: "Abbreviations, definitions and course summaries to write as fast as the teacher speaks (in French).",
      },
      icon: "graduation",
      color: "orange",
    },
    [
      {
        name: { fr: "Abréviations utiles", en: "Useful abbreviations" },
        content: "track-abbrev",
        list: true,
        length: 25,
        targetWpm: 20,
      },
      {
        name: { fr: "Définitions de cours", en: "Course definitions" },
        content: "track-definitions",
        length: 45,
        targetWpm: 28,
      },
      {
        name: { fr: "Résumés et idées clés", en: "Summaries and key ideas" },
        content: "track-summaries",
        length: 45,
        targetWpm: 28,
      },
      {
        name: { fr: "Références de livres", en: "Book references" },
        content: "track-references",
        length: 40,
        targetWpm: 24,
      },
    ],
    {
      name: { fr: "Test : prise de notes", en: "Test: note-taking" },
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
