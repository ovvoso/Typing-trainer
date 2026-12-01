import { addPractice, summarize } from "../goals/daily";
import { recordKeyStats } from "../keyboard/heatmap";
import { userData, type UserData } from "../sync/userData";
import type { EngineState } from "../typing/engine";

/**
 * Enregistre une partie terminée (entraînement ou leçon) : statistiques par
 * touche, temps de pratique du jour, puis les données propres au mode
 * (`extra`, calculé à partir des données à jour).
 *
 * Renvoie la série en cours si cette partie vient d'atteindre l'objectif du
 * jour, sinon `null`.
 */
export function recordPlay(
  finished: EngineState,
  now: number,
  extra: (data: UserData) => Partial<UserData>,
): number | null {
  // Valeurs à jour : une synchro a pu les modifier depuis le dernier rendu.
  const data = userData.get();
  const practiced =
    finished.startedAt !== null && finished.finishedAt !== null
      ? finished.finishedAt - finished.startedAt
      : 0;
  const before = summarize(data.daily, now);
  const daily = addPractice(data.daily, practiced, now);
  const after = summarize(daily, now);

  userData.set({
    heatmap: recordKeyStats(data.heatmap, finished.keyStats, now),
    daily,
    ...extra(data),
  });
  return !before.metToday && after.metToday ? after.streak : null;
}
