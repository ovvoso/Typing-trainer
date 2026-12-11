/**
 * Réactions de Clac pendant la frappe : il suit la série de bonnes touches,
 * les erreurs et la fin du texte, et ne parle qu'aux moments qui comptent
 * (paliers, faute après une belle série, fautes rapprochées). Pur et en
 * O(1) par frappe : appelé à chaque touche.
 */

import { createPreference } from "../../shared/storage";
import type { Mood } from "./Mascot";

/** Clac peut être masqué pendant la frappe (choix mémorisé). */
export const liveClacPreference = createPreference(
  "live-clac",
  "on",
  (value): value is "on" | "off" => value === "on" || value === "off",
);

export interface LiveLine {
  mood: Mood;
  text: string;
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
const STREAKS: Readonly<Record<number, readonly string[]>> = {
  10: ["10 sans faute, joli !", "Ça part bien, 10 d'affilée !"],
  25: ["25 d'affilée ! Tu es dans le rythme.", "25 sans faute, continue !"],
  50: ["50 sans faute ! Tes doigts volent !", "50 d'affilée, quelle série !"],
  100: ["100 d'affilée ! Champion !", "100 sans faute, incroyable !"],
};

const AFTER_STREAK = [
  "Oups ! Ce n'est rien, reprends ton rythme.",
  "Petite faute, on repart !",
];

const TOO_FAST = [
  "Ralentis un peu : la précision d'abord, la vitesse suivra.",
  "Doucement ! Regarde bien chaque lettre.",
];

const START = ["C'est parti !", "Allez, je suis avec toi !"];
const ALMOST = ["Plus que quelques lettres, tiens bon !", "Presque fini !"];

/** Après une faute, Clac attend tant de touches avant d'en relever une autre. */
const CLOSE_ERRORS = 6;
/** Fin du texte annoncée (seulement pour un texte de longueur fixe). */
const ALMOST_LEFT = 12;
const ALMOST_MAX_TARGET = 500;

function say(state: LiveState, mood: Mood, texts: readonly string[]) {
  const said = state.said + 1;
  return {
    ...state,
    said,
    line: { mood, text: texts[said % texts.length] ?? "" },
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
