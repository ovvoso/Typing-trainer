import { dayMs, type DailyState } from "../goals/daily";
import { chapters, lessons } from "../lessons/catalog";
import { TRACKS } from "../tracks/tracks";
import type { Locale, Text } from "../../shared/i18n";
import type { UserData } from "../sync/userData";
import { questProgress, totalXp, type RewardsState } from "./rewards";

/**
 * Collection de badges, classés par catégorie et par rareté. Ils se
 * déduisent des progrès déjà enregistrés (et synchronisés) : rien de plus à
 * stocker, et un badge obtenu sur un appareil l'est partout.
 */

export type BadgeCategory =
  | "chapters"
  | "tracks"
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
export type Rarity =
  "bronze" | "silver" | "gold" | "diamond" | "legendary" | "mythic";

/** Raretés, de la plus haute à la plus courante. */
export const RARITY_ORDER: readonly Rarity[] = [
  "mythic",
  "legendary",
  "diamond",
  "gold",
  "silver",
  "bronze",
];

export const RARITY_NAMES: Readonly<Record<Rarity, Text>> = {
  bronze: { fr: "Bronze", en: "Bronze" },
  silver: { fr: "Argent", en: "Silver" },
  gold: { fr: "Or", en: "Gold" },
  diamond: { fr: "Diamant", en: "Diamond" },
  legendary: { fr: "Légendaire", en: "Legendary" },
  mythic: { fr: "Mythique", en: "Mythic" },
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
  | "days"
  | "legends"
  | "tracks"
  | `track:${string}`
  | `chapter:${string}`
  | `legend:${string}`;

export interface Badge {
  id: string;
  category: BadgeCategory;
  name: Text;
  /** Ce qu'il faut faire pour l'obtenir. */
  description: Text;
  rarity: Rarity;
  metric: Metric;
  target: number;
}

export const CATEGORIES: readonly { id: BadgeCategory; title: Text }[] = [
  { id: "chapters", title: { fr: "Chapitres", en: "Chapters" } },
  { id: "tracks", title: { fr: "Parcours métiers", en: "Career tracks" } },
  { id: "legends", title: { fr: "Légendes", en: "Legends" } },
  { id: "streak", title: { fr: "Séries", en: "Streaks" } },
  { id: "quests", title: { fr: "Quêtes", en: "Quests" } },
  { id: "xp", title: { fr: "Expérience", en: "Experience" } },
  { id: "lessons", title: { fr: "Leçons", en: "Lessons" } },
  { id: "stars", title: { fr: "Étoiles", en: "Stars" } },
  { id: "speed", title: { fr: "Vitesse", en: "Speed" } },
  { id: "accuracy", title: { fr: "Précision", en: "Accuracy" } },
  { id: "time", title: { fr: "Temps de frappe", en: "Typing time" } },
];

/** « 3 leçons », « 1 lesson » : nombre et mot accordé, dans chaque langue. */
const plural = (n: number, word: Text): Text => {
  const s = n > 1 ? "s" : "";
  return {
    fr: `${String(n)} ${word.fr}${s}`,
    en: `${String(n)} ${word.en}${s}`,
  };
};
const LESSON: Text = { fr: "leçon", en: "lesson" };

/** Texte dont chaque langue se construit de la même façon. */
const both = (make: (locale: Locale) => string): Text => ({
  fr: make("fr"),
  en: make("en"),
});

type Step = readonly [target: number, name: Text, rarity: Rarity];

function ladder(
  category: BadgeCategory,
  metric: Metric,
  describe: (target: number) => Text,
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
    description: {
      fr: `Termine le chapitre ${String(i + 1)}`,
      en: `Finish chapter ${String(i + 1)}`,
    },
    rarity: chapterRarity(i, chapters.length),
    metric: `chapter:${chapter.id}`,
    target: chapter.lessons.length,
  })),
  // Défis légendaires (frappe Pro) : une couronne dorée par chapitre.
  ...chapters.map((chapter, i): Badge => ({
    id: `legend-${chapter.id}`,
    category: "legends",
    name: {
      fr: `${chapter.title.fr} légendaire`,
      en: `Legendary ${chapter.title.en.toLowerCase()}`,
    },
    description: {
      fr: `Réussis le défi légendaire du chapitre ${String(i + 1)}`,
      en: `Complete the legendary challenge of chapter ${String(i + 1)}`,
    },
    rarity: "gold",
    metric: `legend:${chapter.id}`,
    target: 1,
  })),
  ...ladder(
    "legends",
    "legends",
    (n) =>
      n === chapters.length
        ? {
            fr: "Réussis tous les défis légendaires",
            en: "Complete every legendary challenge",
          }
        : {
            fr: `Réussis ${String(n)} défis légendaires`,
            en: `Complete ${String(n)} legendary challenges`,
          },
    [
      [5, { fr: "Légende montante", en: "Rising legend" }, "diamond"],
      [
        chapters.length,
        { fr: "Légende absolue", en: "Absolute legend" },
        "mythic",
      ],
    ],
  ),
  // Parcours métiers : un badge par certificat de parcours.
  ...TRACKS.map((track): Badge => ({
    id: `track-${track.id}`,
    category: "tracks",
    name: track.title,
    description: {
      fr: "Réussis l'examen du parcours",
      en: "Pass the track exam",
    },
    rarity: "gold",
    metric: `track:${track.id}`,
    target: 1,
  })),
  ...ladder(
    "tracks",
    "tracks",
    (n) =>
      n === TRACKS.length
        ? {
            fr: "Obtiens le certificat de tous les parcours",
            en: "Get the certificate of every track",
          }
        : n === 1
          ? {
              fr: "Obtiens un certificat de parcours",
              en: "Get a track certificate",
            }
          : {
              fr: `Obtiens ${String(n)} certificats de parcours`,
              en: `Get ${String(n)} track certificates`,
            },
    [
      [1, { fr: "Premier métier", en: "First career" }, "silver"],
      [3, { fr: "Polyvalent", en: "All-rounder" }, "diamond"],
      [5, { fr: "Touche-à-tout", en: "Jack of all trades" }, "legendary"],
      [
        TRACKS.length,
        { fr: "Toutes les carrières", en: "Every career" },
        "mythic",
      ],
    ],
  ),
  ...ladder(
    "streak",
    "streak",
    (n) => ({
      fr: `Atteins l'objectif du jour ${String(n)} jours d'affilée`,
      en: `Reach the daily goal ${String(n)} days in a row`,
    }),
    [
      [3, { fr: "Bonne habitude", en: "Good habit" }, "bronze"],
      [5, { fr: "Cinq sur cinq", en: "High five" }, "bronze"],
      [10, { fr: "Dix jours de feu", en: "Ten days on fire" }, "silver"],
      [30, { fr: "Un mois d'affilée", en: "A month straight" }, "gold"],
      [50, { fr: "Inarrêtable", en: "Unstoppable" }, "gold"],
      [100, { fr: "Centenaire", en: "Centurion" }, "diamond"],
      [365, { fr: "Une année entière", en: "A whole year" }, "legendary"],
      [1000, { fr: "Flamme éternelle", en: "Eternal flame" }, "mythic"],
    ],
  ),
  ...ladder(
    "quests",
    "quests",
    (n) =>
      n === 1
        ? { fr: "Termine une quête du jour", en: "Complete a daily quest" }
        : {
            fr: `Termine ${String(n)} quêtes du jour`,
            en: `Complete ${String(n)} daily quests`,
          },
    [
      [1, { fr: "Première quête", en: "First quest" }, "bronze"],
      [10, { fr: "Aventurier", en: "Adventurer" }, "bronze"],
      [50, { fr: "Chasseur de quêtes", en: "Quest hunter" }, "silver"],
      [150, { fr: "Héros des quêtes", en: "Quest hero" }, "gold"],
      [500, { fr: "Légende des quêtes", en: "Quest legend" }, "diamond"],
      [1000, { fr: "Mythe des quêtes", en: "Quest myth" }, "mythic"],
    ],
  ),
  ...ladder(
    "quests",
    "perfectDays",
    (n) =>
      n === 1
        ? {
            fr: "Termine les trois quêtes d'une journée",
            en: "Complete all three quests of a day",
          }
        : {
            fr: `Termine les trois quêtes du jour ${String(n)} fois`,
            en: `Complete all three daily quests ${String(n)} times`,
          },
    [
      [1, { fr: "Journée parfaite", en: "Perfect day" }, "silver"],
      [7, { fr: "Semaine parfaite", en: "Perfect week" }, "gold"],
      [30, { fr: "Mois parfait", en: "Perfect month" }, "diamond"],
    ],
  ),
  ...ladder(
    "xp",
    "xp",
    (n) =>
      both((l) =>
        l === "en"
          ? `Earn ${n.toLocaleString("en-US")} XP`
          : `Gagne ${n.toLocaleString("fr-FR")} XP`,
      ),
    [
      [100, { fr: "Premiers pas", en: "First steps" }, "bronze"],
      [500, { fr: "Apprenti", en: "Apprentice" }, "bronze"],
      [1000, { fr: "Habitué", en: "Regular" }, "silver"],
      [2500, { fr: "Confirmé", en: "Skilled" }, "silver"],
      [5000, { fr: "Expert", en: "Expert" }, "gold"],
      [10000, { fr: "Maître", en: "Master" }, "diamond"],
      [25000, { fr: "Grand maître", en: "Grandmaster" }, "legendary"],
      [50000, { fr: "Titan du clavier", en: "Keyboard titan" }, "mythic"],
    ],
  ),
  ...ladder(
    "lessons",
    "lessons",
    (n) =>
      n === allLessons
        ? { fr: "Valide toutes les leçons", en: "Pass every lesson" }
        : both(
            (l) => `${l === "en" ? "Pass" : "Valide"} ${plural(n, LESSON)[l]}`,
          ),
    [
      [1, { fr: "Première leçon", en: "First lesson" }, "bronze"],
      [10, { fr: "Bon départ", en: "Good start" }, "bronze"],
      [25, { fr: "Élève assidu", en: "Keen learner" }, "silver"],
      [50, { fr: "Cap des 50", en: "Fifty mark" }, "silver"],
      [80, { fr: "Presque au bout", en: "Nearly there" }, "gold"],
      [
        allLessons,
        { fr: "Parcours complet", en: "Course complete" },
        "diamond",
      ],
    ],
  ),
  ...ladder(
    "stars",
    "perfect",
    (n) =>
      n === allLessons
        ? {
            fr: "Obtiens 3 étoiles dans toutes les leçons",
            en: "Get 3 stars in every lesson",
          }
        : {
            fr: `Obtiens 3 étoiles dans ${plural(n, LESSON).fr}`,
            en: `Get 3 stars in ${plural(n, LESSON).en}`,
          },
    [
      [1, { fr: "Trois étoiles", en: "Three stars" }, "bronze"],
      [10, { fr: "Constellation", en: "Constellation" }, "silver"],
      [30, { fr: "Voie lactée", en: "Milky Way" }, "gold"],
      [
        allLessons,
        { fr: "Galaxie parfaite", en: "Perfect galaxy" },
        "legendary",
      ],
    ],
  ),
  ...ladder(
    "speed",
    "speed",
    (n) => ({
      fr: `Tape à ${String(n)} mots par minute`,
      en: `Type at ${String(n)} words per minute`,
    }),
    [
      [20, { fr: "En route", en: "On the way" }, "bronze"],
      [30, { fr: "Bonne allure", en: "Good pace" }, "bronze"],
      [40, { fr: "Rapide", en: "Fast" }, "silver"],
      [50, { fr: "Fulgurant", en: "Blazing" }, "silver"],
      [60, { fr: "Éclair", en: "Lightning" }, "gold"],
      [70, { fr: "Tornade", en: "Tornado" }, "gold"],
      [80, { fr: "Supersonique", en: "Supersonic" }, "diamond"],
      [100, { fr: "Vitesse lumière", en: "Light speed" }, "legendary"],
      [120, { fr: "Au-delà de la lumière", en: "Beyond light" }, "mythic"],
    ],
  ),
  ...ladder(
    "accuracy",
    "flawless",
    (n) => ({
      fr: `Termine ${plural(n, LESSON).fr} à 100 % de précision`,
      en: `Finish ${plural(n, LESSON).en} with 100% accuracy`,
    }),
    [
      [1, { fr: "Sans faute", en: "Flawless" }, "bronze"],
      [10, { fr: "Précis", en: "Precise" }, "silver"],
      [25, { fr: "Chirurgien", en: "Surgeon" }, "gold"],
      [50, { fr: "Infaillible", en: "Infallible" }, "diamond"],
      [100, { fr: "Perfection", en: "Perfection" }, "legendary"],
      [250, { fr: "Zéro défaut", en: "Zero defect" }, "mythic"],
    ],
  ),
  ...ladder(
    "time",
    "hours",
    (n) => ({
      fr: `Tape pendant ${plural(n, { fr: "heure", en: "hour" }).fr} au total`,
      en: `Type for ${plural(n, { fr: "heure", en: "hour" }).en} in total`,
    }),
    [
      [1, { fr: "Première heure", en: "First hour" }, "bronze"],
      [5, { fr: "Persévérant", en: "Persistent" }, "silver"],
      [10, { fr: "Dix heures", en: "Ten hours" }, "silver"],
      [25, { fr: "Endurant", en: "Enduring" }, "gold"],
      [50, { fr: "Marathonien", en: "Marathoner" }, "diamond"],
      [100, { fr: "Ultra-marathonien", en: "Ultramarathoner" }, "legendary"],
      [250, { fr: "Doigts d'or", en: "Golden fingers" }, "mythic"],
    ],
  ),
  ...ladder(
    "time",
    "days",
    (n) => ({
      fr: `Entraîne-toi ${String(n)} jours différents`,
      en: `Practice on ${String(n)} different days`,
    }),
    [
      [
        7,
        { fr: "Une semaine de pratique", en: "A week of practice" },
        "bronze",
      ],
      [30, { fr: "Un mois de pratique", en: "A month of practice" }, "silver"],
      [100, { fr: "Cent jours au clavier", en: "A hundred days" }, "gold"],
      [
        365,
        { fr: "Une année au clavier", en: "A year at the keyboard" },
        "legendary",
      ],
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
  let days = 0;
  for (const entry of Object.values(data.daily.days)) {
    const spent = dayMs(entry);
    ms += spent;
    if (spent > 0) days++;
  }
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
    ["days", days],
  ]);
  let legends = 0;
  let certified = 0;
  for (const track of TRACKS) {
    // Le certificat s'obtient en réussissant l'examen, dernière leçon.
    const exam = track.lessons.at(-1);
    const done = exam && data.lessons[exam.id]?.passed === true ? 1 : 0;
    values.set(`track:${track.id}`, done);
    certified += done;
  }
  values.set("tracks", certified);
  for (const chapter of chapters) {
    values.set(
      `chapter:${chapter.id}`,
      chapter.lessons.filter((l) => data.lessons[l.id]?.passed).length,
    );
    // Le défi légendaire est porté par la dernière leçon du chapitre.
    const last = chapter.lessons.at(-1);
    const legend = last && data.lessons[last.id]?.legend === true ? 1 : 0;
    values.set(`legend:${chapter.id}`, legend);
    legends += legend;
  }
  values.set("legends", legends);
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
