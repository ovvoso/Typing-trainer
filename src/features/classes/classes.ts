/**
 * Plan Classe : un formateur crée une classe, ses élèves la rejoignent avec
 * un code, et leurs chiffres lui remontent (voir
 * supabase/migrations/…_classes.sql). Ce module est pur : chiffres envoyés,
 * lecture des lignes du serveur, tri, export.
 */

import type { Locale } from "../../shared/i18n";
import { dayKey, shiftDays } from "../../shared/day";
import { isFiniteNumber, isRecord } from "../../shared/storage";
import { dayMs, summarize } from "../goals/daily";
import { heatmapTotals, weakKeys } from "../keyboard/heatmap";
import { totalXp } from "../rewards/rewards";
import { bestWpm } from "../stats/history";
import type { UserData } from "../sync/userData";

/** Code d'invitation : 8 caractères sans ambiguïté (pas de 0/O ni 1/I). */
export const CODE_LENGTH = 8;
const CODE = /^[2-9A-HJ-NP-Z]{8}$/;

/** Code saisi, nettoyé : majuscules, sans espaces ni tirets. */
export function normalizeCode(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function isClassCode(value: string): boolean {
  return CODE.test(value);
}

/** « ABCD-EFGH » : plus facile à lire au tableau ou à dicter. */
export function formatCode(code: string): string {
  return code.length === CODE_LENGTH
    ? `${code.slice(0, 4)}-${code.slice(4)}`
    : code;
}

/** Préfixe des adresses du Plan Classe (`#/classes/…`). */
export const JOIN_SEGMENT = "rejoindre";

/** Lien d'invitation, à partager aux élèves. */
export function joinLink(origin: string, code: string): string {
  return `${origin}/#/classes/${JOIN_SEGMENT}/${code}`;
}

/** Chiffres d'un élève, tels qu'il les envoie à ses classes. */
export interface StudentStats {
  xp: number;
  streak: number;
  bestWpm: number;
  /** Moyenne des 10 dernières parties. */
  recentWpm: number;
  /** Précision moyenne des 10 dernières parties (%). */
  accuracy: number;
  lessonsPassed: number;
  stars: number;
  /** Temps de frappe des 7 derniers jours. */
  weekMinutes: number;
  lastPlayedAt: number | null;
  /** Touches où l'élève se trompe le plus, de la pire à la moins mauvaise. */
  weakKeys: string[];
}

/** Ce que l'élève envoie en plus : sa journée, pour l'historique. */
export interface StudentDay {
  /** Date locale `AAAA-MM-JJ`. */
  day: string;
  minutes: number;
}

/** Touches difficiles envoyées au formateur. */
export const WEAK_KEYS_SENT = 5;

/** Parties prises pour la vitesse et la précision récentes. */
const RECENT_RUNS = 10;

export function studentStats(
  data: Pick<UserData, "history" | "lessons" | "daily" | "rewards" | "heatmap">,
  now: number,
): StudentStats & StudentDay {
  const runs = data.history.runs;
  const recent = runs.slice(-RECENT_RUNS);
  const average = (values: readonly number[]) =>
    values.length === 0
      ? 0
      : Math.round(values.reduce((a, b) => a + b, 0) / values.length);
  const lessons = Object.values(data.lessons);
  let weekMs = 0;
  for (let i = 0; i < 7; i++) {
    weekMs += dayMs(data.daily.days[dayKey(shiftDays(now, -i))]);
  }
  const last = runs.at(-1);
  return {
    xp: totalXp(data.rewards),
    streak: summarize(data.daily, now).streak,
    bestWpm: Math.round(
      Math.max(bestWpm(runs), ...lessons.map((l) => l.bestWpm), 0),
    ),
    recentWpm: average(recent.map((r) => r.wpm)),
    accuracy: average(recent.map((r) => r.accuracy)),
    lessonsPassed: lessons.filter((l) => l.passed).length,
    stars: lessons.reduce((sum, l) => sum + l.stars, 0),
    weekMinutes: Math.round(weekMs / 60_000),
    lastPlayedAt: last ? last.date : null,
    weakKeys: Object.keys(
      weakKeys(heatmapTotals(data.heatmap), WEAK_KEYS_SENT),
    ),
    day: dayKey(now),
    minutes: Math.round(dayMs(data.daily.days[dayKey(now)]) / 60_000),
  };
}

/** Une classe, vue du formateur ou d'un élève. */
export interface SchoolClass {
  id: string;
  name: string;
  ownerName: string;
  code: string;
  ownerId: string;
  createdAt: number;
}

export interface ClassMember extends StudentStats {
  userId: string;
  name: string;
  avatarUrl: string | null;
  joinedAt: number;
}

function time(value: unknown): number | null {
  if (typeof value !== "string") return null;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? null : parsed;
}

export function parseClass(row: unknown): SchoolClass | null {
  if (
    !isRecord(row) ||
    typeof row.id !== "string" ||
    typeof row.name !== "string" ||
    typeof row.owner_name !== "string" ||
    typeof row.code !== "string" ||
    typeof row.owner_id !== "string"
  ) {
    return null;
  }
  return {
    id: row.id,
    name: row.name,
    ownerName: row.owner_name,
    code: row.code,
    ownerId: row.owner_id,
    createdAt: time(row.created_at) ?? 0,
  };
}

export function parseMember(row: unknown): ClassMember | null {
  if (
    !isRecord(row) ||
    typeof row.user_id !== "string" ||
    typeof row.name !== "string"
  ) {
    return null;
  }
  const n = (value: unknown) => (isFiniteNumber(value) ? value : 0);
  return {
    userId: row.user_id,
    name: row.name,
    avatarUrl: typeof row.avatar_url === "string" ? row.avatar_url : null,
    joinedAt: time(row.joined_at) ?? 0,
    xp: n(row.xp),
    streak: n(row.streak),
    bestWpm: n(row.best_wpm),
    recentWpm: n(row.recent_wpm),
    accuracy: n(row.accuracy),
    lessonsPassed: n(row.lessons_passed),
    stars: n(row.stars),
    weekMinutes: n(row.week_minutes),
    lastPlayedAt: time(row.last_played_at),
    weakKeys: Array.isArray(row.weak_keys)
      ? row.weak_keys.filter((k): k is string => typeof k === "string")
      : [],
  };
}

/** Une journée de l'élève, vue par son formateur. */
export interface DayProgress {
  /** Date `AAAA-MM-JJ`. */
  day: string;
  recentWpm: number;
  accuracy: number;
  minutes: number;
  lessonsPassed: number;
  xp: number;
}

export function parseDay(row: unknown): DayProgress | null {
  if (
    !isRecord(row) ||
    typeof row.day !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(row.day)
  ) {
    return null;
  }
  const n = (value: unknown) => (isFiniteNumber(value) ? value : 0);
  return {
    day: row.day,
    recentWpm: n(row.recent_wpm),
    accuracy: n(row.accuracy),
    minutes: n(row.minutes),
    lessonsPassed: n(row.lessons_passed),
    xp: n(row.xp),
  };
}

/**
 * Les `count` derniers jours jusqu'à `now`, du plus ancien au plus récent :
 * un jour sans partie vaut `null` (trou dans la courbe, barre vide).
 */
export function lastDays(
  progress: readonly DayProgress[],
  count: number,
  now: number,
): { day: string; value: DayProgress | null }[] {
  const byDay = new Map(progress.map((p) => [p.day, p]));
  return Array.from({ length: count }, (_, i) => {
    const day = dayKey(shiftDays(now, i - count + 1));
    return { day, value: byDay.get(day) ?? null };
  });
}

/** Colonnes du tableau du formateur, triables. */
export type SortKey =
  | "name"
  | "xp"
  | "recentWpm"
  | "accuracy"
  | "lessonsPassed"
  | "weekMinutes"
  | "lastPlayedAt";

/** Tri du tableau : nom par ordre alphabétique, chiffres du plus grand. */
export function sortMembers(
  members: readonly ClassMember[],
  key: SortKey,
  locale: Locale,
): ClassMember[] {
  const byName = (a: ClassMember, b: ClassMember) =>
    a.name.localeCompare(b.name, locale, { sensitivity: "base" });
  return [...members].sort((a, b) => {
    if (key === "name") return byName(a, b);
    const diff = (b[key] ?? 0) - (a[key] ?? 0);
    return diff !== 0 ? diff : byName(a, b);
  });
}

/** Élève inactif depuis au moins une semaine (ou qui n'a jamais joué). */
export function isInactive(member: ClassMember, now: number): boolean {
  return (
    member.lastPlayedAt === null ||
    now - member.lastPlayedAt >= 7 * 24 * 60 * 60 * 1000
  );
}

/** Moyennes de la classe, pour l'en-tête du tableau. */
export function classSummary(members: readonly ClassMember[], now: number) {
  const playing = members.filter((m) => m.recentWpm > 0);
  const avg = (values: readonly number[]) =>
    values.length === 0
      ? 0
      : Math.round(values.reduce((a, b) => a + b, 0) / values.length);
  return {
    students: members.length,
    active: members.filter((m) => !isInactive(m, now)).length,
    recentWpm: avg(playing.map((m) => m.recentWpm)),
    accuracy: avg(playing.map((m) => m.accuracy)),
    weekMinutes: avg(members.map((m) => m.weekMinutes)),
  };
}

function csvField(raw: string, separator: string): string {
  // Nom choisi par l'élève : un tableur ne doit pas le lire comme une formule.
  const value = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return /["\n\r]/.test(value) || value.includes(separator)
    ? `"${value.replace(/"/g, '""')}"`
    : value;
}

/**
 * Tableau des élèves pour un tableur : point-virgule en français (Excel
 * en français l'attend), virgule en anglais.
 */
export function membersCsv(
  members: readonly ClassMember[],
  locale: Locale,
): string {
  const separator = locale === "fr" ? ";" : ",";
  const header =
    locale === "fr"
      ? [
          "Élève",
          "XP",
          "Série (jours)",
          "Vitesse récente (mpm)",
          "Record (mpm)",
          "Précision (%)",
          "Leçons validées",
          "Étoiles",
          "Minutes (7 jours)",
          "Dernière partie",
          "Touches difficiles",
        ]
      : [
          "Student",
          "XP",
          "Streak (days)",
          "Recent speed (wpm)",
          "Best (wpm)",
          "Accuracy (%)",
          "Lessons passed",
          "Stars",
          "Minutes (7 days)",
          "Last played",
          "Difficult keys",
        ];
  const rows = members.map((m) => [
    m.name,
    String(m.xp),
    String(m.streak),
    String(m.recentWpm),
    String(m.bestWpm),
    String(m.accuracy),
    String(m.lessonsPassed),
    String(m.stars),
    String(m.weekMinutes),
    m.lastPlayedAt === null
      ? ""
      : new Date(m.lastPlayedAt).toISOString().slice(0, 10),
    m.weakKeys.join(" "),
  ]);
  return [header, ...rows]
    .map((row) => row.map((f) => csvField(f, separator)).join(separator))
    .join("\r\n");
}

/** Devoir donné à toute une classe. */
export interface Assignment {
  id: string;
  classId: string;
  /** `lesson` : réussir une leçon ; `speed` : une partie à X mpm et Y %. */
  kind: "lesson" | "speed";
  lessonId: string | null;
  targetWpm: number | null;
  targetAccuracy: number | null;
  /** Date limite `AAAA-MM-JJ`, ou `null`. */
  dueOn: string | null;
  createdAt: number;
}

/** Un élève a fait un devoir. */
export interface AssignmentDone {
  assignmentId: string;
  userId: string;
  doneAt: number;
  wpm: number;
  accuracy: number;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function parseAssignment(row: unknown): Assignment | null {
  if (
    !isRecord(row) ||
    typeof row.id !== "string" ||
    typeof row.class_id !== "string" ||
    (row.kind !== "lesson" && row.kind !== "speed")
  ) {
    return null;
  }
  const lessonId = typeof row.lesson_id === "string" ? row.lesson_id : null;
  const targetWpm = isFiniteNumber(row.target_wpm) ? row.target_wpm : null;
  const targetAccuracy = isFiniteNumber(row.target_accuracy)
    ? row.target_accuracy
    : null;
  if (row.kind === "lesson" && lessonId === null) return null;
  if (row.kind === "speed" && (targetWpm === null || targetAccuracy === null)) {
    return null;
  }
  return {
    id: row.id,
    classId: row.class_id,
    kind: row.kind,
    lessonId,
    targetWpm,
    targetAccuracy,
    dueOn:
      typeof row.due_on === "string" && DATE.test(row.due_on)
        ? row.due_on
        : null,
    createdAt: time(row.created_at) ?? 0,
  };
}

export function parseDone(row: unknown): AssignmentDone | null {
  if (
    !isRecord(row) ||
    typeof row.assignment_id !== "string" ||
    typeof row.user_id !== "string"
  ) {
    return null;
  }
  return {
    assignmentId: row.assignment_id,
    userId: row.user_id,
    doneAt: time(row.done_at) ?? 0,
    wpm: isFiniteNumber(row.wpm) ? row.wpm : 0,
    accuracy: isFiniteNumber(row.accuracy) ? row.accuracy : 0,
  };
}

/**
 * Le devoir est-il fait, d'après les données de l'élève ? Leçon : réussie
 * (même avant le devoir). Vitesse : une partie depuis le devoir qui atteint
 * les deux objectifs. Renvoie la partie qui le prouve, ou `null`.
 */
export function completion(
  assignment: Assignment,
  data: Pick<UserData, "history" | "lessons">,
): { wpm: number; accuracy: number } | null {
  if (assignment.kind === "lesson") {
    const stat =
      assignment.lessonId === null
        ? undefined
        : data.lessons[assignment.lessonId];
    return stat?.passed
      ? { wpm: Math.round(stat.bestWpm), accuracy: Math.round(stat.bestAcc) }
      : null;
  }
  const wpm = assignment.targetWpm ?? Infinity;
  const accuracy = assignment.targetAccuracy ?? Infinity;
  const run = data.history.runs.find(
    (r) =>
      r.date >= assignment.createdAt &&
      Math.round(r.wpm) >= wpm &&
      Math.round(r.accuracy) >= accuracy,
  );
  return run
    ? { wpm: Math.round(run.wpm), accuracy: Math.round(run.accuracy) }
    : null;
}

/** Devoir en retard : date limite passée (le jour même compte encore). */
export function isOverdue(assignment: Assignment, now: number): boolean {
  return assignment.dueOn !== null && assignment.dueOn < dayKey(now);
}
