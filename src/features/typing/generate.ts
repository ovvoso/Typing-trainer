import { localeStore } from "../../shared/i18n";
import { createPreference } from "../../shared/storage";
import { enWords, frWords, frWordsAccents } from "./words";

export type Lang = "fr" | "en";

/** Option « accents » (français), activée par défaut et mémorisée. */
export const accentsPreference = createPreference(
  "accents",
  // Les accents s'apprennent dans leur chapitre : désactivés au départ.
  "false",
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

const savedLang = createPreference(
  "lang",
  "",
  (value): value is Lang => value === "fr" || value === "en",
);

/**
 * Langue des mots de l'entraînement, mémorisée entre les visites. Tant
 * qu'elle n'a pas été choisie, c'est celle de l'interface.
 */
export const langPreference = {
  load: (): Lang => savedLang.load() || localeStore.get(),
  save: (lang: Lang) => {
    savedLang.save(lang);
  },
};

/** Dictionnaire utilisé pour une langue et l'option « accents ». */
export function wordPool(lang: Lang, accents: boolean): readonly string[] {
  if (lang === "en") return EN;
  return accents ? FR_ACCENTED : FR_PLAIN;
}

/** Texte d'une leçon : touches autorisées, nouvelles touches, vrais mots. */
export interface LessonText {
  keys: string;
  newKeys: string;
  /** Vrais mots composés uniquement des touches autorisées. */
  words?: boolean;
  /** Une partie des mots commence par une majuscule (touche Maj). */
  capitals?: boolean | "all";
  /** Mots imposés (thème, adresses, code…) à la place du dictionnaire. */
  list?: readonly string[];
  /**
   * Textes suivis (dictées, citations) : recopiés tels quels, en entier,
   * jusqu'à atteindre le nombre de mots demandé.
   */
  texts?: readonly string[];
}

/** Part des mots en majuscule dans une leçon « Majuscules ». */
const CAPITALS_RATE = 0.45;

export interface GenerateOptions {
  lang?: Lang;
  punctuation?: boolean;
  accents?: boolean;
  numbers?: boolean;
  lesson?: LessonText | null;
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

/** Groupes de lettres pour les touches données (révision, coach). */
export function drillGroups(
  keys: string,
  newKeys: string,
  count: number,
): string[] {
  return generateDrill(keys, newKeys, count);
}

/** Taille minimale d'une liste de mots pour éviter les répétitions. */
const MIN_LESSON_POOL = 12;
const lessonPools = new Map<string, readonly string[]>();

/** Mots écrits uniquement avec les touches autorisées (mis en cache). */
export function lessonWordPool(
  keys: string,
  lang: Lang = "fr",
): readonly string[] {
  const cacheKey = `${lang}:${keys}`;
  let pool = lessonPools.get(cacheKey);
  if (!pool) {
    const allowed = new Set(keys);
    pool = (lang === "en" ? EN : FR_ACCENTED).filter((word) =>
      Array.from(word).every((char) => allowed.has(char)),
    );
    lessonPools.set(cacheKey, pool);
  }
  return pool;
}

/**
 * Textes suivis, à partir d'un texte tiré au hasard : on enchaîne les textes
 * entiers (jamais coupés) jusqu'à avoir au moins `count` mots.
 */
function generateTextWords(texts: readonly string[], count: number): string[] {
  const out: string[] = [];
  const start = Math.floor(Math.random() * texts.length);
  for (let i = 0; i < texts.length && out.length < count; i++) {
    const text = texts[(start + i) % texts.length] ?? "";
    out.push(...text.split(/\s+/).filter(Boolean));
  }
  return out;
}

/** Vrais mots d'une leçon : les nouvelles touches sortent plus souvent. */
function generateLessonWords(
  lesson: LessonText,
  count: number,
  lang: Lang,
): string[] {
  const pool = lesson.list ?? lessonWordPool(lesson.keys, lang);
  if (!lesson.list && pool.length < MIN_LESSON_POOL) {
    return generateDrill(lesson.keys, lesson.newKeys, count);
  }
  const focus: Record<string, number> = {};
  for (const key of lesson.newKeys) focus[key] = 1;
  const next = createWeightedPicker(pool, focus);
  const out: string[] = [];
  let last = "";
  for (let i = 0; i < count; i++) {
    let w = next();
    while (w === last && pool.length > 1) w = next();
    out.push(w);
    last = w;
  }
  return out;
}

/** Génère `count` mots selon les options (accents / ponctuation / leçon). */
export function generateWords(
  count: number,
  opts: GenerateOptions = {},
): string[] {
  if (opts.lesson?.texts) return generateTextWords(opts.lesson.texts, count);
  if (opts.lesson && !opts.lesson.words) {
    return generateDrill(opts.lesson.keys, opts.lesson.newKeys, count);
  }

  const lessonWords = opts.lesson
    ? generateLessonWords(opts.lesson, count, opts.lang ?? "fr")
    : null;
  const pool = wordPool(opts.lang ?? "fr", !!opts.accents);

  const hasFocus = opts.focus && Object.keys(opts.focus).length > 0;
  let index = 0;
  const next = lessonWords
    ? () => lessonWords[index++ % lessonWords.length] ?? ""
    : opts.focus && hasFocus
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
    while (w === last && pool.length > 1 && !lessonWords) w = next();
    out.push(w);
    last = w;
  }

  const capitals = opts.lesson?.capitals;
  const cased =
    capitals === "all"
      ? out.map((w) => w.toUpperCase())
      : capitals
        ? out.map((w) => (Math.random() < CAPITALS_RATE ? cap(w) : w))
        : out;
  return opts.punctuation ? punctuate(cased) : cased;
}
