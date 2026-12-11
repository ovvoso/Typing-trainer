/**
 * Parcours des leçons, organisé en chapitres. Les trois premiers chapitres
 * (les rangées du clavier) suivent la disposition choisie ; les suivants
 * (mots, textes, symboles) sont les mêmes pour toutes.
 *
 * Les identifiants `l1` à `l9` viennent de l'ancienne liste : ils sont
 * conservés pour garder la progression déjà enregistrée.
 */

import { LAYOUTS, type LayoutId } from "../keyboard/layout";
import type { ContentId } from "./content";

export { PASS_ACCURACY, passes, starsFor } from "./scoring";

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
  name: string;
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
  /** Mots imposés ou textes suivis (chargés avec la page des leçons). */
  content?: ContentId;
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
  title: string;
  /** Une ligne : ce que le chapitre fait apprendre. */
  goal: string;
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
  name: string,
  keys: string,
  newKeys: string,
  targetWpm: number,
): Lesson {
  return { id, name, kind: "drill", keys, newKeys, length: DRILL, targetWpm };
}

/** Vrais mots écrits avec les touches connues. */
function words(
  id: string,
  name: string,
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
  name: string,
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
    name: `Objectif ${wpm} mots par minute`,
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
  name: string,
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
  name: string,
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
type Step = readonly [fingers: string, keys: string];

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
      ["Index", "fj"],
      ["Index", "gh"],
      ["Majeurs", "dk"],
      ["Annulaires", "sl"],
      ["Auriculaires", "qm"],
    ],
    top: [
      ["Majeur gauche", "e"],
      ["Majeur droit", "i"],
      ["Index", "ru"],
      ["Index", "ty"],
      ["Annulaires", "zo"],
      ["Auriculaires", "ap"],
    ],
    bottom: [
      ["Bas gauche", "cv"],
      ["Index", "bn"],
      ["Bas gauche", "wx"],
    ],
  },
  bepo: {
    home: [
      ["Index", "et"],
      ["Index", ",c"],
      ["Majeurs", "is"],
      ["Annulaires", "ur"],
      ["Auriculaires", "anm"],
    ],
    top: [
      ["Majeur gauche", "p"],
      ["Majeur droit", "d"],
      ["Index", "ov"],
      ["Annulaires", "él"],
      ["Auriculaires", "bj"],
      ["Auriculaire droit", "zw"],
    ],
    bottom: [
      ["Bas gauche", "yx"],
      ["Index", "kq"],
      ["Bas droit", "ghf"],
    ],
  },
  qwerty: {
    home: [
      ["Index", "fj"],
      ["Index", "gh"],
      ["Majeurs", "dk"],
      ["Annulaires", "sl"],
      ["Auriculaires", "a;"],
    ],
    top: [
      ["Majeur gauche", "e"],
      ["Majeur droit", "i"],
      ["Index", "ru"],
      ["Index", "ty"],
      ["Annulaires", "wo"],
      ["Auriculaires", "qp"],
    ],
    bottom: [
      ["Bas gauche", "cv"],
      ["Index", "bnm"],
      ["Bas gauche", "zx"],
    ],
  },
};

/** « Index : f et j », « Bas droit : g, h, f et w ». */
function stepName([fingers, keys]: Step): string {
  return `${fingers} : ${listOf(keys)}`;
}

/** Liste lisible : « f, g, h et j ». */
function listOf(keys: string): string {
  const chars = Array.from(keys);
  const last = chars.pop() ?? "";
  return chars.length > 0 ? `${chars.join(", ")} et ${last}` : last;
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
    const name =
      known.length <= 6
        ? `Ensemble : ${listOf(known)}`
        : `${listOf(step[1])} avec les touches apprises`;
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
  const firstWords = words("top-first-words", "Premiers mots", known, 14);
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
      title: "Les touches de repos",
      goal: "Placer ses doigts et taper sans regarder.",
      color: "green",
      lessons: [
        {
          id: "hands",
          name: "Placer ses mains",
          kind: "guide",
          keys: "",
          newKeys: "",
          length: 0,
          targetWpm: 0,
        },
        ...home,
        drill("home-review", "Révision de la rangée", homeKeys, "", 14),
        {
          ...drill("home-rhythm", "Rythme régulier", homeKeys, "", 16),
          length: 30,
        },
        test("home-test", "Contrôle : rangée de repos", homeKeys, 12, {
          words: false,
        }),
      ],
    },
    {
      id: "top",
      title: "La rangée du haut",
      goal: "Monter d'une rangée et former les premiers mots.",
      color: "blue",
      lessons: [
        ...topStart,
        firstWords,
        ...topEnd,
        words("l5", "Mots de la rangée du haut", topKeys, 17),
        test("top-test", "Contrôle : rangée du haut", topKeys, 15),
      ],
    },
    {
      id: "bottom",
      title: "La rangée du bas",
      goal: "Compléter l'alphabet et taper tous les mots.",
      color: "purple",
      lessons: [
        ...bottom,
        words("l7", "Tous les mots", allKeys, 20),
        words("bottom-common", "Les mots les plus courants", allKeys, 22, {
          length: 30,
        }),
        test("bottom-test", "Contrôle : tout l'alphabet", allKeys, 18),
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
    title: "Les sons du français",
    goal: "Enchaîner les lettres qui vont ensemble.",
    color: "teal",
    lessons: [
      content("sounds-ou-oi", "Les sons ou et oi", "ou-oi", LETTERS, 20),
      content("sounds-on-an", "Les sons on, an et en", "on-an-en", LETTERS, 20),
      content("sounds-in", "Les sons in, un et ain", "in-un-ain", LETTERS, 21),
      content("sounds-ch", "ch, qu et gn", "ch-qu-gn", LETTERS, 21),
      content("sounds-au", "Les sons au et eau", "au-eau", LETTERS, 22),
      content("sounds-ill", "ill et eil", "ill-eil", LETTERS, 22),
      content(
        "sounds-tion",
        "Les fins en tion et ment",
        "tion-ment",
        LETTERS,
        22,
      ),
      contentTest("sounds-test", "Contrôle : les sons", "sounds", LETTERS, 18),
    ],
  },
  {
    id: "accents",
    title: "Les accents",
    goal: "Écrire un vrai français, avec ses accents.",
    color: "pink",
    lessons: [
      drill("accents-e-acute", "Accent aigu : é", `${LETTERS}é`, "é", 14),
      drill("accents-e-grave", "Accent grave : è", `${LETTERS}éè`, "è", 14),
      drill("accents-a-u", "à et ù", `${LETTERS}éèàù`, "àù", 14),
      drill("accents-c", "Cédille : ç", `${LETTERS}éèàùç`, "ç", 14),
      drill(
        "accents-circ",
        "Accent circonflexe : â ê î ô û",
        `${LETTERS}éèàùçâêîôû`,
        "âêîôû",
        13,
      ),
      drill("accents-trema", "Tréma : ë ï", FULL, "ëï", 13),
      words("accents-words", "Mots accentués", FULL, 22, {
        newKeys: ACCENTS,
      }),
      test("accents-test", "Contrôle : les accents", FULL, 20),
    ],
  },
  {
    id: "daily",
    title: "Les mots du quotidien",
    goal: "Le vocabulaire de tous les jours.",
    color: "orange",
    lessons: [
      content("daily-home", "La maison et la famille", "home", WORD_KEYS, 22),
      content("daily-food", "La cuisine et les repas", "food", WORD_KEYS, 22),
      content("daily-body", "Le corps et la santé", "body", WORD_KEYS, 23),
      content(
        "daily-clothes",
        "Vêtements et couleurs",
        "clothes",
        WORD_KEYS,
        23,
      ),
      content("daily-verbs", "Les verbes courants", "verbs", WORD_KEYS, 24),
      contentTest(
        "daily-test",
        "Contrôle : le quotidien",
        "daily",
        WORD_KEYS,
        20,
      ),
    ],
  },
  {
    id: "world",
    title: "Le monde autour de nous",
    goal: "Parler de la ville, de l'école et du travail.",
    color: "blue",
    lessons: [
      content(
        "world-city",
        "La ville et les transports",
        "city",
        WORD_KEYS,
        23,
      ),
      content("world-school", "L'école", "school", WORD_KEYS, 23),
      content("world-work", "Le travail et le bureau", "work", WORD_KEYS, 24),
      content(
        "world-nature",
        "La nature et les animaux",
        "nature",
        WORD_KEYS,
        24,
      ),
      content("world-leisure", "Sports et loisirs", "leisure", WORD_KEYS, 25),
      contentTest("world-test", "Contrôle : le monde", "world", WORD_KEYS, 21),
    ],
  },
  {
    id: "sentences",
    title: "Majuscules et ponctuation",
    goal: "Écrire de vraies phrases.",
    color: "purple",
    lessons: [
      words("caps-words", "Mots en capitales (Maj)", LETTERS, 16, {
        capitals: "all",
      }),
      words("caps", "Majuscule en début de mot", FULL, 20, { capitals: true }),
      content("sentences-names", "Noms propres", "names", NAME_KEYS, 20),
      words("l8", "Points et virgules", FULL, 20, { punctuation: true }),
      content(
        "sentences-apostrophes",
        "L'apostrophe",
        "apostrophes",
        WORD_KEYS,
        20,
        {
          newKeys: "'",
        },
      ),
      content(
        "sentences-hyphens",
        "Le trait d'union",
        "hyphens",
        WORD_KEYS,
        20,
        {
          newKeys: "-",
        },
      ),
      content(
        "sentences-questions",
        "Questions et exclamations",
        "questions",
        TEXT_KEYS,
        22,
      ),
      words("sentences-long", "Phrases complètes", FULL, 24, {
        punctuation: true,
        length: 35,
      }),
      test("sentences-test", "Contrôle : phrases", FULL, 20, {
        punctuation: true,
      }),
    ],
  },
  {
    id: "spelling",
    title: "Les pièges de l'orthographe",
    goal: "Les mots qu'on écrit souvent mal.",
    color: "red",
    lessons: [
      content(
        "spelling-double",
        "Les lettres doubles",
        "double-letters",
        WORD_KEYS,
        23,
      ),
      content(
        "spelling-silent",
        "Les lettres muettes",
        "silent-letters",
        WORD_KEYS,
        23,
      ),
      content(
        "spelling-homophones",
        "a ou à, ces ou ses…",
        "homophones",
        TEXT_KEYS,
        22,
      ),
      content(
        "spelling-long",
        "Les mots très longs",
        "long-words",
        WORD_KEYS,
        20,
      ),
      contentTest(
        "spelling-test",
        "Contrôle : orthographe",
        "spelling",
        WORD_KEYS,
        20,
      ),
    ],
  },
  {
    id: "numbers",
    title: "Les chiffres",
    goal: "La rangée des chiffres, avec la touche Maj.",
    color: "teal",
    lessons: [
      drill("numbers-123", "Chiffres : 1 2 3", "123", "123", 10),
      drill("numbers-456", "Chiffres : 4 5 6", "123456", "456", 10),
      drill("numbers-7890", "Chiffres : 7 8 9 0", DIGITS, "7890", 10),
      words("l9", "Chiffres dans le texte", FULL, 20, { numbers: true }),
      content("numbers-dates", "Dates et heures", "dates", NUMBER_KEYS, 18, {
        newKeys: "/",
      }),
      content(
        "numbers-quantities",
        "Prix et quantités",
        "quantities",
        NUMBER_KEYS,
        18,
        {
          newKeys: "%",
        },
      ),
      words("numbers-mix", "Chiffres et ponctuation", FULL, 20, {
        numbers: true,
        punctuation: true,
      }),
      test("numbers-test", "Contrôle : chiffres", FULL, 18, {
        numbers: true,
        punctuation: true,
      }),
    ],
  },
  {
    id: "symbols",
    title: "Les symboles",
    goal: "Parenthèses, tirets et signes courants.",
    color: "indigo",
    lessons: [
      drill("symbols-paren", "Parenthèses : ( )", `${LETTERS}()`, "()", 12),
      drill("symbols-dash", "Tirets : - _", `${LETTERS}()-_`, "-_", 12),
      drill(
        "symbols-quotes",
        "Guillemets : \" ' &",
        `${LETTERS}()-_"'&`,
        "\"'&",
        12,
      ),
      drill(
        "symbols-math",
        "Calcul : = + / *",
        `${LETTERS}${DIGITS}=+/*`,
        "=+/*",
        11,
      ),
      test("symbols-test", "Contrôle : symboles", `${LETTERS}()-_"'&=+/*`, 12, {
        words: false,
      }),
    ],
  },
  {
    id: "dictations",
    title: "Les dictées",
    goal: "Recopier de vrais textes, sans faute.",
    color: "green",
    lessons: [
      content(
        "dictation-market",
        "Le marché",
        "dictation-market",
        TEXT_KEYS,
        24,
      ),
      content(
        "dictation-rain",
        "La saison des pluies",
        "dictation-rain",
        TEXT_KEYS,
        24,
      ),
      content(
        "dictation-school",
        "Une journée à l'école",
        "dictation-school",
        TEXT_KEYS,
        25,
      ),
      content("dictation-trip", "Le voyage", "dictation-trip", TEXT_KEYS, 25),
      content(
        "dictation-letter",
        "La lettre",
        "dictation-letter",
        TEXT_KEYS,
        26,
      ),
      contentTest(
        "dictation-test",
        "Contrôle : dictée",
        "dictations",
        TEXT_KEYS,
        22,
      ),
    ],
  },
  {
    id: "wisdom",
    title: "Proverbes et citations",
    goal: "Taper les grandes phrases de la langue.",
    color: "yellow",
    lessons: [
      content(
        "wisdom-proverbs",
        "Proverbes français",
        "proverbs",
        TEXT_KEYS,
        25,
      ),
      content(
        "wisdom-african",
        "Proverbes africains",
        "african-proverbs",
        TEXT_KEYS,
        25,
      ),
      content("wisdom-quotes", "Citations célèbres", "quotes", TEXT_KEYS, 26),
      content("wisdom-fables", "Fables et poèmes", "fables", TEXT_KEYS, 26),
      contentTest(
        "wisdom-test",
        "Contrôle : la sagesse",
        "wisdom",
        TEXT_KEYS,
        23,
      ),
    ],
  },
  {
    id: "digital",
    title: "Le monde numérique",
    goal: "Adresses mail, sites web et symboles du numérique.",
    color: "blue",
    lessons: [
      content("digital-at", "L'arobase @", "at-sign", DIGITAL_KEYS, 14, {
        newKeys: "@",
      }),
      content("digital-emails", "Adresses mail", "emails", DIGITAL_KEYS, 16, {
        length: 15,
      }),
      content("digital-web", "Adresses de sites", "web", DIGITAL_KEYS, 16, {
        newKeys: "/:",
        length: 15,
      }),
      content("digital-tags", "Hashtags et pseudos", "tags", DIGITAL_KEYS, 16, {
        newKeys: "#_",
      }),
      contentTest(
        "digital-test",
        "Contrôle : le numérique",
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
    title: "Premiers pas en code",
    goal: "Les accolades, les crochets et de vraies lignes de code.",
    color: "indigo",
    lessons: [
      content(
        "code-brackets",
        "Accolades et crochets",
        "brackets",
        CODE_KEYS,
        12,
        {
          newKeys: "{}[]<>",
        },
      ),
      content("code-html", "Une page web (HTML)", "html", CODE_KEYS, 14),
      content("code-js", "Un programme (JavaScript)", "js", CODE_KEYS, 14),
      contentTest("code-test", "Contrôle : le code", "code", CODE_KEYS, 12),
    ],
  },
  {
    id: "speed",
    title: "La vitesse",
    goal: "Gagner en vitesse sans perdre en précision.",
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
        name: "Défi : 55 mots par minute",
        kind: "test",
        length: 50,
      },
    ],
  },
  {
    id: "endurance",
    title: "L'endurance",
    goal: "Tenir la vitesse sur des textes longs.",
    color: "yellow",
    lessons: [
      words("endurance-50", "Texte de 50 mots", FULL, 40, {
        punctuation: true,
        length: 50,
      }),
      words("endurance-75", "Texte de 75 mots", FULL, 42, {
        punctuation: true,
        length: 75,
      }),
      words("endurance-100", "Texte de 100 mots", FULL, 45, {
        punctuation: true,
        length: 100,
      }),
      test("endurance-test", "Marathon : 150 mots", FULL, 40, {
        punctuation: true,
        length: 150,
      }),
    ],
  },
  {
    id: "expert",
    title: "Le niveau expert",
    goal: "Rejoindre les meilleurs dactylos.",
    color: "purple",
    lessons: [
      speed(60),
      speed(65),
      speed(70),
      speed(75),
      {
        ...speed(80),
        id: "expert-final",
        name: "Défi : 80 mots par minute",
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
