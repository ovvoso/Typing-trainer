import {
  createCollection,
  isFiniteNumber,
  isRecord,
} from "../../shared/storage";
import { deviceId } from "../../shared/id";
import type { Text } from "../../shared/i18n";
import { dayKey } from "../goals/daily";

// ---------------------------------------------------------------------------
// Données : compteurs du jour, par appareil
// ---------------------------------------------------------------------------

/**
 * Compteurs d'une journée sur un appareil. Ils ne font qu'augmenter : la
 * fusion de deux appareils prend le maximum de chacun, sans jamais compter
 * deux fois la même partie.
 */
export interface Counters {
  /** XP gagnée par les parties (hors bonus des quêtes, déduits ensuite). */
  xp: number;
  /** Parties terminées. */
  plays: number;
  /** Leçons validées. */
  lessons: number;
  /** Leçons à trois étoiles. */
  perfect: number;
  /** Parties à 95 % de précision ou plus. */
  accurate: number;
  /** Temps de frappe, en millisecondes. */
  ms: number;
}

const COUNTER_KEYS = [
  "xp",
  "plays",
  "lessons",
  "perfect",
  "accurate",
  "ms",
] as const satisfies readonly (keyof Counters)[];

export interface RewardsState {
  /** Clé : date locale `AAAA-MM-JJ`, puis identifiant de l'appareil. */
  days: Record<string, Record<string, Counters>>;
}

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

function emptyCounters(): Counters {
  return { xp: 0, plays: 0, lessons: 0, perfect: 0, accurate: 0, ms: 0 };
}

function isCounters(value: unknown): value is Counters {
  return (
    isRecord(value) &&
    COUNTER_KEYS.every((key) => isFiniteNumber(value[key]) && value[key] >= 0)
  );
}

function parseRewards(data: unknown): RewardsState | null {
  if (!isRecord(data) || !isRecord(data.days)) return null;
  const days: RewardsState["days"] = {};
  for (const [key, devices] of Object.entries(data.days)) {
    if (!DAY_KEY.test(key) || !isRecord(devices)) continue;
    const day: Record<string, Counters> = {};
    for (const [device, counters] of Object.entries(devices)) {
      if (isCounters(counters)) day[device] = counters;
    }
    days[key] = day;
  }
  return { days };
}

export const rewardsStore = createCollection<RewardsState>({
  name: "rewards",
  version: 1,
  defaultValue: () => ({ days: {} }),
  parse: parseRewards,
});

/** Fusion de deux appareils : commutative et idempotente. */
export function mergeRewards(
  a: Readonly<RewardsState>,
  b: Readonly<RewardsState>,
): RewardsState {
  const days: RewardsState["days"] = { ...a.days };
  for (const [key, devices] of Object.entries(b.days)) {
    const merged = { ...days[key] };
    for (const [device, counters] of Object.entries(devices)) {
      const current = merged[device];
      if (!current) {
        merged[device] = counters;
        continue;
      }
      const next = emptyCounters();
      for (const field of COUNTER_KEYS) {
        next[field] = Math.max(current[field], counters[field]);
      }
      merged[device] = next;
    }
    days[key] = merged;
  }
  return { days };
}

/** Compteurs d'une journée, tous appareils confondus. */
export function dayTotals(state: RewardsState, key: string): Counters {
  const total = emptyCounters();
  for (const counters of Object.values(state.days[key] ?? {})) {
    for (const field of COUNTER_KEYS) total[field] += counters[field];
  }
  return total;
}

// ---------------------------------------------------------------------------
// XP d'une partie
// ---------------------------------------------------------------------------

/** Précision qui compte pour les quêtes « sans faute ». */
export const ACCURATE = 95;

export interface Play {
  /** Durée de frappe, en millisecondes. */
  ms: number;
  /** Caractères corrects. */
  chars: number;
  accuracy: number;
  /** Partie jouée dans une leçon (absente pour l'entraînement libre). */
  lesson?: {
    passed: boolean;
    stars: number;
    /** Première validation de cette leçon. */
    firstPass: boolean;
    /** Contrôle de fin de chapitre. */
    test: boolean;
  };
}

/**
 * XP gagnée par une partie.
 * - Leçon validée : 10, plus 5 par étoile, plus 10 la première fois et 10
 *   pour un contrôle ; leçon ratée : 3 (l'effort compte quand même).
 * - Entraînement : 1 XP pour 20 caractères corrects (1 à 40).
 */
export function playXp(play: Play): number {
  if (play.lesson) {
    const { passed, stars, firstPass, test } = play.lesson;
    if (!passed) return 3;
    return 10 + 5 * stars + (firstPass ? 10 : 0) + (test ? 10 : 0);
  }
  if (play.chars <= 0) return 0;
  return Math.min(40, Math.max(1, Math.round(play.chars / 20)));
}

// ---------------------------------------------------------------------------
// Quêtes du jour
// ---------------------------------------------------------------------------

export type QuestKind =
  "xp" | "plays" | "lessons" | "perfect" | "accurate" | "minutes";

export interface Quest {
  /** Unique pour la journée. */
  id: string;
  kind: QuestKind;
  target: number;
  /** XP offerte une fois la quête terminée. */
  reward: number;
  label: Text;
}

/** Objectifs possibles par type, du plus facile au plus dur. */
const QUEST_TARGETS: Readonly<Record<QuestKind, readonly number[]>> = {
  xp: [30, 50, 80],
  plays: [3, 5, 8],
  lessons: [1, 2, 3],
  perfect: [1, 2],
  accurate: [2, 3, 5],
  minutes: [5, 10, 15],
};

const REWARDS = [10, 15, 20] as const;

function questLabel(kind: QuestKind, target: number): Text {
  const n = String(target);
  const many = target > 1;
  const s = many ? "s" : "";
  switch (kind) {
    case "xp":
      return { fr: `Gagne ${n} XP`, en: `Earn ${n} XP` };
    case "plays":
      return { fr: `Termine ${n} partie${s}`, en: `Finish ${n} game${s}` };
    case "lessons":
      return { fr: `Valide ${n} leçon${s}`, en: `Pass ${n} lesson${s}` };
    case "perfect":
      return many
        ? {
            fr: `Obtiens 3 étoiles dans ${n} leçons`,
            en: `Get 3 stars in ${n} lessons`,
          }
        : {
            fr: "Obtiens 3 étoiles dans une leçon",
            en: "Get 3 stars in a lesson",
          };
    case "accurate":
      return {
        fr: `Fais ${n} partie${s} à ${String(ACCURATE)} % de précision`,
        en: `Play ${n} game${s} at ${String(ACCURATE)}% accuracy`,
      };
    case "minutes":
      return {
        fr: `Tape pendant ${n} minutes`,
        en: `Type for ${n} minutes`,
      };
  }
}

/** Petit générateur pseudo-aléatoire déterministe (mulberry32). */
function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  }
  return h >>> 0;
}

function makeQuest(kind: QuestKind, level: number): Quest {
  const targets = QUEST_TARGETS[kind];
  const index = Math.min(level, targets.length - 1);
  const target = targets[index] ?? 1;
  return {
    id: `${kind}-${String(target)}`,
    kind,
    target,
    reward: REWARDS[Math.min(index, REWARDS.length - 1)] ?? REWARDS[0],
    label: questLabel(kind, target),
  };
}

/**
 * Les trois quêtes d'une journée : toujours une quête d'XP, plus deux autres
 * tirées au sort. Le tirage dépend seulement de la date, donc tous les
 * appareils proposent les mêmes quêtes.
 */
export function questsFor(key: string): Quest[] {
  const random = seededRandom(hash(key));
  const level = () => Math.floor(random() * 3);
  const others: QuestKind[] = [
    "plays",
    "lessons",
    "perfect",
    "accurate",
    "minutes",
  ];
  const quests = [makeQuest("xp", level())];
  for (let i = 0; i < 2; i++) {
    const [kind] = others.splice(Math.floor(random() * others.length), 1);
    if (kind) quests.push(makeQuest(kind, level()));
  }
  return quests;
}

function counterFor(kind: QuestKind, totals: Counters): number {
  switch (kind) {
    case "minutes":
      return Math.floor(totals.ms / 60_000);
    default:
      return totals[kind];
  }
}

export interface QuestProgress {
  quest: Quest;
  /** Avancement, plafonné à l'objectif. */
  value: number;
  done: boolean;
}

export function questProgress(
  state: RewardsState,
  key: string,
): QuestProgress[] {
  const totals = dayTotals(state, key);
  return questsFor(key).map((quest) => {
    const value = Math.min(quest.target, counterFor(quest.kind, totals));
    return { quest, value, done: value >= quest.target };
  });
}

/** XP totale : parties de tous les jours, plus les quêtes terminées. */
export function totalXp(state: RewardsState): number {
  let total = 0;
  for (const key of Object.keys(state.days)) {
    total += dayTotals(state, key).xp;
    for (const { quest, done } of questProgress(state, key)) {
      if (done) total += quest.reward;
    }
  }
  return total;
}

// ---------------------------------------------------------------------------
// Niveaux
// ---------------------------------------------------------------------------

/** XP pour passer du niveau `level` au suivant : 50, 75, 100… */
function stepFor(level: number): number {
  return 50 + 25 * (level - 1);
}

export interface Level {
  level: number;
  /** XP gagnée depuis le début du niveau. */
  into: number;
  /** XP du niveau entier. */
  needed: number;
}

export function levelFor(xp: number): Level {
  let level = 1;
  let rest = Math.max(0, Math.floor(xp));
  while (rest >= stepFor(level)) {
    rest -= stepFor(level);
    level++;
  }
  return { level, into: rest, needed: stepFor(level) };
}

// ---------------------------------------------------------------------------
// Enregistrement d'une partie
// ---------------------------------------------------------------------------

export interface PlayRewards {
  /** XP de la partie, bonus des quêtes terminées compris. */
  xp: number;
  /** Quêtes terminées par cette partie. */
  quests: Quest[];
}

/** Ajoute une partie aux compteurs du jour (cet appareil) et sauvegarde. */
export function recordRewards(
  state: RewardsState,
  play: Play,
  now: number,
): { state: RewardsState; rewards: PlayRewards } {
  const key = dayKey(now);
  const device = deviceId();
  const before = questProgress(state, key);
  const xp = playXp(play);
  const lesson = play.lesson;

  const current = state.days[key]?.[device] ?? emptyCounters();
  const counters: Counters = {
    xp: current.xp + xp,
    plays: current.plays + 1,
    lessons: current.lessons + (lesson?.passed ? 1 : 0),
    perfect: current.perfect + (lesson?.passed && lesson.stars >= 3 ? 1 : 0),
    accurate: current.accurate + (play.accuracy >= ACCURATE ? 1 : 0),
    ms: current.ms + Math.max(0, Math.round(play.ms)),
  };
  const next: RewardsState = {
    days: { ...state.days, [key]: { ...state.days[key], [device]: counters } },
  };
  rewardsStore.save(next);

  const quests = questProgress(next, key)
    .filter(({ done }, i) => done && before[i]?.done !== true)
    .map(({ quest }) => quest);
  return {
    state: next,
    rewards: {
      xp: xp + quests.reduce((sum, quest) => sum + quest.reward, 0),
      quests,
    },
  };
}
