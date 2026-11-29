import { enWords, frWords, frWordsAccents } from "../data/words";

export type Lang = "fr" | "en";

export interface GenerateOptions {
  lang?: Lang;
  punctuation?: boolean;
  accents?: boolean;
  numbers?: boolean;
  lesson?: { keys: string; newKeys: string } | null;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/** Nombre aléatoire de 1 à 4 chiffres (sans zéro en tête). */
function randNumber(): string {
  const len = 1 + Math.floor(Math.random() * 4);
  let s = String(1 + Math.floor(Math.random() * 9));
  for (let i = 1; i < len; i++) s += Math.floor(Math.random() * 10);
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
function punctuate(words: string[]): string[] {
  const out = [...words];
  if (out.length === 0) return out;

  out[0] = cap(out[0]);
  let sentenceStart = 0;

  for (let i = 0; i < out.length; i++) {
    const isLast = i === out.length - 1;
    const r = Math.random();

    if (isLast) {
      out[i] += endMark().trimStart();
      continue;
    }

    // Fin de phrase (au moins 3 mots depuis le début de la phrase).
    if (r < 0.04 && i - sentenceStart >= 3) {
      out[i] += endMark().trimStart();
      out[i + 1] = cap(out[i + 1]);
      sentenceStart = i + 1;
    } else if (r < 0.14) {
      out[i] += ",";
    } else if (r < 0.17) {
      out[i] += " :";
    } else if (r < 0.19) {
      out[i] = `"${out[i]}"`;
    } else if (r < 0.21) {
      out[i] = `(${out[i]})`;
    }
  }
  return out;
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
      g += src[Math.floor(Math.random() * src.length)];
    }
    out.push(g);
  }
  return out;
}

/** Génère `count` mots selon les options (accents / ponctuation / leçon). */
export function generateWords(count: number, opts: GenerateOptions = {}): string[] {
  if (opts.lesson) {
    return generateDrill(opts.lesson.keys, opts.lesson.newKeys, count);
  }

  const pool =
    opts.lang === "en"
      ? enWords
      : opts.accents
        ? [...frWords, ...frWordsAccents]
        : frWords;

  const out: string[] = [];
  let last = "";
  for (let i = 0; i < count; i++) {
    // ~20% de jetons "chiffres" quand l'option est active.
    if (opts.numbers && Math.random() < 0.2) {
      out.push(randNumber());
      last = "";
      continue;
    }
    let w = pick(pool);
    while (w === last && pool.length > 1) w = pick(pool);
    out.push(w);
    last = w;
  }

  return opts.punctuation ? punctuate(out) : out;
}
