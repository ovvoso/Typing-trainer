/**
 * Habitudes de frappe mesurées pendant une partie, pour le coach : touches
 * confondues, temps avant chaque frappe, familles de caractères (majuscules,
 * accents, chiffres…), pauses et corrections. Chaque frappe coûte O(1).
 */

/** Famille d'un caractère attendu. */
export type CharClass =
  "lower" | "upper" | "accent" | "digit" | "punct" | "space";

export const CHAR_CLASSES: readonly CharClass[] = [
  "lower",
  "upper",
  "accent",
  "digit",
  "punct",
  "space",
];

/** Temps cumulé avant les frappes justes (pour une moyenne). */
export interface Timing {
  /** Nombre de frappes mesurées. */
  n: number;
  /** Millisecondes cumulées. */
  ms: number;
}

export interface ClassStat extends Timing {
  attempts: number;
  errors: number;
}

export interface Habits {
  /** Clé : caractère attendu puis caractère tapé (« éè »). */
  readonly confusions: Readonly<Record<string, number>>;
  /** Par touche attendue (minuscule ou « "  " »), frappes justes seulement. */
  readonly timing: Readonly<Record<string, Timing>>;
  readonly classes: Readonly<Partial<Record<CharClass, ClassStat>>>;
  /** Retours arrière. */
  readonly backspaces: number;
  /** Arrêts de plus de `PAUSE_MS` avant une frappe. */
  readonly pauses: number;
  /** Instant de la dernière frappe, ou `null` avant la première. */
  readonly lastKeyAt: number | null;
}

/** Au-delà, l'arrêt est une pause (réflexion, distraction), pas du rythme. */
export const PAUSE_MS = 2000;

export const NO_HABITS: Habits = {
  confusions: {},
  timing: {},
  classes: {},
  backspaces: 0,
  pauses: 0,
  lastKeyAt: null,
};

const UPPER = /^\p{Lu}$/u;
const LETTER = /^\p{L}$/u;
const DIGIT = /^\p{Nd}$/u;

export function charClass(char: string): CharClass {
  if (char === " ") return "space";
  if (DIGIT.test(char)) return "digit";
  if (UPPER.test(char)) return "upper";
  if (LETTER.test(char)) return char < "\u0080" ? "lower" : "accent";
  return "punct";
}

function addTiming(cur: Timing | undefined, ms: number): Timing {
  return { n: (cur?.n ?? 0) + 1, ms: (cur?.ms ?? 0) + ms };
}

/**
 * Ajoute une frappe. `statKey` est la clé de la touche attendue (comme dans
 * la carte des erreurs) ; le temps n'est compté que pour une frappe juste,
 * hors pause et hors première frappe.
 */
export function recordKey(
  habits: Habits,
  expected: string,
  typed: string,
  statKey: string,
  now: number,
): Habits {
  const correct = typed === expected;
  const gap = habits.lastKeyAt === null ? null : now - habits.lastKeyAt;
  const timed = correct && gap !== null && gap <= PAUSE_MS ? gap : null;
  const kind = charClass(expected);
  const cls = habits.classes[kind];
  return {
    confusions: correct
      ? habits.confusions
      : {
          ...habits.confusions,
          [expected + typed]: (habits.confusions[expected + typed] ?? 0) + 1,
        },
    timing:
      timed === null
        ? habits.timing
        : {
            ...habits.timing,
            [statKey]: addTiming(habits.timing[statKey], timed),
          },
    classes: {
      ...habits.classes,
      [kind]: {
        attempts: (cls?.attempts ?? 0) + 1,
        errors: (cls?.errors ?? 0) + (correct ? 0 : 1),
        n: (cls?.n ?? 0) + (timed === null ? 0 : 1),
        ms: (cls?.ms ?? 0) + (timed ?? 0),
      },
    },
    backspaces: habits.backspaces,
    pauses: habits.pauses + (gap !== null && gap > PAUSE_MS ? 1 : 0),
    lastKeyAt: now,
  };
}

export function recordBackspace(habits: Habits): Habits {
  return { ...habits, backspaces: habits.backspaces + 1 };
}
