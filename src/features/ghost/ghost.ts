import { createPreference } from "../../shared/storage";
import type { RunResult } from "../stats/history";

/**
 * Course contre son fantôme : le record de l'utilisateur pour le même mode
 * (même durée ou même nombre de mots) avance à vitesse constante à côté de
 * lui, caractère par caractère.
 */

/** Option « fantôme » de l'entraînement libre, mémorisée. */
export const ghostPreference = createPreference(
  "ghost",
  "false",
  (value): value is "true" | "false" => value === "true" || value === "false",
);

export interface Ghost {
  wpm: number;
  /** Date de la partie qui sert de fantôme. */
  date: number;
}

/** Meilleure partie du même mode, ou `null` s'il n'y en a pas encore. */
export function ghostFor(
  runs: readonly RunResult[],
  mode: RunResult["mode"],
  amount: number,
): Ghost | null {
  let best: RunResult | null = null;
  for (const run of runs) {
    if (run.mode !== mode || run.amount !== amount || run.wpm <= 0) continue;
    if (!best || run.wpm > best.wpm) best = run;
  }
  return best ? { wpm: best.wpm, date: best.date } : null;
}

/** Caractères justes du fantôme après `elapsedMs` (5 caractères par mot). */
export function ghostChars(wpm: number, elapsedMs: number): number {
  return (wpm * 5 * Math.max(0, elapsedMs)) / 60_000;
}

/**
 * Longueur de la piste, en caractères : le texte entier en mode mots, ce que
 * le fantôme aura tapé à la fin du temps en mode temps.
 */
export function raceLength(
  mode: RunResult["mode"],
  amount: number,
  ghostWpm: number,
  targetLength: number,
): number {
  return mode === "words" ? targetLength : ghostChars(ghostWpm, amount * 1000);
}

/** Écart final : positif quand le fantôme est battu. */
export function ghostDelta(wpm: number, ghost: Ghost): number {
  return wpm - ghost.wpm;
}
