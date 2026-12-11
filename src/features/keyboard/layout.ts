/**
 * Dispositions de clavier décrites en données : touches, caractères produits
 * et doigt conseillé. AZERTY (France), BÉPO et QWERTY (États-Unis).
 */

import type { Locale, Text } from "../../shared/i18n";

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

export const FINGER_LABELS: Readonly<Record<Finger, Text>> = {
  "left-pinky": { fr: "auriculaire gauche", en: "left pinky" },
  "left-ring": { fr: "annulaire gauche", en: "left ring finger" },
  "left-middle": { fr: "majeur gauche", en: "left middle finger" },
  "left-index": { fr: "index gauche", en: "left index finger" },
  thumb: { fr: "pouce", en: "thumb" },
  "right-index": { fr: "index droit", en: "right index finger" },
  "right-middle": { fr: "majeur droit", en: "right middle finger" },
  "right-ring": { fr: "annulaire droit", en: "right ring finger" },
  "right-pinky": { fr: "auriculaire droit", en: "right pinky" },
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

export type LayoutId = "azerty" | "bepo" | "qwerty";

export interface Layout {
  id: LayoutId;
  name: string;
  rows: readonly (readonly KeyDef[])[];
  /** Décalage de chaque rangée, en touches (QWERTY : pas de touche « < »). */
  offsets?: readonly number[];
  space: KeyDef;
  /**
   * Touches mortes : caractère → [caractère de la touche morte, lettre qui
   * suit]. Une lettre « espace » donne le signe seul (ex. « ' » en QWERTY
   * international) : cette entrée l'emporte alors sur la touche directe.
   */
  dead: Readonly<Record<string, { key: string; letter: string }>>;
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

type DeadMap = Record<string, { key: string; letter: string }>;

/** Ajoute `key` + lettre → caractère, en minuscule et en majuscule. */
function compose(
  out: DeadMap,
  key: string,
  table: Readonly<Record<string, string>>,
) {
  for (const [letter, char] of Object.entries(table)) {
    out[char] = { key, letter };
    out[char.toUpperCase()] = { key, letter: letter.toUpperCase() };
  }
}

const CIRCUMFLEX = { a: "â", e: "ê", i: "î", o: "ô", u: "û" };
const DIAERESIS = { e: "ë", i: "ï", u: "ü", y: "ÿ" };

/** Touches mortes « ^ » (circonflexe) et « ¨ » (tréma). */
function frenchDeadKeys(): DeadMap {
  const out: DeadMap = {};
  compose(out, "^", CIRCUMFLEX);
  compose(out, "¨", DIAERESIS);
  return out;
}

/**
 * QWERTY international : « ' », « ` », « ^ » et « " » sont des touches
 * mortes ; suivies d'une espace, elles donnent le signe seul.
 */
function internationalDeadKeys(): DeadMap {
  const out: DeadMap = {};
  compose(out, "'", { e: "é", c: "ç" });
  compose(out, "`", { a: "à", e: "è", u: "ù" });
  compose(out, "^", CIRCUMFLEX);
  compose(out, '"', DIAERESIS);
  for (const sign of ["'", "`", "^", '"', "~"]) {
    out[sign] = { key: sign, letter: " " };
  }
  return out;
}

export const AZERTY: Layout = {
  id: "azerty",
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
  dead: frenchDeadKeys(),
};

/** BÉPO : disposition française ergonomique (é, è, à, ê en accès direct). */
export const BEPO: Layout = {
  id: "bepo",
  name: "BÉPO",
  rows: [
    row(
      '$"«»()@+-/*=%',
      "#1234567890°`",
      [LP, LP, LR, LM, LI, LI, RI, RI, RM, RR, RP, RP, RP],
      "  <>[]",
    ),
    row(
      "bépoè^vdljzw",
      "     !      ",
      [LP, LR, LM, LI, LI, RI, RI, RM, RR, RP, RP, RP],
      "| &œ",
    ),
    row(
      "auie,ctsrnmç",
      "    ;       ",
      [LP, LR, LM, LI, LI, RI, RI, RM, RR, RP, RP, RP],
      "æù¨€",
    ),
    row(
      "êàyx.k'qghf",
      "    : ?    ",
      [LP, LP, LR, LM, LI, LI, RI, RI, RM, RR, RP],
      "  {}",
    ),
  ],
  space: { id: " ", base: " ", altGr: "_", finger: "thumb" },
  dead: frenchDeadKeys(),
};

/** QWERTY international (États-Unis) : accents par touches mortes. */
export const QWERTY: Layout = {
  id: "qwerty",
  name: "QWERTY",
  offsets: [0, 0, 0, 1],
  rows: [
    row("`1234567890-=", "~!@#$%^&*()_+", [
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
      RP,
      RP,
    ]),
    row("qwertyuiop[]", "          {}", [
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
    row("asdfghjkl;'\\", '         :"|', [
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
    row("zxcvbnm,./", "       <>?", [LP, LR, LM, LI, LI, RI, RI, RM, RR, RP]),
  ],
  space: { id: " ", base: " ", finger: "thumb" },
  dead: internationalDeadKeys(),
};

export const LAYOUTS: Readonly<Record<LayoutId, Layout>> = {
  azerty: AZERTY,
  bepo: BEPO,
  qwerty: QWERTY,
};

/** Une touche, avec ou sans Maj / AltGr. */
export interface Press {
  key: KeyDef;
  shift: boolean;
  /** AltGr à maintenir (ex. « @ », « { »). */
  altGr?: boolean;
}

/** Ce qu'il faut presser pour obtenir un caractère. */
export interface KeyStroke extends Press {
  /** Touche morte à presser avant (ex. ^ pour « ê »). */
  dead?: Press;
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

  // Touches mortes, résolues sur les touches directes.
  const composed = new Map<string, KeyStroke>();
  for (const [char, { key, letter }] of Object.entries(layout.dead)) {
    const deadPress = index.get(key);
    const letterPress = index.get(letter);
    const alone = letter === " ";
    if (!deadPress || !letterPress || (index.has(char) && !alone)) continue;
    composed.set(char, { ...letterPress, dead: deadPress });
  }
  for (const [char, stroke] of composed) index.set(char, stroke);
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
  return index.get(char) ?? null;
}

/** Nom affiché d'une touche. */
export function keyName(key: KeyDef, locale: Locale = "fr"): string {
  if (key.id !== " ") return key.base;
  return locale === "en" ? "space" : "espace";
}

/** Nom de la touche Maj. */
export const SHIFT: Text = { fr: "Maj", en: "Shift" };

/** « AltGr + i », « Maj + ^ », « ' »… (sans préciser la main). */
export function pressLabel(press: Press, locale: Locale = "fr"): string {
  const name = keyName(press.key, locale);
  if (press.altGr) return `AltGr + ${name}`;
  return press.shift ? `${SHIFT[locale]} + ${name}` : name;
}

/** Main qui tient Maj : toujours celle opposée au doigt qui frappe. */
export function shiftSide(finger: Finger): "gauche" | "droite" {
  return finger.startsWith("left") ? "droite" : "gauche";
}

/** « Maj droite », « Left Shift » : la touche Maj de la main opposée. */
export function shiftLabel(finger: Finger, locale: Locale = "fr"): string {
  const left = shiftSide(finger) === "gauche";
  return locale === "en"
    ? `${left ? "Left" : "Right"} Shift`
    : `Maj ${left ? "gauche" : "droite"}`;
}
