import { createPreference } from "../../shared/storage";
import { enWords, frWords, frWordsAccents } from "./words";

export type Lang = "fr" | "en";

/** Option « accents » (français), activée par défaut et mémorisée. */
export const accentsPreference = createPreference(
  "accents",
  "true",
  (value): value is "true" | "false" => value === "true" || value === "false",
);

/**
 * Retire accents, cédilles et trémas, et décompose les ligatures
 * (« cœur » → « coeur »). Sert quand l'option « accents » est désactivée.
 */
export function stripAccents(word: string): string {
  return word
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/œ/g, "oe")
    .replace(/Œ/g, "OE")
    .replace(/æ/g, "ae")
    .replace(/Æ/g, "AE");
}

/** Liste sans doublons, normalisée en NFC (la forme que produit le clavier). */
function uniqueWords(words: readonly string[]): readonly string[] {
  return [...new Set(words.map((w) => w.normalize("NFC")))];
}

// Calculés une seule fois au chargement du module.
const FR_PLAIN = uniqueWords(frWords.map(stripAccents));
const FR_ACCENTED = uniqueWords([...frWords, ...frWordsAccents]);
const EN = uniqueWords(enWords);

/** Langue choisie par l'utilisateur, mémorisée entre les visites. */
export const langPreference = createPreference(
  "lang",
  "fr",
  (value): value is Lang => value === "fr" || value === "en",
);

export interface GenerateOptions {
  lang?: Lang;
  punctuation?: boolean;
  accents?: boolean;
  numbers?: boolean;
  lesson?: { keys: string; newKeys: string } | null;
  /**
   * Touches à travailler (minuscule ou " ") → poids entre 0 et 1.
   * Les mots qui les contiennent sortent plus souvent.
   */
  focus?: Readonly<Record<string, number>> | null;
}

/** Bonus de poids d'un mot par touche ciblée qu'il contient (poids 1 = ×5). */
const FOCUS_STRENGTH = 4;

/**
 * Crée un tirage pondéré sur `pool` : un mot pèse
 * 1 + FOCUS_STRENGTH × (somme des poids de ses lettres distinctes ciblées).
 * Les poids cumulés sont calculés une fois, puis chaque tirage est en O(log n).
 */
export function createWeightedPicker(
  pool: readonly string[],
  focus: Readonly<Record<string, number>>,
): () => string {
  const cumulative: number[] = [];
  let total = 0;
  for (const word of pool) {
    let bonus = 0;
    for (const char of new Set(word.toLowerCase())) bonus += focus[char] ?? 0;
    total += 1 + FOCUS_STRENGTH * bonus;
    cumulative.push(total);
  }

  return () => {
    const r = Math.random() * total;
    let lo = 0;
    let hi = cumulative.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if ((cumulative[mid] ?? 0) > r) hi = mid;
      else lo = mid + 1;
    }
    const word = pool[lo];
    if (word === undefined) throw new Error("tirage sur un tableau vide");
    return word;
  };
}

function pick<T>(arr: readonly T[]): T {
  const item = arr[Math.floor(Math.random() * arr.length)];
  if (item === undefined) throw new Error("pick() appelé sur un tableau vide");
  return item;
}

/** Nombre aléatoire de 1 à 4 chiffres (sans zéro en tête). */
function randNumber(): string {
  const len = 1 + Math.floor(Math.random() * 4);
  let s = String(1 + Math.floor(Math.random() * 9));
  for (let i = 1; i < len; i++) s += String(Math.floor(Math.random() * 10));
  return s;
}

function cap(w: string): string {
  return w.charAt(0).toUpperCase() + w.slice(1);
}

function endMark(): string {
  const r = Math.random();
  if (r < 0.75) return ".";
  if (r < 0.9) return " ?";
  return " !";
}

/** Ajoute majuscules, virgules et ponctuation de fin à une liste de mots. */
function punctuate(words: readonly string[]): string[] {
  let sentenceStart = 0;

  return words.map((word, i) => {
    const w = i === sentenceStart ? cap(word) : word;

    if (i === words.length - 1) return w + endMark().trimStart();

    const r = Math.random();
    // Fin de phrase (au moins 3 mots depuis le début de la phrase).
    if (r < 0.04 && i - sentenceStart >= 3) {
      sentenceStart = i + 1;
      return w + endMark().trimStart();
    }
    if (r < 0.14) return `${w},`;
    if (r < 0.17) return `${w} :`;
    if (r < 0.19) return `"${w}"`;
    if (r < 0.21) return `(${w})`;
    return w;
  });
}

/** Groupes de lettres aléatoires (drills) à partir des touches autorisées. */
function generateDrill(keys: string, newKeys: string, count: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    const len = 3 + Math.floor(Math.random() * 3); // 3 à 5 lettres
    let g = "";
    for (let j = 0; j < len; j++) {
      // On privilégie les nouvelles touches pour bien les travailler.
      const src = newKeys && Math.random() < 0.55 ? newKeys : keys;
      g += src.charAt(Math.floor(Math.random() * src.length));
    }
    out.push(g);
  }
  return out;
}

/** Génère `count` mots selon les options (accents / ponctuation / leçon). */
export function generateWords(
  count: number,
  opts: GenerateOptions = {},
): string[] {
  if (opts.lesson) {
    return generateDrill(opts.lesson.keys, opts.lesson.newKeys, count);
  }

  const pool = opts.lang === "en" ? EN : opts.accents ? FR_ACCENTED : FR_PLAIN;

  const hasFocus = opts.focus && Object.keys(opts.focus).length > 0;
  const next =
    opts.focus && hasFocus
      ? createWeightedPicker(pool, opts.focus)
      : () => pick(pool);

  const out: string[] = [];
  let last = "";
  for (let i = 0; i < count; i++) {
    // ~20% de jetons "chiffres" quand l'option est active.
    if (opts.numbers && Math.random() < 0.2) {
      out.push(randNumber());
      last = "";
      continue;
    }
    let w = next();
    while (w === last && pool.length > 1) w = next();
    out.push(w);
    last = w;
  }

  return opts.punctuation ? punctuate(out) : out;
}
