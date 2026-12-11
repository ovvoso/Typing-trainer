/**
 * Réactions de Clac pendant la frappe : il suit la série de bonnes touches,
 * les erreurs et la fin du texte, et ne parle qu'aux moments qui comptent
 * (paliers, faute après une belle série, fautes rapprochées). Pur et en
 * O(1) par frappe : appelé à chaque touche.
 */

import { createPreference } from "../../shared/storage";
import type { Text } from "../../shared/i18n";
import type { Mood } from "./Mascot";

/** Clac peut être masqué pendant la frappe (choix mémorisé). */
export const liveClacPreference = createPreference(
  "live-clac",
  "on",
  (value): value is "on" | "off" => value === "on" || value === "off",
);

export interface LiveLine {
  mood: Mood;
  text: Text;
}

export interface LiveState {
  /** Longueur de la saisie au dernier appel. */
  length: number;
  /** Bonnes touches d'affilée. */
  streak: number;
  /** Position (dans la saisie) de la dernière faute, ou -1. */
  lastError: number;
  /** Ce que Clac dit, et un compteur pour relancer l'animation. */
  line: LiveLine | null;
  said: number;
}

export const LIVE_START: LiveState = {
  length: 0,
  streak: 0,
  lastError: -1,
  line: null,
  said: 0,
};

/** Paliers de bonnes touches d'affilée qui méritent un bravo. */
const STREAKS: Readonly<Record<number, readonly Text[]>> = {
  10: [
    { fr: "10 sans faute, joli !", en: "10 without a mistake, nice!" },
    { fr: "Ça part bien, 10 d'affilée !", en: "Great start, 10 in a row!" },
  ],
  25: [
    {
      fr: "25 d'affilée ! Tu es dans le rythme.",
      en: "25 in a row! You're in the groove.",
    },
    {
      fr: "25 sans faute, continue !",
      en: "25 without a mistake, keep going!",
    },
  ],
  50: [
    {
      fr: "50 sans faute ! Tes doigts volent !",
      en: "50 without a mistake! Your fingers are flying!",
    },
    { fr: "50 d'affilée, quelle série !", en: "50 in a row, what a streak!" },
  ],
  100: [
    { fr: "100 d'affilée ! Champion !", en: "100 in a row! Champion!" },
    {
      fr: "100 sans faute, incroyable !",
      en: "100 without a mistake, amazing!",
    },
  ],
};

const AFTER_STREAK: readonly Text[] = [
  {
    fr: "Oups ! Ce n'est rien, reprends ton rythme.",
    en: "Oops! No big deal, get back into your rhythm.",
  },
  { fr: "Petite faute, on repart !", en: "Small slip, off we go again!" },
];

const TOO_FAST: readonly Text[] = [
  {
    fr: "Ralentis un peu : la précision d'abord, la vitesse suivra.",
    en: "Slow down a little: accuracy first, speed will follow.",
  },
  {
    fr: "Doucement ! Regarde bien chaque lettre.",
    en: "Easy! Look carefully at each letter.",
  },
];

const START: readonly Text[] = [
  { fr: "C'est parti !", en: "Here we go!" },
  { fr: "Allez, je suis avec toi !", en: "Come on, I'm with you!" },
];
const ALMOST: readonly Text[] = [
  {
    fr: "Plus que quelques lettres, tiens bon !",
    en: "Just a few letters left, hang on!",
  },
  { fr: "Presque fini !", en: "Almost done!" },
];

/** Après une faute, Clac attend tant de touches avant d'en relever une autre. */
const CLOSE_ERRORS = 6;
/** Fin du texte annoncée (seulement pour un texte de longueur fixe). */
const ALMOST_LEFT = 12;
const ALMOST_MAX_TARGET = 500;

function say(state: LiveState, mood: Mood, texts: readonly Text[]) {
  const said = state.said + 1;
  return {
    ...state,
    said,
    line: { mood, text: texts[said % texts.length] ?? { fr: "", en: "" } },
  };
}

/** Nouvel état après un changement de la saisie. */
export function nextLive(
  state: LiveState,
  input: string,
  target: string,
): LiveState {
  if (input.length === 0) return { ...LIVE_START, said: state.said };
  if (input.length <= state.length) return { ...state, length: input.length };

  const at = input.length - 1;
  const moved = { ...state, length: input.length };
  if (input[at] !== target[at]) {
    const close = state.lastError >= 0 && at - state.lastError <= CLOSE_ERRORS;
    const next = { ...moved, streak: 0, lastError: at };
    if (state.streak >= 8) return say(next, "encourage", AFTER_STREAK);
    if (close) return say(next, "think", TOO_FAST);
    return next;
  }

  const streak = state.streak + 1;
  const next = { ...moved, streak };
  const milestone = STREAKS[streak];
  if (milestone) return say(next, "cheer", milestone);
  if (input.length === 1) return say(next, "happy", START);
  if (
    target.length <= ALMOST_MAX_TARGET &&
    target.length - input.length === ALMOST_LEFT
  ) {
    return say(next, "cheer", ALMOST);
  }
  return next;
}
