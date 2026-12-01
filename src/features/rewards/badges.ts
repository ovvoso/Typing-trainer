import { dayMs, type DailyState } from "../goals/daily";
import { chapters, lessons } from "../lessons/catalog";
import type { UserData } from "../sync/userData";
import { totalXp } from "./rewards";

/**
 * Badges à plusieurs niveaux, comme des succès. Ils se déduisent des
 * progrès déjà enregistrés (et synchronisés) : rien de plus à stocker.
 */

export type BadgeId =
  | "streak"
  | "xp"
  | "lessons"
  | "perfect"
  | "speed"
  | "flawless"
  | "chapters"
  | "time";

export interface Badge {
  id: BadgeId;
  name: string;
  /** Seuils des niveaux, croissants. */
  tiers: readonly number[];
  /** Ce qu'il faut faire pour un seuil donné. */
  describe: (target: number) => string;
}

const plural = (n: number, word: string) =>
  `${String(n)} ${word}${n > 1 ? "s" : ""}`;

export const BADGES: readonly Badge[] = [
  {
    id: "streak",
    name: "Assidu",
    tiers: [3, 7, 14, 30, 100],
    describe: (n) =>
      `Atteins l'objectif du jour ${plural(n, "jour")} d'affilée`,
  },
  {
    id: "xp",
    name: "Studieux",
    tiers: [100, 500, 1500, 5000, 15000],
    describe: (n) => `Gagne ${String(n)} XP`,
  },
  {
    id: "lessons",
    name: "Explorateur",
    tiers: [5, 20, 50, 80, lessons.length],
    describe: (n) => `Valide ${plural(n, "leçon")}`,
  },
  {
    id: "perfect",
    name: "Perfectionniste",
    tiers: [3, 10, 30, 60, 100],
    describe: (n) => `Obtiens 3 étoiles dans ${plural(n, "leçon")}`,
  },
  {
    id: "speed",
    name: "Éclair",
    tiers: [20, 30, 40, 60, 80],
    describe: (n) => `Tape à ${String(n)} mots par minute`,
  },
  {
    id: "flawless",
    name: "Sans faute",
    tiers: [1, 5, 15, 40, 80],
    describe: (n) => `Termine ${plural(n, "leçon")} à 100 % de précision`,
  },
  {
    id: "chapters",
    name: "Conquérant",
    tiers: [1, 3, 6, 12, chapters.length],
    describe: (n) => `Termine ${plural(n, "chapitre")}`,
  },
  {
    id: "time",
    name: "Marathonien",
    tiers: [1, 5, 15, 50, 100],
    describe: (n) => `Tape pendant ${plural(n, "heure")} au total`,
  },
];

/** Plus longue série de jours consécutifs où l'objectif a été atteint. */
export function longestStreak(daily: DailyState): number {
  const days = Object.keys(daily.days)
    .filter((key) => daily.days[key]?.met)
    .sort();
  let best = 0;
  let run = 0;
  let previous: number | null = null;
  for (const key of days) {
    const [y = 0, m = 1, d = 1] = key.split("-").map(Number);
    // Midi : aucun changement d'heure ne fait sauter ou doubler un jour.
    const time = new Date(y, m - 1, d, 12).getTime();
    const consecutive =
      previous !== null && Math.round((time - previous) / 86_400_000) === 1;
    run = consecutive ? run + 1 : 1;
    best = Math.max(best, run);
    previous = time;
  }
  return best;
}

/** Valeur actuelle de chaque badge. */
export function badgeValues(data: UserData): Record<BadgeId, number> {
  const stats = Object.values(data.lessons);
  const passed = (id: string) => data.lessons[id]?.passed === true;
  let ms = 0;
  for (const entry of Object.values(data.daily.days)) ms += dayMs(entry);
  return {
    streak: longestStreak(data.daily),
    xp: totalXp(data.rewards),
    lessons: stats.filter((s) => s.passed).length,
    perfect: stats.filter((s) => s.stars >= 3).length,
    speed: Math.max(
      0,
      ...data.history.runs.map((r) => r.wpm),
      ...stats.map((s) => s.bestWpm),
    ),
    flawless: stats.filter((s) => s.passed && s.bestAcc >= 100).length,
    chapters: chapters.filter((c) => c.lessons.every((l) => passed(l.id)))
      .length,
    time: Math.floor(ms / 3_600_000),
  };
}

export interface BadgeProgress {
  badge: Badge;
  value: number;
  /** Niveaux atteints (0 : pas encore obtenu). */
  level: number;
  /** Prochain seuil, ou `null` si le badge est au maximum. */
  next: number | null;
}

export function badgeProgress(data: UserData): BadgeProgress[] {
  const values = badgeValues(data);
  return BADGES.map((badge) => {
    const value = values[badge.id];
    const level = badge.tiers.filter((t) => value >= t).length;
    return { badge, value, level, next: badge.tiers[level] ?? null };
  });
}

export interface BadgeUnlock {
  badge: Badge;
  level: number;
}

/** Niveaux de badges gagnés entre deux états des données. */
export function newBadges(before: UserData, after: UserData): BadgeUnlock[] {
  const previous = badgeProgress(before);
  return badgeProgress(after)
    .filter((p, i) => p.level > (previous[i]?.level ?? 0))
    .map(({ badge, level }) => ({ badge, level }));
}
