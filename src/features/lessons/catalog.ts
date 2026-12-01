/**
 * Parcours des leçons, organisé en chapitres (clavier AZERTY).
 *
 * Les identifiants `l1` à `l9` viennent de l'ancienne liste : ils sont
 * conservés pour garder la progression déjà enregistrée.
 */

export type LessonKind =
  /** Groupes de lettres pour mémoriser de nouvelles touches. */
  | "drill"
  /** Vrais mots, limités aux touches déjà apprises. */
  | "words"
  /** Contrôle de fin de chapitre. */
  | "test"
  /** Objectif de vitesse. */
  | "speed";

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
  /** Majuscules seules (Maj). */
  capitals?: boolean;
  numbers?: boolean;
  /** Nombre de mots à taper. */
  length: number;
  /** Vitesse visée pour la 2e étoile (la 3e demande 40 % de plus). */
  targetWpm: number;
  /** Vitesse minimale pour valider (tests et objectifs de vitesse). */
  minWpm?: number;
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

/** Précision minimale pour valider une leçon. */
export const PASS_ACCURACY = 90;

const HOME = "qsdfghjklm";
const TOP = "azertyuiop";
const LETTERS = `${HOME}${TOP}wxcvbn`;
const ACCENTS = "éèàùçâêîôûëï";
const FULL = `${LETTERS}${ACCENTS}`;
const DIGITS = "1234567890";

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

/**
 * Le parcours, comme une scolarité : chaque chapitre s'appuie sur le
 * précédent, introduit peu de touches à la fois (deux au plus), les fait
 * pratiquer en vrais mots dès que possible, puis se termine par un contrôle.
 */
export const chapters: Chapter[] = [
  {
    id: "home",
    title: "Les touches de repos",
    goal: "Placer ses doigts et taper sans regarder.",
    color: "green",
    lessons: [
      drill("l1", "Index : f et j", "fj", "fj", 10),
      drill("home-gh", "Index : g et h", "fghj", "gh", 10),
      drill("l2", "Majeurs : d et k", "dfghjk", "dk", 11),
      drill("home-sl", "Annulaires : s et l", "sdfghjkl", "sl", 11),
      drill("l3", "Auriculaires : q et m", HOME, "qm", 12),
      drill("home-review", "Révision de la rangée", HOME, "", 14),
      {
        ...drill("home-rhythm", "Rythme régulier", HOME, "", 16),
        length: 30,
      },
      test("home-test", "Contrôle : rangée de repos", HOME, 12, {
        words: false,
      }),
    ],
  },
  {
    id: "top",
    title: "La rangée du haut",
    goal: "Ajouter les voyelles et former les premiers mots.",
    color: "blue",
    lessons: [
      drill("top-e", "Majeur gauche : e", `${HOME}e`, "e", 12),
      drill("top-i", "Majeur droit : i", `${HOME}ei`, "i", 12),
      drill("top-ru", "Index : r et u", `${HOME}eiru`, "ru", 13),
      drill("top-ty", "Index : t et y", `${HOME}eiruty`, "ty", 13),
      words("top-first-words", "Premiers mots", `${HOME}eiruty`, 14),
      drill("top-zo", "Annulaires : z et o", `${HOME}eirutyzo`, "zo", 14),
      drill("l4", "Auriculaires : a et p", `${HOME}${TOP}`, "ap", 14),
      words("l5", "Mots de la rangée du haut", `${HOME}${TOP}`, 17),
      test("top-test", "Contrôle : rangée du haut", `${HOME}${TOP}`, 15),
    ],
  },
  {
    id: "bottom",
    title: "La rangée du bas",
    goal: "Compléter l'alphabet et taper tous les mots.",
    color: "purple",
    lessons: [
      drill("bottom-cv", "Bas gauche : c et v", `${HOME}${TOP}cv`, "cv", 14),
      drill("l6", "Index : b et n", `${HOME}${TOP}cvbn`, "bn", 15),
      drill("bottom-wx", "Bas gauche : w et x", LETTERS, "wx", 15),
      words("l7", "Tous les mots", LETTERS, 20),
      words("bottom-common", "Les mots les plus courants", LETTERS, 22, {
        length: 30,
      }),
      test("bottom-test", "Contrôle : tout l'alphabet", LETTERS, 18),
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
    id: "sentences",
    title: "Majuscules et ponctuation",
    goal: "Écrire de vraies phrases.",
    color: "orange",
    lessons: [
      words("caps", "Majuscules (Maj)", FULL, 20, { capitals: true }),
      words("l8", "Points et virgules", FULL, 20, { punctuation: true }),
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
    id: "numbers",
    title: "Les chiffres",
    goal: "La rangée des chiffres, avec la touche Maj.",
    color: "teal",
    lessons: [
      drill("numbers-123", "Chiffres : 1 2 3", "123", "123", 10),
      drill("numbers-456", "Chiffres : 4 5 6", "123456", "456", 10),
      drill("numbers-7890", "Chiffres : 7 8 9 0", DIGITS, "7890", 10),
      words("l9", "Chiffres dans le texte", FULL, 20, { numbers: true }),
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
];

/** Toutes les leçons, dans l'ordre du parcours. */
export const lessons: readonly Lesson[] = chapters.flatMap((c) => c.lessons);

/** La leçon est validée par cette partie. */
export function passes(lesson: Lesson, wpm: number, accuracy: number): boolean {
  return accuracy >= PASS_ACCURACY && wpm >= (lesson.minWpm ?? 0);
}

/**
 * Étoiles obtenues (0 à 3) : 1 pour une leçon validée, 2 en atteignant la
 * vitesse visée avec 95 % de précision, 3 avec 40 % de vitesse en plus et
 * 98 % de précision.
 */
export function starsFor(
  lesson: Lesson,
  wpm: number,
  accuracy: number,
): number {
  if (!passes(lesson, wpm, accuracy)) return 0;
  if (wpm >= lesson.targetWpm * 1.4 && accuracy >= 98) return 3;
  if (wpm >= lesson.targetWpm && accuracy >= 95) return 2;
  return 1;
}

export function findLesson(id: string): Lesson | undefined {
  return lessons.find((l) => l.id === id);
}

export function chapterOf(lesson: Lesson): Chapter | undefined {
  return chapters.find((c) => c.lessons.includes(lesson));
}
