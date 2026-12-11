/**
 * Moteur de frappe pur (aucune dépendance à React ni au DOM).
 *
 * Tout l'état d'une partie vit dans `EngineState`, et chaque événement
 * (touche, retour arrière, tic d'horloge…) produit un nouvel état via
 * `engineReducer`. Les compteurs sont mis à jour de façon incrémentale :
 * une frappe coûte O(1), quelle que soit la longueur du texte.
 */

import type { KeyStat } from "../keyboard/heatmap";
import { NO_HABITS, recordBackspace, recordKey, type Habits } from "./habits";

export type Mode = "time" | "words";
export type Status = "idle" | "running" | "finished";

export type KeyStats = Readonly<Record<string, KeyStat>>;

/** Point de mesure enregistré chaque seconde pour le graphique. */
export interface Sample {
  second: number;
  /** Temps écoulé exact depuis le début (ms). */
  elapsedMs: number;
  /** Caractères tapés à cet instant (pour la régularité). */
  typed: number;
  wpm: number;
  raw: number;
  /** Erreurs survenues pendant cette seconde. */
  errors: number;
}

export interface EngineStats {
  wpm: number;
  raw: number;
  accuracy: number;
  correctChars: number;
  incorrectChars: number;
  totalKeystrokes: number;
}

export interface EngineState {
  readonly mode: Mode;
  /** Secondes (mode time) ou nombre de mots (mode words). */
  readonly amount: number;
  readonly status: Status;
  readonly words: readonly string[];
  readonly target: string;
  readonly input: string;
  /** Caractères de `input` identiques à `target` à la même position. */
  readonly correctInInput: number;
  /** Frappes brutes, y compris les erreurs corrigées ensuite. */
  readonly correctKeystrokes: number;
  readonly incorrectKeystrokes: number;
  /** Stats par touche attendue (minuscule ou " "), pour la heatmap. */
  readonly keyStats: KeyStats;
  readonly startedAt: number | null;
  readonly finishedAt: number | null;
  /** Horodatage du dernier événement daté (frappe ou tic d'horloge). */
  readonly now: number;
  readonly samples: readonly Sample[];
  readonly errorsAtLastSample: number;
  /**
   * Début (dans `target`) de chaque mot où une erreur a été faite, même
   * corrigée ensuite, dans l'ordre. Sert à la révision des mots ratés.
   */
  readonly missedWordStarts: readonly number[];
  /** Habitudes de frappe (confusions, temps, pauses…) pour le coach. */
  readonly habits: Habits;
}

export type EngineAction =
  | { type: "reset"; mode: Mode; amount: number; words: readonly string[] }
  | { type: "type"; key: string; now: number }
  | { type: "backspace" }
  | { type: "tick"; now: number }
  /** Rallonge le texte (mode time). Ignoré si le texte a déjà changé de taille. */
  | { type: "extend"; words: readonly string[]; expectedLength: number };

/** Durée minimale (en minutes) pour éviter des WPM absurdes au démarrage. */
const MIN_ELAPSED_MIN = 1 / 600;

export function createEngineState(
  mode: Mode,
  amount: number,
  words: readonly string[],
): EngineState {
  return {
    mode,
    amount,
    status: "idle",
    words,
    target: words.join(" "),
    input: "",
    correctInInput: 0,
    correctKeystrokes: 0,
    incorrectKeystrokes: 0,
    keyStats: {},
    startedAt: null,
    finishedAt: null,
    now: 0,
    samples: [],
    errorsAtLastSample: 0,
    missedWordStarts: [],
    habits: NO_HABITS,
  };
}

/**
 * Note le mot de la position `pos` comme raté (une seule fois). Une erreur
 * sur l'espace compte pour le mot qui précède.
 */
function addMissedWord(
  starts: readonly number[],
  target: string,
  pos: number,
): readonly number[] {
  const at = target.charAt(pos) === " " ? pos - 1 : pos;
  if (at < 0) return starts;
  const start = target.lastIndexOf(" ", at) + 1;
  return starts[starts.length - 1] === start ? starts : [...starts, start];
}

/** Ponctuation retirée autour d'un mot (« bonjour, » devient « bonjour »). */
const EDGES = /^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu;

/**
 * Mots où une erreur a été faite pendant la partie, sans doublon, sans la
 * ponctuation qui les entoure. Les mots d'une seule lettre sont ignorés.
 */
export function missedWords(state: Readonly<EngineState>): string[] {
  const out = new Set<string>();
  for (const start of state.missedWordStarts) {
    const end = state.target.indexOf(" ", start);
    const word = state.target
      .slice(start, end === -1 ? undefined : end)
      .replace(EDGES, "");
    if (word.length > 1) out.add(word);
  }
  return [...out];
}

/** Touche utilisée comme clé de heatmap pour un caractère attendu. */
export function heatmapKey(expected: string): string {
  return expected === " " ? " " : expected.toLowerCase();
}

function wordsPerMinute(chars: number, elapsedMs: number): number {
  const minutes = Math.max(elapsedMs / 60_000, MIN_ELAPSED_MIN);
  return Math.round(chars / 5 / minutes);
}

function takeSample(state: EngineState, elapsedMs: number): EngineState {
  const errorsNow = state.incorrectKeystrokes;
  const sample: Sample = {
    second: Math.round(elapsedMs / 1000),
    elapsedMs,
    typed: state.input.length,
    wpm: wordsPerMinute(state.correctInInput, elapsedMs),
    raw: wordsPerMinute(state.input.length, elapsedMs),
    errors: Math.max(0, errorsNow - state.errorsAtLastSample),
  };
  // Une seule mesure par seconde : la mesure finale peut tomber sur la même
  // seconde (arrondie) que le dernier tic ; elle le remplace alors.
  const last = state.samples[state.samples.length - 1];
  const samples =
    last && last.second >= sample.second
      ? [
          ...state.samples.slice(0, -1),
          {
            ...sample,
            second: last.second,
            errors: last.errors + sample.errors,
          },
        ]
      : [...state.samples, sample];
  return { ...state, samples, errorsAtLastSample: errorsNow };
}

function finish(state: EngineState, now: number): EngineState {
  const startedAt = state.startedAt ?? now;
  const end =
    state.mode === "time"
      ? Math.min(now, startedAt + state.amount * 1000)
      : now;
  return {
    ...takeSample(state, end - startedAt),
    status: "finished",
    finishedAt: end,
    now: end,
  };
}

function typeKey(state: EngineState, key: string, now: number): EngineState {
  if (state.status === "finished") return state;

  const pos = state.input.length;
  const expected = state.target.charAt(pos);
  // Plus rien à taper (ne devrait pas arriver : la partie est alors finie).
  if (expected === "") return state;

  const correct = key === expected;
  const statKey = heatmapKey(expected);
  const prevStat = state.keyStats[statKey];

  const next: EngineState = {
    ...state,
    status: "running",
    startedAt: state.startedAt ?? now,
    now,
    input: state.input + key,
    correctInInput: state.correctInInput + (correct ? 1 : 0),
    correctKeystrokes: state.correctKeystrokes + (correct ? 1 : 0),
    incorrectKeystrokes: state.incorrectKeystrokes + (correct ? 0 : 1),
    keyStats: {
      ...state.keyStats,
      [statKey]: {
        attempts: (prevStat?.attempts ?? 0) + 1,
        errors: (prevStat?.errors ?? 0) + (correct ? 0 : 1),
      },
    },
    missedWordStarts: correct
      ? state.missedWordStarts
      : addMissedWord(state.missedWordStarts, state.target, pos),
    habits: recordKey(state.habits, expected, key, statKey, now),
  };

  if (next.mode === "words" && next.input.length >= next.target.length) {
    return finish(next, now);
  }
  return next;
}

function backspace(state: EngineState): EngineState {
  if (state.status !== "running" || state.input === "") return state;
  const pos = state.input.length - 1;
  const wasCorrect = state.input.charAt(pos) === state.target.charAt(pos);
  return {
    ...state,
    input: state.input.slice(0, pos),
    correctInInput: state.correctInInput - (wasCorrect ? 1 : 0),
    habits: recordBackspace(state.habits),
  };
}

function tick(state: EngineState, now: number): EngineState {
  if (state.status !== "running" || state.startedAt === null) return state;

  const elapsedMs = now - state.startedAt;
  if (state.mode === "time" && elapsedMs >= state.amount * 1000) {
    return finish(state, now);
  }

  const lastSecond = state.samples[state.samples.length - 1]?.second ?? 0;
  const second = Math.floor(elapsedMs / 1000);
  const ticked: EngineState = { ...state, now };
  return second > lastSecond ? takeSample(ticked, second * 1000) : ticked;
}

export function engineReducer(
  state: EngineState,
  action: EngineAction,
): EngineState {
  switch (action.type) {
    case "reset":
      return createEngineState(action.mode, action.amount, action.words);
    case "type":
      return typeKey(state, action.key, action.now);
    case "backspace":
      return backspace(state);
    case "tick":
      return tick(state, action.now);
    case "extend": {
      if (state.target.length !== action.expectedLength) return state;
      const words = [...state.words, ...action.words];
      return { ...state, words, target: words.join(" ") };
    }
  }
}

/** Statistiques affichées, calculées en O(1) à partir de l'état. */
export function selectStats(state: EngineState): EngineStats {
  const totalKeystrokes = state.correctKeystrokes + state.incorrectKeystrokes;
  const end = state.finishedAt ?? state.now;
  const elapsedMs = state.startedAt === null ? 0 : end - state.startedAt;

  return {
    wpm: wordsPerMinute(state.correctInInput, elapsedMs),
    raw: wordsPerMinute(state.input.length, elapsedMs),
    accuracy: totalKeystrokes
      ? Math.round((state.correctKeystrokes / totalKeystrokes) * 100)
      : 100,
    correctChars: state.correctInInput,
    incorrectChars: state.input.length - state.correctInInput,
    totalKeystrokes,
  };
}

/** Secondes restantes en mode time (le temps total sinon). */
export function selectTimeLeft(state: EngineState): number {
  if (state.mode !== "time" || state.startedAt === null) return state.amount;
  const end = state.finishedAt ?? state.now;
  return Math.max(0, state.amount - (end - state.startedAt) / 1000);
}
