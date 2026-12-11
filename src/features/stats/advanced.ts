/**
 * Statistiques avancées (frappe Pro), calculées à partir des données déjà
 * enregistrées et synchronisées : rien de plus à stocker.
 */

import { dayKey, shiftDays } from "../../shared/day";
import { dayMs, type DailyState } from "../goals/daily";
import type { Heatmap } from "../keyboard/heatmap";
import { dayTotals, type RewardsState } from "../rewards/rewards";
import type { RunResult } from "./history";

export interface MonthStats {
  /** `AAAA-MM`. */
  key: string;
  /** « déc. 2026 ». */
  label: string;
  /** Minutes de frappe (leçons, révision, entraînement). */
  minutes: number;
  xp: number;
  /** Parties jouées. */
  plays: number;
  /** Vitesse moyenne de l'entraînement libre, ou `null` sans partie. */
  avgWpm: number | null;
  bestWpm: number | null;
}

const MONTH_LABEL = new Intl.DateTimeFormat("fr-FR", {
  month: "short",
  year: "numeric",
});

/** Les `count` derniers mois, du plus ancien au plus récent. */
export function monthlyStats(
  daily: DailyState,
  rewards: RewardsState,
  runs: readonly RunResult[],
  now: number,
  count = 6,
): MonthStats[] {
  const current = new Date(now);
  const months: MonthStats[] = [];
  const index = new Map<string, MonthStats>();
  for (let i = count - 1; i >= 0; i--) {
    const first = new Date(current.getFullYear(), current.getMonth() - i, 1);
    const key = dayKey(first.getTime()).slice(0, 7);
    const month: MonthStats = {
      key,
      label: MONTH_LABEL.format(first),
      minutes: 0,
      xp: 0,
      plays: 0,
      avgWpm: null,
      bestWpm: null,
    };
    months.push(month);
    index.set(key, month);
  }

  for (const [key, entry] of Object.entries(daily.days)) {
    const month = index.get(key.slice(0, 7));
    if (month) month.minutes += dayMs(entry) / 60_000;
  }
  for (const key of Object.keys(rewards.days)) {
    const month = index.get(key.slice(0, 7));
    if (!month) continue;
    const totals = dayTotals(rewards, key);
    month.xp += totals.xp;
    month.plays += totals.plays;
  }
  const speeds = new Map<string, number[]>();
  for (const run of runs) {
    const key = dayKey(run.date).slice(0, 7);
    if (!index.has(key)) continue;
    const list = speeds.get(key) ?? [];
    list.push(run.wpm);
    speeds.set(key, list);
  }
  for (const month of months) {
    month.minutes = Math.round(month.minutes);
    const list = speeds.get(month.key);
    if (list && list.length > 0) {
      month.avgWpm = Math.round(list.reduce((a, b) => a + b, 0) / list.length);
      month.bestWpm = Math.max(...list);
    }
  }
  return months;
}

export interface KeyRow {
  key: string;
  attempts: number;
  errors: number;
  /** Précision, en pour cent (arrondie). */
  accuracy: number;
}

/** Toutes les touches tapées, de la moins précise à la plus précise. */
export function keyTable(heatmap: Readonly<Heatmap>): KeyRow[] {
  return Object.entries(heatmap)
    .filter(([, stat]) => stat.attempts > 0)
    .map(([key, stat]) => ({
      key,
      attempts: stat.attempts,
      errors: stat.errors,
      accuracy: Math.round(100 - (stat.errors / stat.attempts) * 100),
    }))
    .sort(
      (a, b) =>
        a.accuracy - b.accuracy ||
        b.errors - a.errors ||
        a.key.localeCompare(b.key),
    );
}

export type CalendarDay = "met" | "frozen" | "missed" | "future";

export interface CalendarWeek {
  /** Lundi de la semaine (`AAAA-MM-JJ`). */
  monday: string;
  days: { key: string; state: CalendarDay }[];
}

/** Les `count` dernières semaines (lundi à dimanche) de la série. */
export function streakCalendar(
  daily: DailyState,
  now: number,
  count = 5,
): CalendarWeek[] {
  const today = dayKey(now);
  const sinceMonday = (new Date(now).getDay() + 6) % 7;
  const weeks: CalendarWeek[] = [];
  for (let w = count - 1; w >= 0; w--) {
    const monday = shiftDays(now, -sinceMonday - 7 * w);
    const days = Array.from({ length: 7 }, (_, d) => {
      const key = dayKey(shiftDays(monday, d));
      const entry = daily.days[key];
      const state: CalendarDay =
        key > today
          ? "future"
          : entry?.met
            ? "met"
            : entry?.frozen
              ? "frozen"
              : "missed";
      return { key, state };
    });
    weeks.push({ monday: dayKey(monday), days });
  }
  return weeks;
}

/** Champ CSV : entre guillemets s'il contient un séparateur. */
function field(value: string | number): string {
  const text = String(value);
  return /[;"\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * Historique des parties au format CSV (séparateur « ; », comme l'attend
 * Excel en français).
 */
export function historyCsv(runs: readonly RunResult[]): string {
  const header = [
    "date",
    "mode",
    "durée ou mots",
    "mots par minute",
    "vitesse brute",
    "précision (%)",
    "caractères",
    "erreurs",
  ];
  const rows = runs.map((run) => [
    new Date(run.date).toISOString(),
    run.mode === "time" ? "temps" : "mots",
    run.amount,
    run.wpm,
    run.raw,
    run.accuracy,
    run.chars,
    run.errors,
  ]);
  return [header, ...rows].map((row) => row.map(field).join(";")).join("\n");
}
