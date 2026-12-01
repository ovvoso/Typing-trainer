/**
 * Disposition AZERTY (France) décrite en données : touches, caractères
 * produits et doigt conseillé. Une autre disposition (BÉPO, QWERTY…) pourra
 * être ajoutée en décrivant simplement ses rangées.
 */

export type Finger =
  | "left-pinky"
  | "left-ring"
  | "left-middle"
  | "left-index"
  | "thumb"
  | "right-index"
  | "right-middle"
  | "right-ring"
  | "right-pinky";

export const FINGER_LABELS: Readonly<Record<Finger, string>> = {
  "left-pinky": "auriculaire gauche",
  "left-ring": "annulaire gauche",
  "left-middle": "majeur gauche",
  "left-index": "index gauche",
  thumb: "pouce",
  "right-index": "index droit",
  "right-middle": "majeur droit",
  "right-ring": "annulaire droit",
  "right-pinky": "auriculaire droit",
};

export interface KeyDef {
  /** Identifiant stable de la touche (son caractère de base). */
  id: string;
  /** Caractère produit sans Maj. */
  base: string;
  /** Caractère produit avec Maj (absent si identique à la majuscule de `base`). */
  shift?: string;
  /** Caractère produit avec AltGr (ex. « @ » sur la touche « à »). */
  altGr?: string;
  finger: Finger;
}

export interface Layout {
  name: string;
  rows: readonly (readonly KeyDef[])[];
  space: KeyDef;
  /** Touches mortes : caractère composé → [touche morte (avec Maj ?), lettre]. */
  dead: Readonly<
    Record<string, { key: string; shift: boolean; letter: string }>
  >;
}

/** Caractère à la position `i`, sauf espace (= rien sur cette touche). */
function charAt(chars: readonly string[], i: number): string | undefined {
  const char = chars[i];
  return char === " " ? undefined : char;
}

function row(
  keys: string,
  shifts: string | null,
  fingers: readonly Finger[],
  altGrs = "",
): KeyDef[] {
  const chars = Array.from(keys);
  const shiftChars = shifts === null ? [] : Array.from(shifts);
  const altGrChars = Array.from(altGrs);
  return chars.map((base, i) => {
    const finger = fingers[i];
    if (finger === undefined)
      throw new Error(`Doigt manquant pour « ${base} »`);
    const key: KeyDef = { id: base, base, finger };
    const shift = charAt(shiftChars, i);
    const altGr = charAt(altGrChars, i);
    if (shift !== undefined) key.shift = shift;
    if (altGr !== undefined) key.altGr = altGr;
    return key;
  });
}

const LP = "left-pinky";
const LR = "left-ring";
const LM = "left-middle";
const LI = "left-index";
const RI = "right-index";
const RM = "right-middle";
const RR = "right-ring";
const RP = "right-pinky";

function deadKeys(): Layout["dead"] {
  const out: Record<string, { key: string; shift: boolean; letter: string }> =
    {};
  const circumflex: Record<string, string> = {
    a: "â",
    e: "ê",
    i: "î",
    o: "ô",
    u: "û",
  };
  const diaeresis: Record<string, string> = { e: "ë", i: "ï", u: "ü", y: "ÿ" };
  for (const [letter, char] of Object.entries(circumflex)) {
    out[char] = { key: "^", shift: false, letter };
    out[char.toUpperCase()] = {
      key: "^",
      shift: false,
      letter: letter.toUpperCase(),
    };
  }
  for (const [letter, char] of Object.entries(diaeresis)) {
    out[char] = { key: "^", shift: true, letter };
    out[char.toUpperCase()] = {
      key: "^",
      shift: true,
      letter: letter.toUpperCase(),
    };
  }
  return out;
}

export const AZERTY: Layout = {
  name: "AZERTY",
  rows: [
    row(
      "²&é\"'(-è_çà)=",
      " 1234567890°+",
      [LP, LP, LR, LM, LI, LI, RI, RI, RM, RR, RP, RP, RP],
      "  ~#{[|`\\^@]}",
    ),
    row(
      "azertyuiop^$",
      "          ¨£",
      [LP, LR, LM, LI, LI, RI, RI, RM, RR, RP, RP, RP],
      "  €",
    ),
    row("qsdfghjklmù*", "          %µ", [
      LP,
      LR,
      LM,
      LI,
      LI,
      RI,
      RI,
      RM,
      RR,
      RP,
      RP,
      RP,
    ]),
    row("<wxcvbn,;:!", ">      ?./§", [
      LP,
      LP,
      LR,
      LM,
      LI,
      LI,
      RI,
      RI,
      RM,
      RR,
      RP,
    ]),
  ],
  space: { id: " ", base: " ", finger: "thumb" },
  dead: deadKeys(),
};

/** Ce qu'il faut presser pour obtenir un caractère. */
export interface KeyStroke {
  key: KeyDef;
  shift: boolean;
  /** AltGr à maintenir (ex. « @ », « { »). */
  altGr?: boolean;
  /** Touche morte à presser avant (ex. ^ pour « ê »). */
  dead?: { key: KeyDef; shift: boolean };
}

/** Index caractère → touche, construit une fois par disposition. */
function buildIndex(layout: Layout): Map<string, KeyStroke> {
  const index = new Map<string, KeyStroke>();
  const all = [...layout.rows.flat(), layout.space];
  for (const key of all) {
    index.set(key.base, { key, shift: false });
    if (key.shift !== undefined) index.set(key.shift, { key, shift: true });
    if (key.altGr !== undefined && !index.has(key.altGr)) {
      index.set(key.altGr, { key, shift: false, altGr: true });
    }
    const upper = key.base.toUpperCase();
    if (key.shift === undefined && upper !== key.base && !index.has(upper)) {
      index.set(upper, { key, shift: true });
    }
  }
  return index;
}

const indexes = new WeakMap<Layout, ReturnType<typeof buildIndex>>();

/** Touche(s) à presser pour taper `char`, ou `null` si la disposition ne le permet pas. */
export function strokeFor(
  char: string,
  layout: Layout = AZERTY,
): KeyStroke | null {
  let index = indexes.get(layout);
  if (!index) {
    index = buildIndex(layout);
    indexes.set(layout, index);
  }

  const direct = index.get(char);
  if (direct) return direct;

  const dead = layout.dead[char];
  if (!dead) return null;
  const letter = index.get(dead.letter);
  const deadKey = index.get(dead.key);
  if (!letter || !deadKey) return null;
  return {
    key: letter.key,
    shift: letter.shift,
    dead: { key: deadKey.key, shift: dead.shift },
  };
}

/** Main qui tient Maj : toujours celle opposée au doigt qui frappe. */
export function shiftSide(finger: Finger): "gauche" | "droite" {
  return finger.startsWith("left") ? "droite" : "gauche";
}
