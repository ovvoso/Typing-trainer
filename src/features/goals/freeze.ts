/**
 * Gel de série (frappe Pro) : un jour manqué par semaine ne casse pas la
 * série. Le gel se pose tout seul, au retour, sur les jours manqués juste
 * avant une série en cours ; il est enregistré dans les jours (synchronisés),
 * pour que tous les appareils voient la même série.
 */

import { dayKey, shiftDays } from "../../shared/day";
import { dailyStore, type DailyState } from "./daily";

/** Jours manqués d'affilée qu'on cherche à couvrir, au plus. */
const MAX_GAP = 7;

/** Lundi de la semaine du jour (clé `AAAA-MM-JJ`). */
export function weekOf(time: number): string {
  const monday = (new Date(time).getDay() + 6) % 7;
  return dayKey(shiftDays(time, -monday));
}

/**
 * Semaines (leur lundi) où un gel a déjà servi. Un jour gelé ici mais joué
 * sur un autre appareil (connu après la synchro) ne compte pas.
 */
function usedWeeks(state: DailyState): Set<string> {
  const weeks = new Set<string>();
  for (const [key, entry] of Object.entries(state.days)) {
    if (entry.frozen && !entry.met) weeks.add(weekOf(timeOf(key)));
  }
  return weeks;
}

/** Midi du jour `AAAA-MM-JJ` (aucun changement d'heure ne décale le jour). */
function timeOf(key: string): number {
  const [y = 0, m = 1, d = 1] = key.split("-").map(Number);
  return new Date(y, m - 1, d, 12).getTime();
}

/** Le gel de la semaine en cours n'a pas encore servi. */
export function freezeReady(state: DailyState, now: number): boolean {
  return !usedWeeks(state).has(weekOf(now));
}

/**
 * Gèle les jours manqués entre hier et la série précédente, si chacun tombe
 * dans une semaine où le gel n'a pas encore servi (une seule fois par
 * semaine). Sinon, rien ne change : la série est perdue. Renvoie `null`
 * quand il n'y a rien à geler.
 */
export function freezeMissedDays(
  state: DailyState,
  now: number,
): DailyState | null {
  const missed: number[] = [];
  let cursor = shiftDays(now, -1);
  for (let i = 0; i < MAX_GAP; i++) {
    const day = state.days[dayKey(cursor)];
    if (day?.met || day?.frozen) break;
    missed.push(cursor);
    cursor = shiftDays(cursor, -1);
  }
  // Rien de manqué, ou pas de série juste avant les jours manqués.
  if (missed.length === 0 || !state.days[dayKey(cursor)]?.met) return null;

  const used = usedWeeks(state);
  for (const time of missed) {
    const week = weekOf(time);
    if (used.has(week)) return null;
    used.add(week);
  }

  const days = { ...state.days };
  for (const time of missed) {
    const key = dayKey(time);
    days[key] = { ms: {}, ...days[key], met: false, frozen: true };
  }
  return { ...state, days };
}

/** Pose les gels nécessaires et les enregistre. */
export function protectStreak(
  state: DailyState,
  now: number,
): DailyState | null {
  const next = freezeMissedDays(state, now);
  if (next) dailyStore.save(next);
  return next;
}
