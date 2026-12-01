import type { Mood } from "./Mascot";

/** Nom de la mascotte. */
export const MASCOT_NAME = "Clac";

/** Moments où la mascotte prend la parole. */
export type Moment =
  | "welcome"
  | "lessonPerfect"
  | "lessonPassed"
  | "testPassed"
  | "lessonFailed"
  | "goalReached"
  | "badge"
  | "record"
  | "practice"
  | "ghostBeaten"
  | "ghostLost"
  | "reviewMastered"
  | "reviewPartial"
  | "nothingToReview"
  | "reviewDone";

interface Line {
  mood: Mood;
  texts: readonly string[];
}

const LINES: Readonly<Record<Moment, Line>> = {
  welcome: {
    mood: "wave",
    texts: [
      `Salut, moi c'est ${MASCOT_NAME} ! Je t'accompagne pour taper vite sans regarder.`,
    ],
  },
  lessonPerfect: {
    mood: "cheer",
    texts: [
      "Trois étoiles ! Tes doigts volent !",
      "Parfait, rien à redire !",
      "Waouh, un sans-faute de champion !",
    ],
  },
  lessonPassed: {
    mood: "cheer",
    texts: [
      "Bravo, leçon validée !",
      "Bien joué, on continue ?",
      "Encore une étape de franchie !",
    ],
  },
  testPassed: {
    mood: "cheer",
    texts: [
      "Contrôle réussi ! Tu progresses à toute vitesse.",
      "Chapitre en poche, bravo !",
    ],
  },
  lessonFailed: {
    mood: "encourage",
    texts: [
      "Pas grave, on réessaie ensemble !",
      "Tu y es presque, respire et recommence.",
      "Chaque essai rend tes doigts plus sûrs.",
    ],
  },
  goalReached: {
    mood: "cheer",
    texts: [
      "Objectif du jour atteint ! On se revoit demain ?",
      "Ta série continue, bravo !",
    ],
  },
  badge: {
    mood: "cheer",
    texts: [
      "Nouveau badge ! Je suis fier de toi.",
      "Un badge de plus, bravo !",
    ],
  },
  record: {
    mood: "cheer",
    texts: ["Nouveau record ! Tu n'as jamais tapé aussi vite."],
  },
  practice: {
    mood: "happy",
    texts: [
      "Belle partie ! Une autre ?",
      "Chaque partie compte, continue comme ça.",
      "Tes doigts s'échauffent bien !",
    ],
  },
  ghostBeaten: {
    mood: "cheer",
    texts: [
      "Fantôme battu ! Tu vas plus vite que ton ancien toi.",
      "Ton fantôme n'a rien pu faire, bravo !",
    ],
  },
  ghostLost: {
    mood: "encourage",
    texts: [
      "Ton fantôme t'a devancé. Revanche ?",
      "Pas loin ! Encore une course et tu le rattrapes.",
    ],
  },
  reviewMastered: {
    mood: "cheer",
    texts: ["Ces touches ne te font plus peur !", "Révision réussie, bravo !"],
  },
  reviewPartial: {
    mood: "encourage",
    texts: [
      "Ça progresse ! Encore une séance et ce sera réglé.",
      "On y est presque, ces touches vont céder.",
    ],
  },
  nothingToReview: {
    mood: "think",
    texts: [
      "Je n'ai pas encore repéré de touche fragile. Joue quelques leçons et je te dirai.",
    ],
  },
  reviewDone: {
    mood: "cheer",
    texts: ["Plus rien à réviser, toutes tes touches sont au niveau !"],
  },
};

/** Humeur et phrase (tirée au hasard) pour un moment. */
export function mascotLine(
  moment: Moment,
  random: () => number = Math.random,
): { mood: Mood; text: string } {
  const { mood, texts } = LINES[moment];
  return {
    mood,
    text: texts[Math.floor(random() * texts.length)] ?? texts[0] ?? "",
  };
}

/** Moment d'une fin de leçon : le plus marquant l'emporte. */
export function lessonMoment(o: {
  passed: boolean;
  stars: number;
  test: boolean;
  badges: number;
  goalReached: boolean;
}): Moment {
  if (!o.passed) return "lessonFailed";
  if (o.badges > 0) return "badge";
  if (o.goalReached) return "goalReached";
  if (o.test) return "testPassed";
  return o.stars >= 3 ? "lessonPerfect" : "lessonPassed";
}

/** Moment d'une fin de partie d'entraînement. */
export function practiceMoment(o: {
  record: boolean;
  badges: number;
  goalReached: boolean;
  /** Écart avec le fantôme (positif : battu), s'il y avait une course. */
  ghostDelta?: number | null;
}): Moment {
  if (o.badges > 0) return "badge";
  if (o.ghostDelta != null)
    return o.ghostDelta > 0 ? "ghostBeaten" : "ghostLost";
  if (o.record) return "record";
  if (o.goalReached) return "goalReached";
  return "practice";
}
