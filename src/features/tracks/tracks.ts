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

export type TrackIcon =
  | "briefcase"
  | "table"
  | "code"
  | "graduation"
  | "headset"
  | "calculator"
  | "scale"
  | "stethoscope"
  | "newspaper"
  | "store";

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
  /**
   * Numéro de la leçon dans son identifiant (`metier-<parcours>-<n>`), s'il
   * diffère de sa place : les leçons ajoutées après coup gardent ainsi les
   * progrès déjà enregistrés sous les anciens numéros.
   */
  n?: number;
}

function track(
  id: string,
  head: Omit<Track, "id" | "lessons" | "stages">,
  steps: readonly Step[],
  exam: Omit<Step, "stage" | "length" | "list"> & { minWpm: number },
): Track {
  // Rangées par étape ; l'ordre d'écriture est gardé dans chaque étape.
  const ordered = [1, 2, 3].flatMap((stage) =>
    steps.filter((step) => step.stage === stage),
  );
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
  const lessons = ordered.map((s, i) => lesson(s, s.n ?? i + 1));
  const final: Lesson = {
    ...lesson(
      { ...exam, length: exam.minWpm * EXAM_MINUTES },
      exam.n ?? steps.length + 1,
    ),
    kind: "test",
    minWpm: exam.minWpm,
    minAccuracy: EXAM_ACCURACY,
  };
  const stages = ([1, 2, 3] as const)
    .map((stage) => ({
      id: stage,
      lessons: lessons.filter((_, i) => ordered[i]?.stage === stage),
    }))
    .filter((stage) => stage.lessons.length > 0);
  return {
    id,
    ...head,
    lessons: [...lessons, final],
    stages: [...stages, { id: "exam", lessons: [final] }],
  };
}

/**
 * Parcours complet de 12 leçons : 4 leçons de vocabulaire (mots tirés d'une
 * liste), 4 de phrases, 3 de vrais documents, puis l'examen. Le contenu de
 * la leçon n est `track-<id>-<n>`, celui de l'examen `track-<id>-exam`.
 */
function careerTrack(
  id: string,
  head: Omit<Track, "id" | "lessons" | "stages">,
  names: readonly [
    Text,
    Text,
    Text,
    Text,
    Text,
    Text,
    Text,
    Text,
    Text,
    Text,
    Text,
  ],
  exam: { name: Text; minWpm: number },
): Track {
  const base = exam.minWpm - 4;
  const steps = names.map((name, i): Step => {
    const stage = i < 4 ? 1 : i < 8 ? 2 : 3;
    return {
      stage,
      name,
      content: `track-${id}-${String(i + 1)}` as ContentId,
      list: stage === 1,
      length: stage === 1 ? 25 : stage === 2 ? 40 : 60,
      targetWpm: base + (stage - 1) * 4,
    };
  });
  return track(id, head, steps, {
    name: exam.name,
    content: `track-${id}-exam` as ContentId,
    targetWpm: exam.minWpm + 6,
    minWpm: exam.minWpm,
  });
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
        n: 1,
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
        n: 2,
      },
      {
        name: { fr: "Courriels professionnels", en: "Business emails" },
        stage: 2,
        content: "track-emails",
        length: 45,
        targetWpm: 28,
        n: 3,
      },
      {
        name: { fr: "Compte rendu de réunion", en: "Meeting minutes" },
        stage: 3,
        content: "track-minutes",
        length: 50,
        targetWpm: 28,
        n: 4,
      },
      {
        name: { fr: "Vocabulaire du bureau", en: "Office vocabulary" },
        stage: 1,
        content: "track-secretariat-6",
        list: true,
        length: 25,
        targetWpm: 22,
        n: 6,
      },
      {
        name: { fr: "Débuts de lettre", en: "Letter openings" },
        stage: 1,
        content: "track-secretariat-7",
        list: true,
        length: 25,
        targetWpm: 22,
        n: 7,
      },
      {
        name: { fr: "Notes de service", en: "Internal memos" },
        stage: 2,
        content: "track-secretariat-8",
        length: 45,
        targetWpm: 28,
        n: 8,
      },
      {
        name: {
          fr: "Convocations et invitations",
          en: "Notices and invitations",
        },
        stage: 2,
        content: "track-secretariat-9",
        length: 45,
        targetWpm: 28,
        n: 9,
      },
      {
        name: { fr: "Messages téléphoniques", en: "Phone messages" },
        stage: 2,
        content: "track-secretariat-10",
        length: 40,
        targetWpm: 28,
        n: 10,
      },
      {
        name: { fr: "Rapport d'activité", en: "Activity report" },
        stage: 3,
        content: "track-secretariat-11",
        length: 55,
        targetWpm: 30,
        n: 11,
      },
      {
        name: { fr: "Lettre de motivation", en: "Cover letter" },
        stage: 3,
        content: "track-secretariat-12",
        length: 55,
        targetWpm: 30,
        n: 12,
      },
    ],
    {
      name: {
        fr: "Examen : lettre administrative",
        en: "Exam: official letter",
      },
      content: "track-letter",
      targetWpm: 30,
      n: 5,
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
        n: 1,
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
        n: 2,
      },
      {
        name: { fr: "Références et codes", en: "References and codes" },
        stage: 2,
        content: "track-codes",
        list: true,
        length: 20,
        targetWpm: 16,
        n: 3,
      },
      {
        name: { fr: "Fiches clients", en: "Customer records" },
        stage: 3,
        content: "track-records",
        length: 40,
        targetWpm: 22,
        n: 4,
      },
      {
        name: { fr: "Grands nombres", en: "Big numbers" },
        stage: 1,
        content: "track-saisie-6",
        list: true,
        length: 25,
        targetWpm: 18,
        n: 6,
      },
      {
        name: { fr: "Noms de famille", en: "Family names" },
        stage: 1,
        content: "track-saisie-7",
        list: true,
        length: 25,
        targetWpm: 20,
        n: 7,
      },
      {
        name: { fr: "Adresses et coordonnées", en: "Addresses and contacts" },
        stage: 2,
        content: "track-saisie-8",
        length: 35,
        targetWpm: 20,
        n: 8,
      },
      {
        name: { fr: "Stocks et inventaire", en: "Stock and inventory" },
        stage: 2,
        content: "track-saisie-9",
        length: 35,
        targetWpm: 20,
        n: 9,
      },
      {
        name: { fr: "Bons de commande", en: "Purchase orders" },
        stage: 2,
        content: "track-saisie-10",
        length: 35,
        targetWpm: 20,
        n: 10,
      },
      {
        name: { fr: "Tableau des ventes", en: "Sales figures" },
        stage: 3,
        content: "track-saisie-11",
        length: 40,
        targetWpm: 22,
        n: 11,
      },
      {
        name: { fr: "Relevé bancaire", en: "Bank statement" },
        stage: 3,
        content: "track-saisie-12",
        length: 40,
        targetWpm: 22,
        n: 12,
      },
    ],
    {
      name: { fr: "Examen : facture", en: "Exam: invoice" },
      content: "track-invoice",
      targetWpm: 25,
      n: 5,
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
        n: 1,
      },
      {
        name: { fr: "JavaScript", en: "JavaScript" },
        stage: 2,
        content: "track-js",
        length: 35,
        targetWpm: 18,
        n: 2,
      },
      {
        name: { fr: "HTML et CSS", en: "HTML and CSS" },
        stage: 2,
        content: "track-web",
        length: 30,
        targetWpm: 18,
        n: 3,
      },
      {
        name: { fr: "Requêtes SQL", en: "SQL queries" },
        stage: 3,
        content: "track-sql",
        length: 35,
        targetWpm: 20,
        n: 4,
      },
      {
        name: { fr: "Mots-clés", en: "Keywords" },
        stage: 1,
        content: "track-code-6",
        list: true,
        length: 25,
        targetWpm: 16,
        n: 6,
      },
      {
        name: { fr: "Noms de variables", en: "Variable names" },
        stage: 1,
        content: "track-code-7",
        list: true,
        length: 20,
        targetWpm: 15,
        n: 7,
      },
      {
        name: { fr: "Opérateurs", en: "Operators" },
        stage: 1,
        content: "track-code-8",
        list: true,
        length: 20,
        targetWpm: 15,
        n: 8,
      },
      {
        name: { fr: "Python", en: "Python" },
        stage: 2,
        content: "track-code-9",
        length: 30,
        targetWpm: 18,
        n: 9,
      },
      {
        name: { fr: "Terminal et Git", en: "Terminal and Git" },
        stage: 2,
        content: "track-code-10",
        length: 30,
        targetWpm: 18,
        n: 10,
      },
      {
        name: { fr: "JSON et API", en: "JSON and APIs" },
        stage: 3,
        content: "track-code-11",
        length: 35,
        targetWpm: 20,
        n: 11,
      },
      {
        name: { fr: "Fonctions complètes", en: "Full functions" },
        stage: 3,
        content: "track-code-12",
        length: 35,
        targetWpm: 20,
        n: 12,
      },
    ],
    {
      name: { fr: "Examen : code", en: "Exam: code" },
      content: "track-code-test",
      targetWpm: 22,
      n: 5,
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
        n: 1,
      },
      {
        name: { fr: "Définitions de cours", en: "Course definitions" },
        stage: 2,
        content: "track-definitions",
        length: 45,
        targetWpm: 28,
        n: 2,
      },
      {
        name: { fr: "Résumés et idées clés", en: "Summaries and key ideas" },
        stage: 2,
        content: "track-summaries",
        length: 45,
        targetWpm: 28,
        n: 3,
      },
      {
        name: { fr: "Références de livres", en: "Book references" },
        stage: 3,
        content: "track-references",
        length: 40,
        targetWpm: 24,
        n: 4,
      },
      {
        name: { fr: "Symboles de notes", en: "Note symbols" },
        stage: 1,
        content: "track-etudes-6",
        list: true,
        length: 20,
        targetWpm: 18,
        n: 6,
      },
      {
        name: { fr: "Mots de liaison", en: "Linking words" },
        stage: 1,
        content: "track-etudes-7",
        list: true,
        length: 25,
        targetWpm: 22,
        n: 7,
      },
      {
        name: { fr: "Vocabulaire scientifique", en: "Science vocabulary" },
        stage: 1,
        content: "track-etudes-8",
        list: true,
        length: 25,
        targetWpm: 22,
        n: 8,
      },
      {
        name: { fr: "Notes en cours", en: "Notes in class" },
        stage: 2,
        content: "track-etudes-9",
        length: 45,
        targetWpm: 28,
        n: 9,
      },
      {
        name: {
          fr: "Formules de maths et physique",
          en: "Maths and physics formulas",
        },
        stage: 2,
        content: "track-etudes-10",
        length: 40,
        targetWpm: 24,
        n: 10,
      },
      {
        name: { fr: "Plan de dissertation", en: "Essay outline" },
        stage: 3,
        content: "track-etudes-11",
        length: 50,
        targetWpm: 28,
        n: 11,
      },
      {
        name: { fr: "Fiche de révision", en: "Revision sheet" },
        stage: 3,
        content: "track-etudes-12",
        length: 50,
        targetWpm: 28,
        n: 12,
      },
    ],
    {
      name: { fr: "Examen : prise de notes", en: "Exam: note-taking" },
      content: "track-notes",
      targetWpm: 32,
      n: 5,
      minWpm: 25,
    },
  ),
  careerTrack(
    "client",
    {
      title: {
        fr: "Service client et messagerie",
        en: "Customer service and messaging",
      },
      pitch: {
        fr: "Réponses polies, chat, courriels et réclamations : rapide, clair et toujours aimable.",
        en: "Polite replies, chat, emails and complaints: fast, clear and always friendly (in French).",
      },
      icon: "headset",
      color: "teal",
    },
    [
      { fr: "Mots du service client", en: "Customer service words" },
      { fr: "Formules d'accueil", en: "Greetings" },
      { fr: "Réclamations et retours", en: "Complaints and returns" },
      { fr: "Numéros et références", en: "Numbers and references" },
      { fr: "Premières réponses", en: "First replies" },
      { fr: "Messages aux clients", en: "Messages to customers" },
      { fr: "Excuses et solutions", en: "Apologies and solutions" },
      { fr: "Assistance technique", en: "Technical support" },
      { fr: "Réponse à une réclamation", en: "Answer to a complaint" },
      { fr: "Conversation en direct", en: "Live chat" },
      { fr: "Fiche d'appel", en: "Call report" },
    ],
    {
      name: {
        fr: "Examen : réponse à un client",
        en: "Exam: reply to a customer",
      },
      minWpm: 26,
    },
  ),
  careerTrack(
    "compta",
    {
      title: { fr: "Comptabilité et gestion", en: "Accounting and management" },
      pitch: {
        fr: "Écritures, montants, TVA, budgets et bilans, sans une erreur de chiffre.",
        en: "Entries, amounts, VAT, budgets and balance sheets, without a single wrong figure (in French).",
      },
      icon: "calculator",
      color: "green",
    },
    [
      { fr: "Mots de la comptabilité", en: "Accounting words" },
      { fr: "Bilan et trésorerie", en: "Balance sheet and cash" },
      { fr: "Montants et taux", en: "Amounts and rates" },
      { fr: "Plan comptable", en: "Chart of accounts" },
      { fr: "Opérations du jour", en: "Daily transactions" },
      { fr: "TVA, remises et marges", en: "VAT, discounts and margins" },
      { fr: "Écritures au journal", en: "Journal entries" },
      { fr: "Rapprochement bancaire", en: "Bank reconciliation" },
      { fr: "Note de frais", en: "Expense report" },
      { fr: "Budget prévisionnel", en: "Budget forecast" },
      { fr: "Bilan de fin d'année", en: "Year-end balance sheet" },
    ],
    {
      name: { fr: "Examen : rapport de clôture", en: "Exam: closing report" },
      minWpm: 24,
    },
  ),
  careerTrack(
    "juridique",
    {
      title: {
        fr: "Juridique et administratif",
        en: "Legal and administrative",
      },
      pitch: {
        fr: "Contrats, articles, procurations et procès-verbaux, au mot près.",
        en: "Contracts, articles, powers of attorney and minutes, word for word (in French).",
      },
      icon: "scale",
      color: "indigo",
    },
    [
      { fr: "Mots du droit", en: "Legal words" },
      { fr: "Actes et documents", en: "Deeds and documents" },
      { fr: "Les parties", en: "The parties" },
      { fr: "Articles et délais", en: "Articles and deadlines" },
      { fr: "Clauses de contrat", en: "Contract clauses" },
      { fr: "Règlement intérieur", en: "Internal rules" },
      { fr: "Procuration", en: "Power of attorney" },
      { fr: "Mise en demeure", en: "Formal notice" },
      { fr: "Contrat de bail", en: "Lease agreement" },
      { fr: "Procès-verbal d'assemblée", en: "Meeting minutes" },
      { fr: "Attestation de travail", en: "Employment certificate" },
    ],
    {
      name: {
        fr: "Examen : contrat de prestation",
        en: "Exam: service contract",
      },
      minWpm: 26,
    },
  ),
  careerTrack(
    "medical",
    {
      title: {
        fr: "Santé et secrétariat médical",
        en: "Health and medical office",
      },
      pitch: {
        fr: "Rendez-vous, ordonnances, comptes rendus et termes médicaux, avec soin.",
        en: "Appointments, prescriptions, reports and medical terms, with care (in French).",
      },
      icon: "stethoscope",
      color: "red",
    },
    [
      { fr: "Mots du cabinet", en: "Clinic words" },
      { fr: "Spécialités", en: "Specialties" },
      { fr: "Symptômes et maladies", en: "Symptoms and illnesses" },
      { fr: "Doses et mesures", en: "Doses and measures" },
      { fr: "Prise de rendez-vous", en: "Booking appointments" },
      { fr: "Lignes d'ordonnance", en: "Prescription lines" },
      { fr: "Notes de consultation", en: "Consultation notes" },
      { fr: "Analyses et résultats", en: "Tests and results" },
      { fr: "Compte rendu de consultation", en: "Consultation report" },
      { fr: "Ordonnance complète", en: "Full prescription" },
      { fr: "Lettre au confrère", en: "Referral letter" },
    ],
    {
      name: {
        fr: "Examen : compte rendu d'hospitalisation",
        en: "Exam: discharge report",
      },
      minWpm: 24,
    },
  ),
  careerTrack(
    "redaction",
    {
      title: {
        fr: "Journalisme et rédaction web",
        en: "Journalism and web writing",
      },
      pitch: {
        fr: "Titres, articles, interviews et publications pour les réseaux sociaux.",
        en: "Headlines, articles, interviews and social media posts (in French).",
      },
      icon: "newspaper",
      color: "pink",
    },
    [
      { fr: "Mots de la rédaction", en: "Newsroom words" },
      { fr: "Mots-dièse et liens", en: "Hashtags and links" },
      { fr: "Verbes et liaisons", en: "Verbs and linking words" },
      { fr: "Villes et capitales", en: "Cities and capitals" },
      { fr: "Titres d'actualité", en: "News headlines" },
      { fr: "Citer ses sources", en: "Quoting sources" },
      { fr: "Publications sociales", en: "Social media posts" },
      { fr: "Conseils d'écriture", en: "Writing tips" },
      { fr: "Article court", en: "Short article" },
      { fr: "Interview", en: "Interview" },
      { fr: "Article pratique", en: "How-to article" },
    ],
    {
      name: { fr: "Examen : article de presse", en: "Exam: news article" },
      minWpm: 28,
    },
  ),
  careerTrack(
    "commerce",
    {
      title: { fr: "Commerce et vente", en: "Retail and sales" },
      pitch: {
        fr: "Fiches produits, devis, bons de commande et messages qui font vendre.",
        en: "Product sheets, quotes, purchase orders and messages that sell (in French).",
      },
      icon: "store",
      color: "yellow",
    },
    [
      { fr: "Mots de la vente", en: "Sales words" },
      { fr: "Documents commerciaux", en: "Sales documents" },
      { fr: "Prix et quantités", en: "Prices and quantities" },
      { fr: "Qualités d'un produit", en: "Product qualities" },
      { fr: "En boutique", en: "In the shop" },
      { fr: "Fiches produits", en: "Product sheets" },
      { fr: "Messages aux clients", en: "Messages to customers" },
      { fr: "Techniques de vente", en: "Sales techniques" },
      { fr: "Devis", en: "Quote" },
      { fr: "Bon de commande", en: "Purchase order" },
      { fr: "Rapport des ventes", en: "Sales report" },
    ],
    {
      name: { fr: "Examen : offre commerciale", en: "Exam: sales offer" },
      minWpm: 26,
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
    // L'examen réussi suffit : il n'ouvre qu'après toutes les leçons, et un
    // certificat obtenu reste valable quand le parcours gagne des leçons.
    certified: progress[track.lessons.at(-1)?.id ?? ""]?.passed === true,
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
