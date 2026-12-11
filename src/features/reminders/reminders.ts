import { dayKey, shiftDays } from "../../shared/day";
import { isTime, reminderAt } from "./time";

/**
 * Rappels d'entraînement : une notification par jour, à l'heure choisie, si
 * l'objectif du jour n'est pas encore atteint.
 *
 * Ce module est partagé par la page et le service worker : il ne dépend ni
 * du DOM ni du stockage. La page en tire un « instantané » (réglages et
 * progression du jour), que le service worker relit pour décider seul,
 * même quand l'app est fermée.
 */

/** Étiquette commune : une nouvelle notification remplace l'ancienne. */
export const REMINDER_TAG = "practice-reminder";
/** Page ouverte au clic sur la notification. */
export const REMINDER_URL = "/#/lecons";
// ---------------------------------------------------------------------------
// Instantané
// ---------------------------------------------------------------------------

/**
 * Langue du rappel. Même valeur que `Locale` (shared/i18n), redite ici : le
 * service worker n'a pas accès au DOM dont ce module-là dépend.
 */
export type ReminderLocale = "fr" | "en";

export interface ReminderSnapshot {
  enabled: boolean;
  time: string;
  goalMinutes: number;
  /** Dernier jour où l'objectif a été atteint (`AAAA-MM-JJ`). */
  lastMetDay: string | null;
  /** Série qui se termine à `lastMetDay`. */
  streak: number;
  /** Jour de `practicedMs`. */
  practicedDay: string;
  /** Temps de frappe de `practicedDay`, en millisecondes. */
  practicedMs: number;
  /** Dernier jour où un rappel a été montré (page ou service worker). */
  lastShownDay: string | null;
  /** Langue du rappel (celle de l'app). */
  locale: ReminderLocale;
}

/** Forme minimale des jours de l'objectif quotidien (voir goals/daily.ts). */
interface DayLike {
  met: boolean;
  ms: Readonly<Record<string, number>>;
}

export function snapshotOf(
  settings: { enabled: boolean; time: string },
  daily: {
    goalMinutes: number;
    days: Readonly<Record<string, DayLike>>;
  },
  now: number,
  locale: ReminderLocale = "fr",
): Omit<ReminderSnapshot, "lastShownDay"> {
  const metDays = Object.keys(daily.days)
    .filter((key) => daily.days[key]?.met)
    .sort();
  const lastMetDay = metDays[metDays.length - 1] ?? null;

  let streak = 0;
  if (lastMetDay !== null) {
    // Midi : à l'abri des changements d'heure.
    let cursor = new Date(`${lastMetDay}T12:00:00`).getTime();
    while (daily.days[dayKey(cursor)]?.met) {
      streak++;
      cursor = shiftDays(cursor, -1);
    }
  }

  const practicedDay = dayKey(now);
  let practicedMs = 0;
  for (const ms of Object.values(daily.days[practicedDay]?.ms ?? {})) {
    practicedMs += ms;
  }

  return {
    enabled: settings.enabled,
    time: settings.time,
    goalMinutes: daily.goalMinutes,
    lastMetDay,
    streak,
    practicedDay,
    practicedMs,
    locale,
  };
}

function isDayOrNull(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

/** Valide un instantané relu (stockage partagé avec le service worker). */
export function parseSnapshot(value: unknown): ReminderSnapshot | null {
  if (typeof value !== "object" || value === null) return null;
  const v = value as Record<string, unknown>;
  if (
    typeof v.enabled !== "boolean" ||
    !isTime(v.time) ||
    !isCount(v.goalMinutes) ||
    !isDayOrNull(v.lastMetDay) ||
    !isCount(v.streak) ||
    typeof v.practicedDay !== "string" ||
    !isCount(v.practicedMs) ||
    !isDayOrNull(v.lastShownDay)
  ) {
    return null;
  }
  return {
    enabled: v.enabled,
    time: v.time,
    goalMinutes: v.goalMinutes,
    lastMetDay: v.lastMetDay,
    streak: v.streak,
    practicedDay: v.practicedDay,
    practicedMs: v.practicedMs,
    lastShownDay: v.lastShownDay,
    // Absente des instantanés d'avant la version anglaise.
    locale: v.locale === "en" ? "en" : "fr",
  };
}

// ---------------------------------------------------------------------------
// Décision
// ---------------------------------------------------------------------------

export interface ReminderNotice {
  title: string;
  body: string;
}

/** Texte du rappel, selon la série en cours et le temps restant. */
export function noticeOf(
  snapshot: ReminderSnapshot,
  now: number,
): ReminderNotice {
  const today = dayKey(now);
  const yesterday = dayKey(shiftDays(now, -1));
  const streak = snapshot.lastMetDay === yesterday ? snapshot.streak : 0;
  const done =
    snapshot.practicedDay === today ? snapshot.practicedMs / 60_000 : 0;
  const left = Math.max(1, Math.ceil(snapshot.goalMinutes - done));
  const minutes = `${String(left)} minute${left > 1 ? "s" : ""}`;

  if (snapshot.locale === "en") {
    if (streak > 0) {
      return {
        title: `🔥 Your ${String(streak)}-day streak is on the line`,
        body: `${minutes} more of typing to keep it. Clac is waiting!`,
      };
    }
    return done > 0
      ? {
          title: "Almost there!",
          body: `${minutes} more to reach your daily goal.`,
        }
      : {
          title: "Time to type!",
          body: `${minutes} is all you need for your daily goal.`,
        };
  }
  if (streak > 0) {
    return {
      title: `🔥 Ta série de ${String(streak)} jour${streak > 1 ? "s" : ""} est en jeu`,
      body: `Encore ${minutes} de frappe pour la garder. Clac t'attend !`,
    };
  }
  return done > 0
    ? {
        title: "Tu y es presque !",
        body: `Encore ${minutes} pour atteindre ton objectif du jour.`,
      }
    : {
        title: "C'est l'heure de taper !",
        body: `${minutes} suffisent pour ton objectif du jour.`,
      };
}

/**
 * Rappel à montrer maintenant, ou `null` : rappels actifs, heure passée,
 * objectif du jour pas atteint et pas déjà de rappel aujourd'hui.
 */
export function dueReminder(
  snapshot: ReminderSnapshot | null,
  now: number,
): ReminderNotice | null {
  if (!snapshot?.enabled) return null;
  const today = dayKey(now);
  if (now < reminderAt(snapshot.time, now)) return null;
  if (snapshot.lastMetDay === today || snapshot.lastShownDay === today) {
    return null;
  }
  return noticeOf(snapshot, now);
}
