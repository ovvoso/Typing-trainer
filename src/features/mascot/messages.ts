import type { Text } from "../../shared/i18n";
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
  texts: readonly Text[];
}

const LINES: Readonly<Record<Moment, Line>> = {
  welcome: {
    mood: "wave",
    texts: [
      {
        fr: `Salut, moi c'est ${MASCOT_NAME} ! Je t'accompagne pour taper vite sans regarder.`,
        en: `Hi, I'm ${MASCOT_NAME}! I'll help you type fast without looking.`,
      },
    ],
  },
  lessonPerfect: {
    mood: "cheer",
    texts: [
      {
        fr: "Trois étoiles ! Tes doigts volent !",
        en: "Three stars! Your fingers are flying!",
      },
      { fr: "Parfait, rien à redire !", en: "Perfect, nothing to add!" },
      {
        fr: "Waouh, un sans-faute de champion !",
        en: "Wow, a champion's flawless run!",
      },
    ],
  },
  lessonPassed: {
    mood: "cheer",
    texts: [
      { fr: "Bravo, leçon validée !", en: "Well done, lesson passed!" },
      { fr: "Bien joué, on continue ?", en: "Nice one, shall we keep going?" },
      { fr: "Encore une étape de franchie !", en: "One more step cleared!" },
    ],
  },
  testPassed: {
    mood: "cheer",
    texts: [
      {
        fr: "Contrôle réussi ! Tu progresses à toute vitesse.",
        en: "Test passed! You're improving fast.",
      },
      { fr: "Chapitre en poche, bravo !", en: "Chapter done, well done!" },
    ],
  },
  lessonFailed: {
    mood: "encourage",
    texts: [
      {
        fr: "Pas grave, on réessaie ensemble !",
        en: "No worries, let's try again together!",
      },
      {
        fr: "Tu y es presque, respire et recommence.",
        en: "You're almost there, breathe and try again.",
      },
      {
        fr: "Chaque essai rend tes doigts plus sûrs.",
        en: "Every try makes your fingers surer.",
      },
    ],
  },
  goalReached: {
    mood: "cheer",
    texts: [
      {
        fr: "Objectif du jour atteint ! On se revoit demain ?",
        en: "Daily goal reached! See you tomorrow?",
      },
      {
        fr: "Ta série continue, bravo !",
        en: "Your streak goes on, well done!",
      },
    ],
  },
  badge: {
    mood: "cheer",
    texts: [
      {
        fr: "Nouveau badge ! Je suis fier de toi.",
        en: "New badge! I'm proud of you.",
      },
      { fr: "Un badge de plus, bravo !", en: "One more badge, well done!" },
    ],
  },
  record: {
    mood: "cheer",
    texts: [
      {
        fr: "Nouveau record ! Tu n'as jamais tapé aussi vite.",
        en: "New record! You've never typed this fast.",
      },
    ],
  },
  practice: {
    mood: "happy",
    texts: [
      { fr: "Belle partie ! Une autre ?", en: "Great game! Another one?" },
      {
        fr: "Chaque partie compte, continue comme ça.",
        en: "Every game counts, keep it up.",
      },
      {
        fr: "Tes doigts s'échauffent bien !",
        en: "Your fingers are warming up nicely!",
      },
    ],
  },
  ghostBeaten: {
    mood: "cheer",
    texts: [
      {
        fr: "Fantôme battu ! Tu vas plus vite que ton ancien toi.",
        en: "Ghost beaten! You're faster than your old self.",
      },
      {
        fr: "Ton fantôme n'a rien pu faire, bravo !",
        en: "Your ghost didn't stand a chance, well done!",
      },
    ],
  },
  ghostLost: {
    mood: "encourage",
    texts: [
      {
        fr: "Ton fantôme t'a devancé. Revanche ?",
        en: "Your ghost got ahead. Rematch?",
      },
      {
        fr: "Pas loin ! Encore une course et tu le rattrapes.",
        en: "So close! One more race and you'll catch it.",
      },
    ],
  },
  reviewMastered: {
    mood: "cheer",
    texts: [
      {
        fr: "Ces touches ne te font plus peur !",
        en: "These keys don't scare you anymore!",
      },
      { fr: "Révision réussie, bravo !", en: "Review passed, well done!" },
    ],
  },
  reviewPartial: {
    mood: "encourage",
    texts: [
      {
        fr: "Ça progresse ! Encore une séance et ce sera réglé.",
        en: "Getting there! One more session and it's sorted.",
      },
      {
        fr: "On y est presque, ces touches vont céder.",
        en: "Almost there, these keys will give in.",
      },
    ],
  },
  nothingToReview: {
    mood: "think",
    texts: [
      {
        fr: "Je n'ai pas encore repéré de touche fragile. Joue quelques leçons et je te dirai.",
        en: "I haven't spotted a weak key yet. Play a few lessons and I'll tell you.",
      },
    ],
  },
  reviewDone: {
    mood: "cheer",
    texts: [
      {
        fr: "Plus rien à réviser, toutes tes touches sont au niveau !",
        en: "Nothing left to review, all your keys are up to speed!",
      },
    ],
  },
};

/** Humeur et phrase (tirée au hasard) pour un moment. */
export function mascotLine(
  moment: Moment,
  random: () => number = Math.random,
): { mood: Mood; text: Text } {
  const { mood, texts } = LINES[moment];
  const text = texts[Math.floor(random() * texts.length)] ?? texts[0];
  return { mood, text: text ?? { fr: "", en: "" } };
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
