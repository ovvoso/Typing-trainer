/**
 * Parcours des leçons, organisé en chapitres. Les trois premiers chapitres
 * (les rangées du clavier) suivent la disposition choisie ; les suivants
 * (mots, textes, symboles) sont les mêmes pour toutes.
 *
 * Les identifiants `l1` à `l9` viennent de l'ancienne liste : ils sont
 * conservés pour garder la progression déjà enregistrée.
 */

import { LAYOUTS, type LayoutId } from "../keyboard/layout";
import type { Text } from "../../shared/i18n";
import type { ContentId } from "./content";

export { PASS_ACCURACY, passAccuracy, passes, starsFor } from "./scoring";

export type LessonKind =
  /** Groupes de lettres pour mémoriser de nouvelles touches. */
  | "drill"
  /** Vrais mots, limités aux touches déjà apprises. */
  | "words"
  /** Contrôle de fin de chapitre. */
  | "test"
  /** Objectif de vitesse. */
  | "speed"
  /** Guide sans chrono : placer ses mains sur le clavier. */
  | "guide";

export interface Lesson {
  id: string;
  name: Text;
  kind: LessonKind;
  /** Toutes les touches autorisées (cumulatif). */
  keys: string;
  /** Touches introduites par la leçon (travaillées plus souvent). */
  newKeys: string;
  /** Vrais mots plutôt que des groupes de lettres. */
  words?: boolean;
  /** Majuscules et ponctuation. */
  punctuation?: boolean;
  /**
   * Majuscules (Maj) : `"all"` pour des mots entiers en capitales,
   * `true` pour une majuscule en début de mot.
   */
  capitals?: boolean | "all";
  numbers?: boolean;
  /** Nombre de mots à taper. */
  length: number;
  /** Vitesse visée pour la 2e étoile (la 3e demande 40 % de plus). */
  targetWpm: number;
  /** Vitesse minimale pour valider (tests et objectifs de vitesse). */
  minWpm?: number;
  /** Précision minimale pour valider (examens de parcours) ; sinon 90 %. */
  minAccuracy?: number;
  /** Mots imposés ou textes suivis (chargés avec la page des leçons). */
  content?: ContentId;
  /**
   * Mots toujours français, même en anglais (leçons sur les accents) ;
   * sinon les mots suivent la langue de l'interface.
   */
  french?: true;
}

export type ChapterColor =
  | "green"
  | "blue"
  | "purple"
  | "pink"
  | "orange"
  | "teal"
  | "indigo"
  | "red"
  | "yellow";

export interface Chapter {
  id: string;
  title: Text;
  /** Une ligne : ce que le chapitre fait apprendre. */
  goal: Text;
  color: ChapterColor;
  lessons: Lesson[];
}

/** Adresse du défi légendaire d'un chapitre : `#/lecons/legende-<chapitre>`. */
export const LEGEND_PREFIX = "legende-";

const LETTERS = "abcdefghijklmnopqrstuvwxyz";
const ACCENTS = "éèàùçâêîôûëï";
const FULL = `${LETTERS}${ACCENTS}`;
const DIGITS = "1234567890";
const UPPER = LETTERS.toUpperCase();
/** Mots du vocabulaire (accents, apostrophe, trait d'union). */
const WORD_KEYS = `${FULL}-'`;
const NAME_KEYS = `${WORD_KEYS}${UPPER}`;
/** Textes suivis : phrases complètes. */
const TEXT_KEYS = `${FULL}${UPPER}${DIGITS} .,;:!?'"()-`;
const NUMBER_KEYS = `${FULL}${DIGITS},/%`;
const DIGITAL_KEYS = `${LETTERS}${UPPER}${DIGITS}@._-/:#`;
const CODE_KEYS = `${TEXT_KEYS}{}[]<>=+*/_&|`;

const DRILL = 20;
const WORDS = 25;
const TEST = 30;

/** Nouvelles touches, en groupes de lettres. */
function drill(
  id: string,
  name: Text,
  keys: string,
  newKeys: string,
  targetWpm: number,
): Lesson {
  return { id, name, kind: "drill", keys, newKeys, length: DRILL, targetWpm };
}

/** Vrais mots écrits avec les touches connues. */
function words(
  id: string,
  name: Text,
  keys: string,
  targetWpm: number,
  extra: Partial<Lesson> = {},
): Lesson {
  return {
    id,
    name,
    kind: "words",
    keys,
    newKeys: "",
    words: true,
    length: WORDS,
    targetWpm,
    ...extra,
  };
}

/** Contrôle de fin de chapitre : précision et vitesse minimale. */
function test(
  id: string,
  name: Text,
  keys: string,
  minWpm: number,
  extra: Partial<Lesson> = {},
): Lesson {
  return {
    id,
    name,
    kind: "test",
    keys,
    newKeys: "",
    words: true,
    length: TEST,
    targetWpm: Math.round(minWpm * 1.4),
    minWpm,
    ...extra,
  };
}

/** Objectif de vitesse sur un texte varié. */
function speed(wpm: number): Lesson {
  return {
    id: `speed-${wpm}`,
    name: {
      fr: `Objectif ${String(wpm)} mots par minute`,
      en: `Goal: ${String(wpm)} words per minute`,
    },
    kind: "speed",
    keys: FULL,
    newKeys: "",
    words: true,
    length: 40,
    targetWpm: Math.round(wpm * 1.15),
    minWpm: wpm,
  };
}

/** Leçon à mots imposés ou à textes suivis (voir content.ts). */
function content(
  id: string,
  name: Text,
  contentId: ContentId,
  keys: string,
  targetWpm: number,
  extra: Partial<Lesson> = {},
): Lesson {
  return {
    id,
    name,
    kind: "words",
    keys,
    newKeys: "",
    words: true,
    content: contentId,
    length: WORDS,
    targetWpm,
    ...extra,
  };
}

/** Contrôle sur un contenu imposé. */
function contentTest(
  id: string,
  name: Text,
  contentId: ContentId,
  keys: string,
  minWpm: number,
  extra: Partial<Lesson> = {},
): Lesson {
  return {
    ...test(id, name, keys, minWpm),
    content: contentId,
    ...extra,
  };
}

/** Touches introduites par une leçon, et doigts qui les tapent. */
type Step = readonly [fingers: Text, keys: string];

/**
 * Apprentissage des rangées pour une disposition : 5 étapes pour la rangée
 * de repos, 6 pour celle du haut, 3 pour celle du bas. Les identifiants des
 * leçons sont les mêmes pour toutes les dispositions (progression partagée).
 */
interface AlphabetPlan {
  home: readonly [Step, Step, Step, Step, Step];
  top: readonly [Step, Step, Step, Step, Step, Step];
  bottom: readonly [Step, Step, Step];
}

const PLANS: Readonly<Record<LayoutId, AlphabetPlan>> = {
  azerty: {
    home: [
      [{ fr: "Index", en: "Index fingers" }, "fj"],
      [{ fr: "Index", en: "Index fingers" }, "gh"],
      [{ fr: "Majeurs", en: "Middle fingers" }, "dk"],
      [{ fr: "Annulaires", en: "Ring fingers" }, "sl"],
      [{ fr: "Auriculaires", en: "Little fingers" }, "qm"],
    ],
    top: [
      [{ fr: "Majeur gauche", en: "Left middle finger" }, "e"],
      [{ fr: "Majeur droit", en: "Right middle finger" }, "i"],
      [{ fr: "Index", en: "Index fingers" }, "ru"],
      [{ fr: "Index", en: "Index fingers" }, "ty"],
      [{ fr: "Annulaires", en: "Ring fingers" }, "zo"],
      [{ fr: "Auriculaires", en: "Little fingers" }, "ap"],
    ],
    bottom: [
      [{ fr: "Bas gauche", en: "Bottom left" }, "cv"],
      [{ fr: "Index", en: "Index fingers" }, "bn"],
      [{ fr: "Bas gauche", en: "Bottom left" }, "wx"],
    ],
  },
  bepo: {
    home: [
      [{ fr: "Index", en: "Index fingers" }, "et"],
      [{ fr: "Index", en: "Index fingers" }, ",c"],
      [{ fr: "Majeurs", en: "Middle fingers" }, "is"],
      [{ fr: "Annulaires", en: "Ring fingers" }, "ur"],
      [{ fr: "Auriculaires", en: "Little fingers" }, "anm"],
    ],
    top: [
      [{ fr: "Majeur gauche", en: "Left middle finger" }, "p"],
      [{ fr: "Majeur droit", en: "Right middle finger" }, "d"],
      [{ fr: "Index", en: "Index fingers" }, "ov"],
      [{ fr: "Annulaires", en: "Ring fingers" }, "él"],
      [{ fr: "Auriculaires", en: "Little fingers" }, "bj"],
      [{ fr: "Auriculaire droit", en: "Right little finger" }, "zw"],
    ],
    bottom: [
      [{ fr: "Bas gauche", en: "Bottom left" }, "yx"],
      [{ fr: "Index", en: "Index fingers" }, "kq"],
      [{ fr: "Bas droit", en: "Bottom right" }, "ghf"],
    ],
  },
  qwerty: {
    home: [
      [{ fr: "Index", en: "Index fingers" }, "fj"],
      [{ fr: "Index", en: "Index fingers" }, "gh"],
      [{ fr: "Majeurs", en: "Middle fingers" }, "dk"],
      [{ fr: "Annulaires", en: "Ring fingers" }, "sl"],
      [{ fr: "Auriculaires", en: "Little fingers" }, "a;"],
    ],
    top: [
      [{ fr: "Majeur gauche", en: "Left middle finger" }, "e"],
      [{ fr: "Majeur droit", en: "Right middle finger" }, "i"],
      [{ fr: "Index", en: "Index fingers" }, "ru"],
      [{ fr: "Index", en: "Index fingers" }, "ty"],
      [{ fr: "Annulaires", en: "Ring fingers" }, "wo"],
      [{ fr: "Auriculaires", en: "Little fingers" }, "qp"],
    ],
    bottom: [
      [{ fr: "Bas gauche", en: "Bottom left" }, "cv"],
      [{ fr: "Index", en: "Index fingers" }, "bnm"],
      [{ fr: "Bas gauche", en: "Bottom left" }, "zx"],
    ],
  },
};

/** « Index : f et j », « Bas droit : g, h, f et w ». */
function stepName([fingers, keys]: Step): Text {
  return {
    fr: `${fingers.fr} : ${listOf(keys, "et")}`,
    en: `${fingers.en}: ${listOf(keys, "and")}`,
  };
}

/** Liste lisible : « f, g, h et j ». */
function listOf(keys: string, and: string): string {
  const chars = Array.from(keys);
  const last = chars.pop() ?? "";
  return chars.length > 0 ? `${chars.join(", ")} ${and} ${last}` : last;
}

/**
 * Touche de repos de chaque doigt (f et j pour les index, etc.) : les
 * nouvelles touches des autres rangées se travaillent d'abord depuis elle.
 */
function homeAnchors(layout: LayoutId): Map<string, string> {
  const home = LAYOUTS[layout].rows[2] ?? [];
  const anchors = new Map<string, string>();
  for (const key of home) {
    // Index droit : la touche la plus à droite (j) ; sinon la première.
    if (key.finger === "right-index" || !anchors.has(key.finger)) {
      anchors.set(key.finger, key.base);
    }
  }
  return anchors;
}

/** Suffixe des leçons qui mêlent les nouvelles touches aux anciennes. */
export const MIX_SUFFIX = "-mix";

/** Les trois chapitres des rangées, pour une disposition. */
function alphabetChapters(layout: LayoutId): Chapter[] {
  const plan = PLANS[layout];
  // Touches apprises, dans l'ordre du clavier (rangée de repos d'abord).
  const [, upper = [], middle = [], lower = []] = LAYOUTS[layout].rows;
  const order = [...middle, ...upper, ...lower].map((key) => key.base).join("");
  const sorted = (keys: string) =>
    Array.from(new Set(keys))
      .sort((a, b) => order.indexOf(a) - order.indexOf(b))
      .join("");
  const anchors = homeAnchors(layout);
  let known = "";
  /**
   * Une étape en deux temps : les nouvelles touches seules (depuis leur
   * touche de repos hors de la rangée de repos), puis mêlées à toutes les
   * touches déjà apprises.
   */
  const learn = (
    id: string,
    step: Step,
    targetWpm: number,
    fromHome = false,
  ): Lesson[] => {
    const before = known;
    known = sorted(known + step[1]);
    const anchorKeys = fromHome
      ? Array.from(step[1])
          .map((char) => {
            const finger = LAYOUTS[layout].rows
              .flat()
              .find((k) => k.base === char)?.finger;
            return finger ? (anchors.get(finger) ?? "") : "";
          })
          .join("")
      : "";
    const alone = drill(
      id,
      stepName(step),
      sorted(step[1] + anchorKeys),
      step[1],
      targetWpm,
    );
    if (before === "") return [alone];
    const name: Text =
      known.length <= 6
        ? {
            fr: `Ensemble : ${listOf(known, "et")}`,
            en: `Together: ${listOf(known, "and")}`,
          }
        : {
            fr: `${listOf(step[1], "et")} avec les touches apprises`,
            en: `${listOf(step[1], "and")} with the keys learned`,
          };
    return [
      alone,
      drill(`${id}${MIX_SUFFIX}`, name, known, step[1], targetWpm + 1),
    ];
  };
  const [h1, h2, h3, h4, h5] = plan.home;
  const home = [
    ...learn("l1", h1, 10),
    ...learn("home-gh", h2, 10),
    ...learn("l2", h3, 11),
    ...learn("home-sl", h4, 11),
    ...learn("l3", h5, 12),
  ];
  const homeKeys = known;
  const [t1, t2, t3, t4, t5, t6] = plan.top;
  const topStart = [
    ...learn("top-e", t1, 12, true),
    ...learn("top-i", t2, 12, true),
    ...learn("top-ru", t3, 13, true),
    ...learn("top-ty", t4, 13, true),
  ];
  const firstWords = words(
    "top-first-words",
    { fr: "Premiers mots", en: "First words" },
    known,
    14,
  );
  const topEnd = [
    ...learn("top-zo", t5, 14, true),
    ...learn("l4", t6, 14, true),
  ];
  const topKeys = known;
  const [b1, b2, b3] = plan.bottom;
  const bottom = [
    ...learn("bottom-cv", b1, 14, true),
    ...learn("l6", b2, 15, true),
    ...learn("bottom-wx", b3, 15, true),
  ];
  const allKeys = known;

  return [
    {
      id: "home",
      title: { fr: "Les touches de repos", en: "The home row keys" },
      goal: {
        fr: "Placer ses doigts et taper sans regarder.",
        en: "Place your fingers and type without looking.",
      },
      color: "green",
      lessons: [
        {
          id: "hands",
          name: { fr: "Placer ses mains", en: "Place your hands" },
          kind: "guide",
          keys: "",
          newKeys: "",
          length: 0,
          targetWpm: 0,
        },
        ...home,
        drill(
          "home-review",
          { fr: "Révision de la rangée", en: "Row review" },
          homeKeys,
          "",
          14,
        ),
        {
          ...drill(
            "home-rhythm",
            { fr: "Rythme régulier", en: "Steady rhythm" },
            homeKeys,
            "",
            16,
          ),
          length: 30,
        },
        test(
          "home-test",
          { fr: "Contrôle : rangée de repos", en: "Check: home row" },
          homeKeys,
          12,
          {
            words: false,
          },
        ),
      ],
    },
    {
      id: "top",
      title: { fr: "La rangée du haut", en: "The top row" },
      goal: {
        fr: "Monter d'une rangée et former les premiers mots.",
        en: "Move up a row and form your first words.",
      },
      color: "blue",
      lessons: [
        ...topStart,
        firstWords,
        ...topEnd,
        words(
          "l5",
          { fr: "Mots de la rangée du haut", en: "Top row words" },
          topKeys,
          17,
        ),
        test(
          "top-test",
          { fr: "Contrôle : rangée du haut", en: "Check: top row" },
          topKeys,
          15,
        ),
      ],
    },
    {
      id: "bottom",
      title: { fr: "La rangée du bas", en: "The bottom row" },
      goal: {
        fr: "Compléter l'alphabet et taper tous les mots.",
        en: "Complete the alphabet and type every word.",
      },
      color: "purple",
      lessons: [
        ...bottom,
        words("l7", { fr: "Tous les mots", en: "All words" }, allKeys, 20),
        words(
          "bottom-common",
          { fr: "Les mots les plus courants", en: "The most common words" },
          allKeys,
          22,
          {
            length: 30,
          },
        ),
        test(
          "bottom-test",
          { fr: "Contrôle : tout l'alphabet", en: "Check: the whole alphabet" },
          allKeys,
          18,
        ),
      ],
    },
  ];
}

/**
 * Le parcours, comme une scolarité : chaque chapitre s'appuie sur le
 * précédent, introduit peu de touches à la fois, les fait pratiquer en vrais
 * mots dès que possible, puis se termine par un contrôle. Viennent ensuite
 * les sons, le vocabulaire, l'orthographe, les textes suivis, le numérique
 * et la vitesse.
 */
const COMMON_CHAPTERS: Chapter[] = [
  {
    id: "sounds",
    title: { fr: "Les sons du français", en: "French sounds" },
    goal: {
      fr: "Enchaîner les lettres qui vont ensemble.",
      en: "Chain letters that go together (French).",
    },
    color: "teal",
    lessons: [
      content(
        "sounds-ou-oi",
        { fr: "Les sons ou et oi", en: "The sounds ou and oi" },
        "ou-oi",
        LETTERS,
        20,
      ),
      content(
        "sounds-on-an",
        { fr: "Les sons on, an et en", en: "The sounds on, an and en" },
        "on-an-en",
        LETTERS,
        20,
      ),
      content(
        "sounds-in",
        { fr: "Les sons in, un et ain", en: "The sounds in, un and ain" },
        "in-un-ain",
        LETTERS,
        21,
      ),
      content(
        "sounds-ch",
        { fr: "ch, qu et gn", en: "ch, qu and gn" },
        "ch-qu-gn",
        LETTERS,
        21,
      ),
      content(
        "sounds-au",
        { fr: "Les sons au et eau", en: "The sounds au and eau" },
        "au-eau",
        LETTERS,
        22,
      ),
      content(
        "sounds-ill",
        { fr: "ill et eil", en: "ill and eil" },
        "ill-eil",
        LETTERS,
        22,
      ),
      content(
        "sounds-tion",
        { fr: "Les fins en tion et ment", en: "Endings in tion and ment" },
        "tion-ment",
        LETTERS,
        22,
      ),
      contentTest(
        "sounds-test",
        { fr: "Contrôle : les sons", en: "Check: the sounds" },
        "sounds",
        LETTERS,
        18,
      ),
    ],
  },
  {
    id: "accents",
    title: { fr: "Les accents", en: "French accents" },
    goal: {
      fr: "Écrire un vrai français, avec ses accents.",
      en: "Write real French, with its accents.",
    },
    color: "pink",
    lessons: [
      drill(
        "accents-e-acute",
        { fr: "Accent aigu : é", en: "Acute accent: é" },
        `${LETTERS}é`,
        "é",
        14,
      ),
      drill(
        "accents-e-grave",
        { fr: "Accent grave : è", en: "Grave accent: è" },
        `${LETTERS}éè`,
        "è",
        14,
      ),
      drill(
        "accents-a-u",
        { fr: "à et ù", en: "à and ù" },
        `${LETTERS}éèàù`,
        "àù",
        14,
      ),
      drill(
        "accents-c",
        { fr: "Cédille : ç", en: "Cedilla: ç" },
        `${LETTERS}éèàùç`,
        "ç",
        14,
      ),
      drill(
        "accents-circ",
        { fr: "Accent circonflexe : â ê î ô û", en: "Circumflex: â ê î ô û" },
        `${LETTERS}éèàùçâêîôû`,
        "âêîôû",
        13,
      ),
      drill(
        "accents-trema",
        { fr: "Tréma : ë ï", en: "Diaeresis: ë ï" },
        FULL,
        "ëï",
        13,
      ),
      words(
        "accents-words",
        { fr: "Mots accentués", en: "Accented words" },
        FULL,
        22,
        {
          newKeys: ACCENTS,
          french: true,
        },
      ),
      test(
        "accents-test",
        { fr: "Contrôle : les accents", en: "Check: accents" },
        FULL,
        20,
        { french: true },
      ),
    ],
  },
  {
    id: "daily",
    title: { fr: "Les mots du quotidien", en: "Everyday French words" },
    goal: {
      fr: "Le vocabulaire de tous les jours.",
      en: "Everyday vocabulary, in French.",
    },
    color: "orange",
    lessons: [
      content(
        "daily-home",
        { fr: "La maison et la famille", en: "Home and family" },
        "home",
        WORD_KEYS,
        22,
      ),
      content(
        "daily-food",
        { fr: "La cuisine et les repas", en: "Cooking and meals" },
        "food",
        WORD_KEYS,
        22,
      ),
      content(
        "daily-body",
        { fr: "Le corps et la santé", en: "Body and health" },
        "body",
        WORD_KEYS,
        23,
      ),
      content(
        "daily-clothes",
        { fr: "Vêtements et couleurs", en: "Clothes and colors" },
        "clothes",
        WORD_KEYS,
        23,
      ),
      content(
        "daily-verbs",
        { fr: "Les verbes courants", en: "Common verbs" },
        "verbs",
        WORD_KEYS,
        24,
      ),
      contentTest(
        "daily-test",
        { fr: "Contrôle : le quotidien", en: "Check: everyday words" },
        "daily",
        WORD_KEYS,
        20,
      ),
    ],
  },
  {
    id: "world",
    title: { fr: "Le monde autour de nous", en: "The world around us" },
    goal: {
      fr: "Parler de la ville, de l'école et du travail.",
      en: "Talk about the city, school and work, in French.",
    },
    color: "blue",
    lessons: [
      content(
        "world-city",
        { fr: "La ville et les transports", en: "City and transport" },
        "city",
        WORD_KEYS,
        23,
      ),
      content(
        "world-school",
        { fr: "L'école", en: "School" },
        "school",
        WORD_KEYS,
        23,
      ),
      content(
        "world-work",
        { fr: "Le travail et le bureau", en: "Work and the office" },
        "work",
        WORD_KEYS,
        24,
      ),
      content(
        "world-nature",
        { fr: "La nature et les animaux", en: "Nature and animals" },
        "nature",
        WORD_KEYS,
        24,
      ),
      content(
        "world-leisure",
        { fr: "Sports et loisirs", en: "Sports and hobbies" },
        "leisure",
        WORD_KEYS,
        25,
      ),
      contentTest(
        "world-test",
        { fr: "Contrôle : le monde", en: "Check: the world" },
        "world",
        WORD_KEYS,
        21,
      ),
    ],
  },
  {
    id: "sentences",
    title: { fr: "Majuscules et ponctuation", en: "Capitals and punctuation" },
    goal: { fr: "Écrire de vraies phrases.", en: "Write real sentences." },
    color: "purple",
    lessons: [
      words(
        "caps-words",
        { fr: "Mots en capitales (Maj)", en: "Words in capitals (Shift)" },
        LETTERS,
        16,
        {
          capitals: "all",
        },
      ),
      words(
        "caps",
        {
          fr: "Majuscule en début de mot",
          en: "Capital at the start of a word",
        },
        FULL,
        20,
        { capitals: true },
      ),
      content(
        "sentences-names",
        { fr: "Noms propres", en: "Proper names" },
        "names",
        NAME_KEYS,
        20,
      ),
      words(
        "l8",
        { fr: "Points et virgules", en: "Periods and commas" },
        FULL,
        20,
        { punctuation: true },
      ),
      content(
        "sentences-apostrophes",
        { fr: "L'apostrophe", en: "The apostrophe" },
        "apostrophes",
        WORD_KEYS,
        20,
        {
          newKeys: "'",
        },
      ),
      content(
        "sentences-hyphens",
        { fr: "Le trait d'union", en: "The hyphen" },
        "hyphens",
        WORD_KEYS,
        20,
        {
          newKeys: "-",
        },
      ),
      content(
        "sentences-questions",
        { fr: "Questions et exclamations", en: "Questions and exclamations" },
        "questions",
        TEXT_KEYS,
        22,
      ),
      words(
        "sentences-long",
        { fr: "Phrases complètes", en: "Full sentences" },
        FULL,
        24,
        {
          punctuation: true,
          length: 35,
        },
      ),
      test(
        "sentences-test",
        { fr: "Contrôle : phrases", en: "Check: sentences" },
        FULL,
        20,
        {
          punctuation: true,
        },
      ),
    ],
  },
  {
    id: "spelling",
    title: { fr: "Les pièges de l'orthographe", en: "French spelling traps" },
    goal: {
      fr: "Les mots qu'on écrit souvent mal.",
      en: "The French words people often misspell.",
    },
    color: "red",
    lessons: [
      content(
        "spelling-double",
        { fr: "Les lettres doubles", en: "Double letters" },
        "double-letters",
        WORD_KEYS,
        23,
      ),
      content(
        "spelling-silent",
        { fr: "Les lettres muettes", en: "Silent letters" },
        "silent-letters",
        WORD_KEYS,
        23,
      ),
      content(
        "spelling-homophones",
        { fr: "a ou à, ces ou ses…", en: "a or à, ces or ses…" },
        "homophones",
        TEXT_KEYS,
        22,
      ),
      content(
        "spelling-long",
        { fr: "Les mots très longs", en: "Very long words" },
        "long-words",
        WORD_KEYS,
        20,
      ),
      contentTest(
        "spelling-test",
        { fr: "Contrôle : orthographe", en: "Check: spelling" },
        "spelling",
        WORD_KEYS,
        20,
      ),
    ],
  },
  {
    id: "numbers",
    title: { fr: "Les chiffres", en: "Numbers" },
    goal: {
      fr: "La rangée des chiffres, avec la touche Maj.",
      en: "The number row, with the Shift key.",
    },
    color: "teal",
    lessons: [
      drill(
        "numbers-123",
        { fr: "Chiffres : 1 2 3", en: "Numbers: 1 2 3" },
        "123",
        "123",
        10,
      ),
      drill(
        "numbers-456",
        { fr: "Chiffres : 4 5 6", en: "Numbers: 4 5 6" },
        "123456",
        "456",
        10,
      ),
      drill(
        "numbers-7890",
        { fr: "Chiffres : 7 8 9 0", en: "Numbers: 7 8 9 0" },
        DIGITS,
        "7890",
        10,
      ),
      words(
        "l9",
        { fr: "Chiffres dans le texte", en: "Numbers in text" },
        FULL,
        20,
        { numbers: true },
      ),
      content(
        "numbers-dates",
        { fr: "Dates et heures", en: "Dates and times" },
        "dates",
        NUMBER_KEYS,
        18,
        {
          newKeys: "/",
        },
      ),
      content(
        "numbers-quantities",
        { fr: "Prix et quantités", en: "Prices and quantities" },
        "quantities",
        NUMBER_KEYS,
        18,
        {
          newKeys: "%",
        },
      ),
      words(
        "numbers-mix",
        { fr: "Chiffres et ponctuation", en: "Numbers and punctuation" },
        FULL,
        20,
        {
          numbers: true,
          punctuation: true,
        },
      ),
      test(
        "numbers-test",
        { fr: "Contrôle : chiffres", en: "Check: numbers" },
        FULL,
        18,
        {
          numbers: true,
          punctuation: true,
        },
      ),
    ],
  },
  {
    id: "symbols",
    title: { fr: "Les symboles", en: "Symbols" },
    goal: {
      fr: "Parenthèses, tirets et signes courants.",
      en: "Brackets, dashes and common signs.",
    },
    color: "indigo",
    lessons: [
      drill(
        "symbols-paren",
        { fr: "Parenthèses : ( )", en: "Parentheses: ( )" },
        `${LETTERS}()`,
        "()",
        12,
      ),
      drill(
        "symbols-dash",
        { fr: "Tirets : - _", en: "Dashes: - _" },
        `${LETTERS}()-_`,
        "-_",
        12,
      ),
      drill(
        "symbols-quotes",
        { fr: "Guillemets : \" ' &", en: "Quotes: \" ' &" },
        `${LETTERS}()-_"'&`,
        "\"'&",
        12,
      ),
      drill(
        "symbols-math",
        { fr: "Calcul : = + / *", en: "Math: = + / *" },
        `${LETTERS}${DIGITS}=+/*`,
        "=+/*",
        11,
      ),
      test(
        "symbols-test",
        { fr: "Contrôle : symboles", en: "Check: symbols" },
        `${LETTERS}()-_"'&=+/*`,
        12,
        {
          words: false,
        },
      ),
    ],
  },
  {
    id: "dictations",
    title: { fr: "Les dictées", en: "French dictations" },
    goal: {
      fr: "Recopier de vrais textes, sans faute.",
      en: "Copy real French texts, without mistakes.",
    },
    color: "green",
    lessons: [
      content(
        "dictation-market",
        { fr: "Le marché", en: "The market" },
        "dictation-market",
        TEXT_KEYS,
        24,
      ),
      content(
        "dictation-rain",
        { fr: "La saison des pluies", en: "The rainy season" },
        "dictation-rain",
        TEXT_KEYS,
        24,
      ),
      content(
        "dictation-school",
        { fr: "Une journée à l'école", en: "A day at school" },
        "dictation-school",
        TEXT_KEYS,
        25,
      ),
      content(
        "dictation-trip",
        { fr: "Le voyage", en: "The trip" },
        "dictation-trip",
        TEXT_KEYS,
        25,
      ),
      content(
        "dictation-letter",
        { fr: "La lettre", en: "The letter" },
        "dictation-letter",
        TEXT_KEYS,
        26,
      ),
      contentTest(
        "dictation-test",
        { fr: "Contrôle : dictée", en: "Check: dictation" },
        "dictations",
        TEXT_KEYS,
        22,
      ),
    ],
  },
  {
    id: "wisdom",
    title: { fr: "Proverbes et citations", en: "Proverbs and quotes" },
    goal: {
      fr: "Taper les grandes phrases de la langue.",
      en: "Type the great sentences of the French language.",
    },
    color: "yellow",
    lessons: [
      content(
        "wisdom-proverbs",
        { fr: "Proverbes français", en: "French proverbs" },
        "proverbs",
        TEXT_KEYS,
        25,
      ),
      content(
        "wisdom-african",
        { fr: "Proverbes africains", en: "African proverbs" },
        "african-proverbs",
        TEXT_KEYS,
        25,
      ),
      content(
        "wisdom-quotes",
        { fr: "Citations célèbres", en: "Famous quotes" },
        "quotes",
        TEXT_KEYS,
        26,
      ),
      content(
        "wisdom-fables",
        { fr: "Fables et poèmes", en: "Fables and poems" },
        "fables",
        TEXT_KEYS,
        26,
      ),
      contentTest(
        "wisdom-test",
        { fr: "Contrôle : la sagesse", en: "Check: wisdom" },
        "wisdom",
        TEXT_KEYS,
        23,
      ),
    ],
  },
  {
    id: "digital",
    title: { fr: "Le monde numérique", en: "The digital world" },
    goal: {
      fr: "Adresses mail, sites web et symboles du numérique.",
      en: "Email addresses, websites and digital symbols.",
    },
    color: "blue",
    lessons: [
      content(
        "digital-at",
        { fr: "L'arobase @", en: "The at sign @" },
        "at-sign",
        DIGITAL_KEYS,
        14,
        {
          newKeys: "@",
        },
      ),
      content(
        "digital-emails",
        { fr: "Adresses mail", en: "Email addresses" },
        "emails",
        DIGITAL_KEYS,
        16,
        {
          length: 15,
        },
      ),
      content(
        "digital-web",
        { fr: "Adresses de sites", en: "Website addresses" },
        "web",
        DIGITAL_KEYS,
        16,
        {
          newKeys: "/:",
          length: 15,
        },
      ),
      content(
        "digital-tags",
        { fr: "Hashtags et pseudos", en: "Hashtags and usernames" },
        "tags",
        DIGITAL_KEYS,
        16,
        {
          newKeys: "#_",
        },
      ),
      contentTest(
        "digital-test",
        { fr: "Contrôle : le numérique", en: "Check: digital" },
        "digital",
        DIGITAL_KEYS,
        14,
        {
          length: 20,
        },
      ),
    ],
  },
  {
    id: "code",
    title: { fr: "Premiers pas en code", en: "First steps in code" },
    goal: {
      fr: "Les accolades, les crochets et de vraies lignes de code.",
      en: "Braces, brackets and real lines of code.",
    },
    color: "indigo",
    lessons: [
      content(
        "code-brackets",
        { fr: "Accolades et crochets", en: "Braces and brackets" },
        "brackets",
        CODE_KEYS,
        12,
        {
          newKeys: "{}[]<>",
        },
      ),
      content(
        "code-html",
        { fr: "Une page web (HTML)", en: "A web page (HTML)" },
        "html",
        CODE_KEYS,
        14,
      ),
      content(
        "code-js",
        { fr: "Un programme (JavaScript)", en: "A program (JavaScript)" },
        "js",
        CODE_KEYS,
        14,
      ),
      contentTest(
        "code-test",
        { fr: "Contrôle : le code", en: "Check: code" },
        "code",
        CODE_KEYS,
        12,
      ),
    ],
  },
  {
    id: "speed",
    title: { fr: "La vitesse", en: "Speed" },
    goal: {
      fr: "Gagner en vitesse sans perdre en précision.",
      en: "Gain speed without losing accuracy.",
    },
    color: "red",
    lessons: [
      speed(20),
      speed(25),
      speed(30),
      speed(35),
      speed(40),
      speed(45),
      speed(50),
      {
        ...speed(55),
        id: "speed-final",
        name: {
          fr: "Défi : 55 mots par minute",
          en: "Challenge: 55 words per minute",
        },
        kind: "test",
        length: 50,
      },
    ],
  },
  {
    id: "endurance",
    title: { fr: "L'endurance", en: "Endurance" },
    goal: {
      fr: "Tenir la vitesse sur des textes longs.",
      en: "Keep your speed on long texts.",
    },
    color: "yellow",
    lessons: [
      words(
        "endurance-50",
        { fr: "Texte de 50 mots", en: "50-word text" },
        FULL,
        40,
        {
          punctuation: true,
          length: 50,
        },
      ),
      words(
        "endurance-75",
        { fr: "Texte de 75 mots", en: "75-word text" },
        FULL,
        42,
        {
          punctuation: true,
          length: 75,
        },
      ),
      words(
        "endurance-100",
        { fr: "Texte de 100 mots", en: "100-word text" },
        FULL,
        45,
        {
          punctuation: true,
          length: 100,
        },
      ),
      test(
        "endurance-test",
        { fr: "Marathon : 150 mots", en: "Marathon: 150 words" },
        FULL,
        40,
        {
          punctuation: true,
          length: 150,
        },
      ),
    ],
  },
  {
    id: "expert",
    title: { fr: "Le niveau expert", en: "Expert level" },
    goal: {
      fr: "Rejoindre les meilleurs dactylos.",
      en: "Join the best typists.",
    },
    color: "purple",
    lessons: [
      speed(60),
      speed(65),
      speed(70),
      speed(75),
      {
        ...speed(80),
        id: "expert-final",
        name: {
          fr: "Défi : 80 mots par minute",
          en: "Challenge: 80 words per minute",
        },
        kind: "test",
        length: 60,
      },
    ],
  },
];

const catalogs = new Map<LayoutId, readonly Chapter[]>();

/** Chapitres du parcours pour une disposition (construits une fois). */
export function chaptersFor(layout: LayoutId): readonly Chapter[] {
  let found = catalogs.get(layout);
  if (!found) {
    found = [...alphabetChapters(layout), ...COMMON_CHAPTERS];
    catalogs.set(layout, found);
  }
  return found;
}

/**
 * Chapitres en AZERTY. Les identifiants, l'ordre et les objectifs sont les
 * mêmes pour toutes les dispositions : progression, badges et statistiques
 * s'appuient sur celle-ci.
 */
export const chapters: readonly Chapter[] = chaptersFor("azerty");

/** Toutes les leçons, dans l'ordre du parcours. */
export const lessons: readonly Lesson[] = chapters.flatMap((c) => c.lessons);

const positions = new Map(lessons.map((lesson, i) => [lesson.id, i]));

/** Rang de la leçon dans le parcours (le même pour toutes les dispositions). */
export function lessonIndex(lesson: Lesson): number {
  return positions.get(lesson.id) ?? -1;
}

/** La leçon commence par un écran de présentation (nouvelles touches, règle). */
export function needsIntro(lesson: Lesson): boolean {
  return lesson.newKeys !== "" || lesson.minWpm !== undefined;
}

export function findLesson(
  id: string,
  layout: LayoutId = "azerty",
): Lesson | undefined {
  for (const chapter of chaptersFor(layout)) {
    const found = chapter.lessons.find((l) => l.id === id);
    if (found) return found;
  }
  return undefined;
}

/** Chapitre de la leçon et son numéro (à partir de 1). */
export function chapterOf(
  lesson: Lesson,
  layout: LayoutId = "azerty",
): { chapter: Chapter; number: number } | undefined {
  const all = chaptersFor(layout);
  const index = all.findIndex((c) => c.lessons.some((l) => l.id === lesson.id));
  const chapter = all[index];
  return chapter && { chapter, number: index + 1 };
}
