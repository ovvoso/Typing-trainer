import { quickTip, type CoachTip } from "../coach/analysis";
import { coachTotals, recordCoach } from "../coach/journal";
import { summarizeSession } from "../coach/session";
import { addPractice, summarize } from "../goals/daily";
import { LAYOUTS } from "../keyboard/layout";
import { layoutPreference } from "../keyboard/LayoutContext";
import { recordKeyStats } from "../keyboard/heatmap";
import { newBadges, type Badge } from "../rewards/badges";
import { recordRewards, type Play, type PlayRewards } from "../rewards/rewards";
import { recordMissedWords } from "../review/missedWords";
import { userData, type UserData } from "../sync/userData";
import { missedWords, selectStats, type EngineState } from "../typing/engine";

export interface PlayOutcome {
  /** Série en cours si cette partie vient d'atteindre l'objectif du jour. */
  goalStreak: number | null;
  /** XP gagnée et quêtes terminées. */
  rewards: PlayRewards;
  /** Niveaux de badges gagnés par cette partie. */
  badges: Badge[];
  /** Conseil du coach Clac sur cette partie. */
  tip: CoachTip;
}

/** Ce que la partie a rapporté, pour l'écran de fin. */
export type Earned = Pick<PlayOutcome, "rewards" | "badges" | "tip">;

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

  const session = summarizeSession(
    finished,
    lesson ? "lesson" : "practice",
    now,
  );
  const tip = quickTip({
    session,
    confusions: finished.habits.confusions,
    previous: coachTotals(data.coach).sessions,
    layout: LAYOUTS[layoutPreference.load()],
  });

  userData.set({
    heatmap: recordKeyStats(data.heatmap, finished.keyStats, now),
    coach: recordCoach(data.coach, finished.habits, session, now),
    words: recordMissedWords(data.words, missedWords(finished), now),
    daily,
    rewards,
    ...extra(data),
  });
  return {
    goalStreak: !before.metToday && after.metToday ? after.streak : null,
    rewards: earned,
    badges: newBadges(data, userData.get()),
    tip,
  };
}
