import {
  dayTotals,
  questProgress,
  type RewardsState,
} from "../rewards/rewards";
import type { Locale, Text } from "../../shared/i18n";

/**
 * Ligues de la semaine : des groupes de 30 joueurs au plus, classés par l'XP
 * gagnée depuis lundi (UTC). Le serveur (supabase/migrations/…_leagues.sql)
 * forme les groupes et calcule les montées et descentes ; ce module garde les
 * règles d'affichage et l'XP de la semaine.
 */

/** Les 7 premiers montent d'une division. */
export const PROMOTE = 7;
/** Les 5 derniers descendent, dans les groupes de plus de 10 joueurs. */
export const DEMOTE = 5;
const DEMOTE_MIN_SIZE = 11;

export interface Division {
  name: Text;
  /** Couleur de l'écusson (identique dans tous les thèmes). */
  color: string;
}

export const DIVISIONS: readonly Division[] = [
  { name: { fr: "Bronze", en: "Bronze" }, color: "#cd7f32" },
  { name: { fr: "Argent", en: "Silver" }, color: "#9aa8b5" },
  { name: { fr: "Or", en: "Gold" }, color: "#ffc800" },
  { name: { fr: "Saphir", en: "Sapphire" }, color: "#1cb0f6" },
  { name: { fr: "Rubis", en: "Ruby" }, color: "#ff4b4b" },
  { name: { fr: "Émeraude", en: "Emerald" }, color: "#58cc02" },
  { name: { fr: "Diamant", en: "Diamond" }, color: "#ce82ff" },
];

export const TOP_DIVISION = DIVISIONS.length - 1;

export function divisionOf(index: number): Division {
  const clamped = Math.min(Math.max(Math.round(index), 0), TOP_DIVISION);
  return (
    DIVISIONS[clamped] ?? {
      name: { fr: "Bronze", en: "Bronze" },
      color: "#cd7f32",
    }
  );
}

export type Zone = "promote" | "stay" | "demote";

/** Zone d'un rang dans un groupe (1 = premier). */
export function zoneOf(
  rank: number,
  size: number,
  division: number,
  xp: number,
): Zone {
  if (xp > 0 && rank <= PROMOTE && division < TOP_DIVISION) return "promote";
  if (
    division > 0 &&
    (xp === 0 || (size >= DEMOTE_MIN_SIZE && rank > size - DEMOTE))
  ) {
    return "demote";
  }
  return "stay";
}

// ---------------------------------------------------------------------------
// Semaine
// ---------------------------------------------------------------------------

const DAY_MS = 86_400_000;

/** Lundi 0 h (UTC) de la semaine de `now`, en millisecondes. */
export function weekStart(now: number): number {
  const day = Math.floor(now / DAY_MS);
  // 1er janvier 1970 : un jeudi (lundi = 0).
  const weekday = (day + 3) % 7;
  return (day - weekday) * DAY_MS;
}

/** Date `AAAA-MM-JJ` du lundi de la semaine (format du serveur). */
export function weekKey(now: number): string {
  return new Date(weekStart(now)).toISOString().slice(0, 10);
}

/** « 3 jours », « 5 h », « 12 min » : temps avant la fin de la semaine. */
export function timeLeft(now: number, locale: Locale = "fr"): string {
  const left = weekStart(now) + 7 * DAY_MS - now;
  const days = Math.floor(left / DAY_MS);
  const s = days > 1 ? "s" : "";
  if (days >= 1) {
    return locale === "en"
      ? `${String(days)} day${s}`
      : `${String(days)} jour${s}`;
  }
  const hours = Math.floor(left / 3_600_000);
  if (hours >= 1) return `${String(hours)} h`;
  return `${String(Math.max(1, Math.ceil(left / 60_000)))} min`;
}

/**
 * XP de la semaine : parties et quêtes des jours depuis lundi. Les jours
 * sont en heure locale, la semaine en UTC : l'écart ne touche que quelques
 * heures, au plus, en début de semaine.
 */
export function weekXp(state: RewardsState, now: number): number {
  const from = weekKey(now);
  let total = 0;
  for (const key of Object.keys(state.days)) {
    if (key < from) continue;
    total += dayTotals(state, key).xp;
    for (const { quest, done } of questProgress(state, key)) {
      if (done) total += quest.reward;
    }
  }
  return total;
}

// ---------------------------------------------------------------------------
// Membres
// ---------------------------------------------------------------------------

export interface LeagueMember {
  userId: string;
  groupId: string;
  week: string;
  division: number;
  xp: number;
  name: string;
  avatarUrl: string | null;
  previousDivision: number | null;
  previousRank: number | null;
  previousSize: number | null;
}

export type Outcome = "promoted" | "stayed" | "demoted";

/** Résultat de la semaine passée, ou `null` (première semaine). */
export function outcomeOf(member: LeagueMember): Outcome | null {
  if (member.previousDivision === null) return null;
  if (member.division > member.previousDivision) return "promoted";
  if (member.division < member.previousDivision) return "demoted";
  return "stayed";
}

/** Classement : XP décroissante, puis nom (ordre stable). */
export function rankMembers(members: readonly LeagueMember[]): LeagueMember[] {
  return [...members].sort(
    (a, b) => b.xp - a.xp || a.name.localeCompare(b.name, "fr"),
  );
}
