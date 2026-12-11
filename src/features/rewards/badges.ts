import { dayMs, type DailyState } from "../goals/daily";
import { chapters, lessons } from "../lessons/catalog";
import type { UserData } from "../sync/userData";
import { questProgress, totalXp, type RewardsState } from "./rewards";

/**
 * Collection de badges, classés par catégorie et par rareté. Ils se
 * déduisent des progrès déjà enregistrés (et synchronisés) : rien de plus à
 * stocker, et un badge obtenu sur un appareil l'est partout.
 */

export type BadgeCategory =
  | "chapters"
  | "legends"
  | "streak"
  | "quests"
  | "xp"
  | "lessons"
  | "stars"
  | "speed"
  | "accuracy"
  | "time";

/** Du plus courant au plus rare : forme et métal de la médaille. */
export type Rarity = "bronze" | "silver" | "gold" | "diamond" | "legendary";

export const RARITY_NAMES: Readonly<Record<Rarity, string>> = {
  bronze: "Bronze",
  silver: "Argent",
  gold: "Or",
  diamond: "Diamant",
  legendary: "Légendaire",
};

/** Grandeur mesurée pour un badge. */
type Metric =
  | "streak"
  | "quests"
  | "perfectDays"
  | "xp"
  | "lessons"
  | "perfect"
  | "speed"
  | "flawless"
  | "hours"
  | `chapter:${string}`
  | `legend:${string}`;

export interface Badge {
  id: string;
  category: BadgeCategory;
  name: string;
  /** Ce qu'il faut faire pour l'obtenir. */
  description: string;
  rarity: Rarity;
  metric: Metric;
  target: number;
}

export const CATEGORIES: readonly { id: BadgeCategory; title: string }[] = [
  { id: "chapters", title: "Chapitres" },
  { id: "legends", title: "Légendes" },
  { id: "streak", title: "Séries" },
  { id: "quests", title: "Quêtes" },
  { id: "xp", title: "Expérience" },
  { id: "lessons", title: "Leçons" },
  { id: "stars", title: "Étoiles" },
  { id: "speed", title: "Vitesse" },
  { id: "accuracy", title: "Précision" },
  { id: "time", title: "Temps de frappe" },
];

const plural = (n: number, word: string) =>
  `${String(n)} ${word}${n > 1 ? "s" : ""}`;

type Step = readonly [target: number, name: string, rarity: Rarity];

function ladder(
  category: BadgeCategory,
  metric: Metric,
  describe: (target: number) => string,
  steps: readonly Step[],
): Badge[] {
  return steps.map(([target, name, rarity]) => ({
    id: `${metric}-${String(target)}`,
    category,
    name,
    description: describe(target),
    rarity,
    metric,
    target,
  }));
}

/** Rareté d'un badge de chapitre : plus le chapitre est loin, plus il est rare. */
function chapterRarity(index: number, count: number): Rarity {
  const rarities: Rarity[] = ["bronze", "silver", "gold", "diamond"];
  if (index >= count - 2) return "legendary";
  return (
    rarities[Math.floor((index / (count - 2)) * rarities.length)] ?? "diamond"
  );
}

const allLessons = lessons.length;

export const BADGES: readonly Badge[] = [
  ...chapters.map((chapter, i): Badge => ({
    id: `chapter-${chapter.id}`,
    category: "chapters",
    name: chapter.title,
    description: `Termine le chapitre ${String(i + 1)}`,
    rarity: chapterRarity(i, chapters.length),
    metric: `chapter:${chapter.id}`,
    target: chapter.lessons.length,
  })),
  // Défis légendaires (frappe Pro) : une couronne dorée par chapitre.
  ...chapters.map((chapter, i): Badge => ({
    id: `legend-${chapter.id}`,
    category: "legends",
    name: `${chapter.title} légendaire`,
    description: `Réussis le défi légendaire du chapitre ${String(i + 1)}`,
    rarity: "gold",
    metric: `legend:${chapter.id}`,
    target: 1,
  })),
  ...ladder(
    "streak",
    "streak",
    (n) => `Atteins l'objectif du jour ${String(n)} jours d'affilée`,
    [
      [3, "Bonne habitude", "bronze"],
      [5, "Cinq sur cinq", "bronze"],
      [10, "Dix jours de feu", "silver"],
      [30, "Un mois d'affilée", "gold"],
      [50, "Inarrêtable", "gold"],
      [100, "Centenaire", "diamond"],
      [365, "Une année entière", "legendary"],
    ],
  ),
  ...ladder(
    "quests",
    "quests",
    (n) =>
      n === 1
        ? "Termine une quête du jour"
        : `Termine ${String(n)} quêtes du jour`,
    [
      [1, "Première quête", "bronze"],
      [10, "Aventurier", "bronze"],
      [50, "Chasseur de quêtes", "silver"],
      [150, "Héros des quêtes", "gold"],
      [500, "Légende des quêtes", "diamond"],
    ],
  ),
  ...ladder(
    "quests",
    "perfectDays",
    (n) =>
      n === 1
        ? "Termine les trois quêtes d'une journée"
        : `Termine les trois quêtes du jour ${String(n)} fois`,
    [
      [1, "Journée parfaite", "silver"],
      [7, "Semaine parfaite", "gold"],
      [30, "Mois parfait", "diamond"],
    ],
  ),
  ...ladder("xp", "xp", (n) => `Gagne ${n.toLocaleString("fr-FR")} XP`, [
    [100, "Premiers pas", "bronze"],
    [500, "Apprenti", "bronze"],
    [1000, "Habitué", "silver"],
    [2500, "Confirmé", "silver"],
    [5000, "Expert", "gold"],
    [10000, "Maître", "diamond"],
    [25000, "Grand maître", "legendary"],
  ]),
  ...ladder(
    "lessons",
    "lessons",
    (n) =>
      n === allLessons
        ? "Valide toutes les leçons"
        : `Valide ${plural(n, "leçon")}`,
    [
      [1, "Première leçon", "bronze"],
      [10, "Bon départ", "bronze"],
      [25, "Élève assidu", "silver"],
      [50, "Cap des 50", "silver"],
      [80, "Presque au bout", "gold"],
      [allLessons, "Parcours complet", "diamond"],
    ],
  ),
  ...ladder(
    "stars",
    "perfect",
    (n) =>
      n === allLessons
        ? "Obtiens 3 étoiles dans toutes les leçons"
        : `Obtiens 3 étoiles dans ${plural(n, "leçon")}`,
    [
      [1, "Trois étoiles", "bronze"],
      [10, "Constellation", "silver"],
      [30, "Voie lactée", "gold"],
      [allLessons, "Galaxie parfaite", "legendary"],
    ],
  ),
  ...ladder("speed", "speed", (n) => `Tape à ${String(n)} mots par minute`, [
    [20, "En route", "bronze"],
    [30, "Bonne allure", "bronze"],
    [40, "Rapide", "silver"],
    [50, "Fulgurant", "silver"],
    [60, "Éclair", "gold"],
    [80, "Supersonique", "diamond"],
    [100, "Vitesse lumière", "legendary"],
  ]),
  ...ladder(
    "accuracy",
    "flawless",
    (n) => `Termine ${plural(n, "leçon")} à 100 % de précision`,
    [
      [1, "Sans faute", "bronze"],
      [10, "Précis", "silver"],
      [25, "Chirurgien", "gold"],
      [50, "Infaillible", "diamond"],
    ],
  ),
  ...ladder(
    "time",
    "hours",
    (n) => `Tape pendant ${plural(n, "heure")} au total`,
    [
      [1, "Première heure", "bronze"],
      [5, "Persévérant", "silver"],
      [10, "Dix heures", "silver"],
      [25, "Endurant", "gold"],
      [50, "Marathonien", "diamond"],
      [100, "Ultra-marathonien", "legendary"],
    ],
  ),
];

/**
 * Plus longue série de jours consécutifs où l'objectif a été atteint. Un
 * jour gelé (frappe Pro) ne compte pas, mais ne casse pas la série.
 */
export function longestStreak(daily: DailyState): number {
  const days = Object.keys(daily.days)
    .filter((key) => {
      const day = daily.days[key];
      return day !== undefined && (day.met || day.frozen === true);
    })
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
    if (!consecutive) run = 0;
    if (daily.days[key]?.met) run++;
    best = Math.max(best, run);
    previous = time;
  }
  return best;
}

/** Quêtes terminées au total, et journées où les trois l'ont été. */
export function questTotals(rewards: RewardsState): {
  quests: number;
  perfectDays: number;
} {
  let quests = 0;
  let perfectDays = 0;
  for (const key of Object.keys(rewards.days)) {
    const done = questProgress(rewards, key).filter((q) => q.done).length;
    quests += done;
    if (done === 3) perfectDays++;
  }
  return { quests, perfectDays };
}

/** Valeur de chaque grandeur mesurée. */
export function metricValues(data: UserData): Map<Metric, number> {
  const stats = Object.values(data.lessons);
  let ms = 0;
  for (const entry of Object.values(data.daily.days)) ms += dayMs(entry);
  const { quests, perfectDays } = questTotals(data.rewards);
  const values = new Map<Metric, number>([
    ["streak", longestStreak(data.daily)],
    ["quests", quests],
    ["perfectDays", perfectDays],
    ["xp", totalXp(data.rewards)],
    ["lessons", stats.filter((s) => s.passed).length],
    ["perfect", stats.filter((s) => s.stars >= 3).length],
    [
      "speed",
      Math.max(
        0,
        ...data.history.runs.map((r) => r.wpm),
        ...stats.map((s) => s.bestWpm),
      ),
    ],
    ["flawless", stats.filter((s) => s.passed && s.bestAcc >= 100).length],
    ["hours", Math.floor(ms / 3_600_000)],
  ]);
  for (const chapter of chapters) {
    values.set(
      `chapter:${chapter.id}`,
      chapter.lessons.filter((l) => data.lessons[l.id]?.passed).length,
    );
    // Le défi légendaire est porté par la dernière leçon du chapitre.
    const last = chapter.lessons.at(-1);
    values.set(
      `legend:${chapter.id}`,
      last && data.lessons[last.id]?.legend === true ? 1 : 0,
    );
  }
  return values;
}

export interface BadgeProgress {
  badge: Badge;
  /** Avancement, plafonné à l'objectif. */
  value: number;
  earned: boolean;
}

export function badgeProgress(data: UserData): BadgeProgress[] {
  const values = metricValues(data);
  return BADGES.map((badge) => {
    const value = Math.min(badge.target, values.get(badge.metric) ?? 0);
    return { badge, value, earned: value >= badge.target };
  });
}

/** Badges obtenus entre deux états des données. */
export function newBadges(before: UserData, after: UserData): Badge[] {
  const previous = badgeProgress(before);
  return badgeProgress(after)
    .filter((p, i) => p.earned && previous[i]?.earned !== true)
    .map((p) => p.badge);
}
