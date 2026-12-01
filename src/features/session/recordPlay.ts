import { addPractice, summarize } from "../goals/daily";
import { recordKeyStats } from "../keyboard/heatmap";
import { recordRewards, type Play, type PlayRewards } from "../rewards/rewards";
import { userData, type UserData } from "../sync/userData";
import { selectStats, type EngineState } from "../typing/engine";

export interface PlayOutcome {
  /** Série en cours si cette partie vient d'atteindre l'objectif du jour. */
  goalStreak: number | null;
  /** XP gagnée et quêtes terminées. */
  rewards: PlayRewards;
}

/**
 * Enregistre une partie terminée (entraînement ou leçon) : statistiques par
 * touche, temps de pratique du jour, XP et quêtes, puis les données propres
 * au mode (`extra`, calculé à partir des données à jour).
 */
export function recordPlay(
  finished: EngineState,
  now: number,
  lesson: Play["lesson"],
  extra: (data: UserData) => Partial<UserData>,
): PlayOutcome {
  // Valeurs à jour : une synchro a pu les modifier depuis le dernier rendu.
  const data = userData.get();
  const practiced =
    finished.startedAt !== null && finished.finishedAt !== null
      ? finished.finishedAt - finished.startedAt
      : 0;
  const before = summarize(data.daily, now);
  const daily = addPractice(data.daily, practiced, now);
  const after = summarize(daily, now);
  const { correctChars, accuracy } = selectStats(finished);
  const { state: rewards, rewards: earned } = recordRewards(
    data.rewards,
    { ms: practiced, chars: correctChars, accuracy, lesson },
    now,
  );

  userData.set({
    heatmap: recordKeyStats(data.heatmap, finished.keyStats, now),
    daily,
    rewards,
    ...extra(data),
  });
  return {
    goalStreak: !before.metToday && after.metToday ? after.streak : null,
    rewards: earned,
  };
}
