/**
 * Parcours métiers (frappe Pro) : des leçons pour un objectif précis, en
 * trois étapes (les bases du métier, les phrases, les vrais documents),
 * terminées par un examen qui donne un certificat de parcours. La première leçon de chaque parcours est offerte,
 * les suivantes demandent frappe Pro. La progression est enregistrée avec
 * celle des leçons (même identifiant de leçon, mêmes étoiles).
 */

import { hrefFor, TRACKS_HOME } from "../../app/routes";
import type { Text } from "../../shared/i18n";
import type { ChapterColor, Lesson } from "../lessons/catalog";
import type { ContentId } from "../lessons/content";
import type { LessonProgress, LessonRecord } from "../lessons/store";

/** Préfixe des adresses des parcours (`#/lecons/metiers…`). */
export const TRACKS_PREFIX = "metier";
/** Liste des parcours (`#/lecons/metiers`, voir `routes.ts`). */
export { TRACKS_HOME };

export type TrackIcon = "briefcase" | "table" | "code" | "graduation";

export interface Track {
  id: string;
  title: Text;
  /** Pour qui, en une phrase. */
  pitch: Text;
  icon: TrackIcon;
  color: ChapterColor;
  /** Toutes les leçons dans l'ordre, l'examen en dernier. */
  lessons: readonly Lesson[];
  /** Les mêmes leçons, rangées par étape. */
  stages: readonly TrackStage[];
}

/** Étape d'un parcours : 1 les bases, 2 les phrases, 3 les documents. */
export type StageId = 1 | 2 | 3 | "exam";

export interface TrackStage {
  id: StageId;
  lessons: readonly Lesson[];
}

export const STAGE_TITLES: Readonly<Record<StageId, Text>> = {
  1: { fr: "Étape 1 : les bases du métier", en: "Stage 1: the basics" },
  2: { fr: "Étape 2 : les phrases", en: "Stage 2: sentences" },
  3: { fr: "Étape 3 : les vrais documents", en: "Stage 3: real documents" },
  exam: { fr: "Examen du parcours", en: "Track exam" },
};

/** Précision demandée à l'examen d'un parcours. */
export const EXAM_ACCURACY = 95;
/** Durée visée de l'examen : de quoi taper 3 minutes à la vitesse minimale. */
export const EXAM_MINUTES = 3;

interface Step {
  stage: 1 | 2 | 3;
  name: Text;
  content: ContentId;
  /** Mots tirés d'une liste plutôt que des textes recopiés. */
  list?: boolean;
  length: number;
  targetWpm: number;
}

function track(
  id: string,
  head: Omit<Track, "id" | "lessons" | "stages">,
  steps: readonly Step[],
  exam: Omit<Step, "stage" | "length" | "list"> & { minWpm: number },
): Track {
  const lesson = (step: Omit<Step, "stage">, n: number): Lesson => ({
    id: `${TRACKS_PREFIX}-${id}-${String(n)}`,
    name: step.name,
    kind: step.list ? "words" : "speed",
    keys: "",
    newKeys: "",
    words: true,
    length: step.length,
    targetWpm: step.targetWpm,
    content: step.content,
  });
  const lessons = steps.map((s, i) => lesson(s, i + 1));
  const final: Lesson = {
    ...lesson(
      { ...exam, length: exam.minWpm * EXAM_MINUTES },
      steps.length + 1,
    ),
    kind: "test",
    minWpm: exam.minWpm,
    minAccuracy: EXAM_ACCURACY,
  };
  const stages = ([1, 2, 3] as const)
    .map((stage) => ({
      id: stage,
      lessons: lessons.filter((_, i) => steps[i]?.stage === stage),
    }))
    .filter((stage) => stage.lessons.length > 0);
  return {
    id,
    ...head,
    lessons: [...lessons, final],
    stages: [...stages, { id: "exam", lessons: [final] }],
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
        stage: 1,
        content: "track-politeness",
        length: 40,
        targetWpm: 25,
      },
      {
        name: {
          fr: "Lieux, dates et objets",
          en: "Places, dates and subjects",
        },
        stage: 1,
        content: "track-headers",
        length: 40,
        targetWpm: 25,
      },
      {
        name: { fr: "Courriels professionnels", en: "Business emails" },
        stage: 2,
        content: "track-emails",
        length: 45,
        targetWpm: 28,
      },
      {
        name: { fr: "Compte rendu de réunion", en: "Meeting minutes" },
        stage: 3,
        content: "track-minutes",
        length: 50,
        targetWpm: 28,
      },
    ],
    {
      name: {
        fr: "Examen : lettre administrative",
        en: "Exam: official letter",
      },
      content: "track-letter",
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
        stage: 1,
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
        stage: 1,
        content: "track-dates",
        length: 35,
        targetWpm: 20,
      },
      {
        name: { fr: "Références et codes", en: "References and codes" },
        stage: 2,
        content: "track-codes",
        list: true,
        length: 20,
        targetWpm: 16,
      },
      {
        name: { fr: "Fiches clients", en: "Customer records" },
        stage: 3,
        content: "track-records",
        length: 40,
        targetWpm: 22,
      },
    ],
    {
      name: { fr: "Examen : facture", en: "Exam: invoice" },
      content: "track-invoice",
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
        stage: 1,
        content: "track-symbols",
        list: true,
        length: 25,
        targetWpm: 15,
      },
      {
        name: { fr: "JavaScript", en: "JavaScript" },
        stage: 2,
        content: "track-js",
        length: 35,
        targetWpm: 18,
      },
      {
        name: { fr: "HTML et CSS", en: "HTML and CSS" },
        stage: 2,
        content: "track-web",
        length: 30,
        targetWpm: 18,
      },
      {
        name: { fr: "Requêtes SQL", en: "SQL queries" },
        stage: 3,
        content: "track-sql",
        length: 35,
        targetWpm: 20,
      },
    ],
    {
      name: { fr: "Examen : code", en: "Exam: code" },
      content: "track-code-test",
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
        stage: 1,
        content: "track-abbrev",
        list: true,
        length: 25,
        targetWpm: 20,
      },
      {
        name: { fr: "Définitions de cours", en: "Course definitions" },
        stage: 2,
        content: "track-definitions",
        length: 45,
        targetWpm: 28,
      },
      {
        name: { fr: "Résumés et idées clés", en: "Summaries and key ideas" },
        stage: 2,
        content: "track-summaries",
        length: 45,
        targetWpm: 28,
      },
      {
        name: { fr: "Références de livres", en: "Book references" },
        stage: 3,
        content: "track-references",
        length: 40,
        targetWpm: 24,
      },
    ],
    {
      name: { fr: "Examen : prise de notes", en: "Exam: note-taking" },
      content: "track-notes",
      targetWpm: 32,
      minWpm: 25,
    },
  ),
];

/** Adresse de la liste des parcours. */
export const tracksHref = () => hrefFor("tracks");

/** Fin de l'adresse du certificat d'un parcours. */
export const CERTIFICATE_SUFFIX = "-certificat";

/** Adresse du certificat d'un parcours. */
export const trackCertificateHref = (track: Track) =>
  hrefFor("lessons", `${TRACKS_HOME}-${track.id}${CERTIFICATE_SUFFIX}`);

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

/**
 * Résultats inscrits sur le certificat du parcours : la meilleure partie
 * réussie de l'examen. `null` tant que l'examen n'est pas réussi (ou réussi
 * avant que les résultats soient datés).
 */
export function trackCertificate(
  track: Track,
  progress: LessonProgress,
): LessonRecord | null {
  const exam = track.lessons[track.lessons.length - 1];
  const stat = exam ? progress[exam.id] : undefined;
  return stat?.passed && stat.record ? stat.record : null;
}
