import type { Heatmap, KeyStat } from "../keyboard/heatmap";
import type { KeyStats } from "../typing/engine";

/**
 * Révision intelligente : repère les touches vraiment fragiles dans la carte
 * des erreurs, puis compose une séance courte qui les fait travailler, d'abord
 * isolées (échauffement), puis dans de vrais mots.
 */

export interface WeakKey {
  key: string;
  /** Taux d'erreur mesuré (erreurs / essais). */
  rate: number;
  /** Taux lissé (base du classement et des poids). */
  score: number;
  attempts: number;
}

/** Essais minimum avant de juger une touche. */
export const MIN_ATTEMPTS = 8;
/** Poids du taux moyen dans le lissage (en nombre d'essais fictifs). */
const PRIOR = 10;
/** Touches travaillées par séance. */
export const REVIEW_KEYS = 4;

function rateOf(stat: KeyStat): number {
  return stat.attempts > 0 ? stat.errors / stat.attempts : 0;
}

/**
 * Touches fragiles, la plus fragile d'abord.
 *
 * Le taux de chaque touche est lissé vers le taux moyen de l'utilisateur :
 * quelques erreurs sur une touche peu tapée pèsent moins que le même taux sur
 * des centaines d'essais. Une touche est fragile quand ce taux lissé dépasse
 * nettement la moyenne (et 4 % au moins) : un bon dactylo n'a pas de faux
 * positifs, un débutant voit d'abord ses pires touches.
 */
export function findWeakKeys(
  heatmap: Readonly<Heatmap>,
  limit = REVIEW_KEYS,
): WeakKey[] {
  let attempts = 0;
  let errors = 0;
  for (const stat of Object.values(heatmap)) {
    attempts += stat.attempts;
    errors += stat.errors;
  }
  const mean = attempts > 0 ? errors / attempts : 0;
  const threshold = Math.max(mean * 1.25, mean + 0.02, 0.04);

  return Object.entries(heatmap)
    .filter(([key, stat]) => key !== " " && stat.attempts >= MIN_ATTEMPTS)
    .map(([key, stat]) => ({
      key,
      rate: rateOf(stat),
      score: (stat.errors + PRIOR * mean) / (stat.attempts + PRIOR),
      attempts: stat.attempts,
    }))
    .filter((k) => k.score >= threshold)
    .sort((a, b) => b.score - a.score || a.key.localeCompare(b.key))
    .slice(0, limit);
}

// ---------------------------------------------------------------------------
// Texte de la séance
// ---------------------------------------------------------------------------

/** Lettres fréquentes qui entourent la touche dans l'échauffement. */
const FILLERS = "aeiurstnlo";
/** Groupes d'échauffement par touche. */
const DRILLS_PER_KEY = 2;
/** Vrais mots après l'échauffement. */
export const REVIEW_WORDS = 22;

type Random = () => number;

function pickChar(chars: string, random: Random): string {
  return chars.charAt(Math.floor(random() * chars.length));
}

/** Petit groupe qui fait taper la touche deux fois (ex. « éré », « aéié »). */
function drill(key: string, random: Random): string {
  const a = pickChar(FILLERS, random);
  return random() < 0.5
    ? `${key}${a}${key}`
    : `${a}${key}${pickChar(FILLERS, random)}${key}`;
}

/**
 * Mots de la séance : l'échauffement, puis des mots du dictionnaire qui
 * contiennent au moins une touche fragile (les plus fragiles plus souvent).
 * Sans assez de mots (chiffres, ponctuation), l'échauffement continue.
 */
export function reviewText(
  weak: readonly WeakKey[],
  pool: readonly string[],
  random: Random = Math.random,
): string[] {
  if (weak.length === 0) return [];
  const out: string[] = [];
  for (const { key } of weak) {
    for (let i = 0; i < DRILLS_PER_KEY; i++) out.push(drill(key, random));
  }

  const max = weak[0]?.score ?? 1;
  const weights = new Map(weak.map((k) => [k.key, k.score / max]));
  const words: string[] = [];
  const cumulative: number[] = [];
  let total = 0;
  for (const word of pool) {
    let weight = 0;
    for (const char of new Set(word.toLowerCase())) {
      weight += weights.get(char) ?? 0;
    }
    if (weight === 0) continue;
    total += weight;
    words.push(word);
    cumulative.push(total);
  }

  let last = "";
  for (let i = 0; i < REVIEW_WORDS; i++) {
    if (words.length < REVIEW_WORDS / 2) {
      out.push(drill(weak[i % weak.length]?.key ?? "", random));
      continue;
    }
    let word = last;
    while (word === last) {
      const r = random() * total;
      const index = cumulative.findIndex((c) => c > r);
      word = words[index === -1 ? words.length - 1 : index] ?? "";
    }
    out.push(word);
    last = word;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Révision ciblée (frappe Pro) : mots ratés et mots des touches fragiles
// ---------------------------------------------------------------------------

/** Mots ratés travaillés par séance ciblée (chacun tapé deux fois). */
export const TARGETED_WORDS = 12;
/** Mots qui contiennent les touches fragiles, ajoutés à la séance ciblée. */
const WEAK_KEY_WORDS = 10;

/**
 * Mélange sans deux mots identiques à la suite, quand c'est possible
 * (Fisher-Yates, puis échanges locaux).
 */
export function shuffleWords(
  words: readonly string[],
  random: Random,
): string[] {
  const out = [...words];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j] ?? "", out[i] ?? ""];
  }
  for (let i = 1; i < out.length; i++) {
    if (out[i] !== out[i - 1]) continue;
    const k = out.findIndex(
      (w, idx) =>
        idx > i &&
        w !== out[i - 1] &&
        out[idx - 1] !== out[i] &&
        out[idx + 1] !== out[i],
    );
    if (k !== -1) [out[i], out[k]] = [out[k] ?? "", out[i] ?? ""];
  }
  return out;
}

/**
 * Séance ciblée : chaque mot raté deux fois, plus des mots du dictionnaire
 * qui font travailler les touches fragiles, le tout mélangé.
 */
export function targetedText(
  missed: readonly string[],
  weak: readonly WeakKey[],
  pool: readonly string[],
  random: Random = Math.random,
): string[] {
  const words = missed.slice(0, TARGETED_WORDS);
  // Les mots de `reviewText` après son échauffement.
  const extra =
    weak.length > 0
      ? reviewText(weak, pool, random)
          .slice(weak.length * DRILLS_PER_KEY)
          .slice(0, WEAK_KEY_WORDS)
      : [];
  return shuffleWords([...words, ...words, ...extra], random);
}

// ---------------------------------------------------------------------------
// Bilan
// ---------------------------------------------------------------------------

export interface KeyReview {
  key: string;
  /** Taux d'erreur avant la séance. */
  before: number;
  /** Taux d'erreur pendant la séance (`null` : touche pas tapée). */
  now: number | null;
  /** Touche tapée sans faute, ou presque, pendant la séance. */
  mastered: boolean;
}

/** Seuil de réussite d'une touche pendant la séance. */
const MASTERED = 0.05;

/** Bilan de chaque touche travaillée : avant, pendant, réussie ou non. */
export function reviewReport(
  weak: readonly WeakKey[],
  session: Readonly<KeyStats>,
): KeyReview[] {
  return weak.map(({ key, rate }) => {
    const stat = session[key];
    const now = stat && stat.attempts > 0 ? rateOf(stat) : null;
    return {
      key,
      before: rate,
      now,
      mastered: now !== null && now <= MASTERED,
    };
  });
}
