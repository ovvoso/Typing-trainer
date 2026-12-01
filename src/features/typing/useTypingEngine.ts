import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  createEngineState,
  selectStats,
  selectTimeLeft,
  type EngineAction,
  type EngineState,
  type Mode,
} from "./engine";
import { createEngineStore } from "./engineStore";
import {
  generateWords,
  type GenerateOptions,
  type Lang,
  type LessonText,
} from "./generate";

export type { EngineState, EngineStats, Mode, Sample, Status } from "./engine";

export interface EngineConfig {
  mode: Mode;
  /** Secondes (mode time) ou nombre de mots (mode words). */
  amount: number;
  lang: Lang;
  punctuation: boolean;
  accents: boolean;
  numbers: boolean;
  lesson: LessonText | null;
  /**
   * Mode « touches faibles » : touches ciblées et leur poids, ou `null`.
   * Seule son activation relance une partie ; les poids sont relus à chaque
   * nouveau texte (ils évoluent après chaque partie).
   */
  focus: Readonly<Record<string, number>> | null;
  /** Identifie la séance (ex. id de leçon) : la changer relance une partie. */
  session?: string;
}

export interface EngineHandlers {
  /** Appelé à chaque caractère tapé (pour le son). */
  onType?: (correct: boolean) => void;
  /** Appelé une seule fois, au moment exact où la partie se termine. */
  onFinish?: (state: EngineState) => void;
}

/** Mots générés par bloc en mode time. */
const CHUNK = 30;
/** On rallonge le texte quand il reste moins de caractères que ce seuil. */
const EXTEND_THRESHOLD = 40;

function generateOptions(config: EngineConfig): GenerateOptions {
  return {
    lang: config.lang,
    punctuation: config.punctuation,
    accents: config.accents,
    numbers: config.numbers,
    lesson: config.lesson,
    focus: config.focus,
  };
}

function initialWords(config: EngineConfig): string[] {
  return generateWords(
    config.mode === "words" ? config.amount : CHUNK,
    generateOptions(config),
  );
}

function configKey(config: EngineConfig): string {
  return [
    config.mode,
    config.amount,
    config.lang,
    config.punctuation,
    config.accents,
    config.numbers,
    config.lesson?.keys ?? "",
    config.lesson?.newKeys ?? "",
    config.lesson?.words ? "words" : "",
    config.lesson?.capitals ? "capitals" : "",
    config.session ?? "",
    config.focus ? "focus" : "",
  ].join("|");
}

/**
 * Relie le moteur pur (`lib/engine`) à React.
 *
 * - Les frappes sont lues sur `window` et appliquées sans attendre de rendu.
 * - L'horloge ne tourne qu'une fois par seconde (échantillon du graphique et
 *   compte à rebours), alignée sur le début de la partie.
 */
export function useTypingEngine(
  config: EngineConfig,
  handlers?: EngineHandlers,
  /** `false` quand la zone de frappe n'est pas affichée : le clavier est ignoré. */
  active = true,
) {
  const [store] = useState(() =>
    createEngineStore(
      createEngineState(config.mode, config.amount, initialWords(config)),
    ),
  );
  const state = useSyncExternalStore(store.subscribe, store.getState);

  // Dernières valeurs des props, lues par les gestionnaires d'événements.
  const latest = useRef({ config, handlers, active });
  useLayoutEffect(() => {
    latest.current = { config, handlers, active };
  });

  const send = useCallback(
    (action: EngineAction) => {
      const { prev, next } = store.dispatch(action);
      if (prev.status !== "finished" && next.status === "finished") {
        latest.current.handlers?.onFinish?.(next);
      }
    },
    [store],
  );

  const reset = useCallback(() => {
    const current = latest.current.config;
    send({
      type: "reset",
      mode: current.mode,
      amount: current.amount,
      words: initialWords(current),
    });
  }, [send]);

  // Nouvelle partie quand le mode ou les options changent (avant l'affichage,
  // pour ne jamais montrer l'ancien texte).
  const key = configKey(config);
  const appliedKey = useRef(key);
  useLayoutEffect(() => {
    if (appliedKey.current === key) return;
    appliedKey.current = key;
    reset();
  }, [key, reset]);

  // Zone de frappe masquée (autre onglet) : la partie en cours est abandonnée.
  useLayoutEffect(() => {
    if (!active) reset();
  }, [active, reset]);

  // Horloge : un tic par seconde écoulée depuis le début de la partie.
  const { status, startedAt } = state;
  useEffect(() => {
    if (status !== "running" || startedAt === null) return;
    let timer: number;
    const schedule = () => {
      const elapsed = performance.now() - startedAt;
      const delay = 1000 - (elapsed % 1000);
      timer = window.setTimeout(() => {
        send({ type: "tick", now: performance.now() });
        schedule();
      }, delay);
    };
    schedule();
    return () => {
      window.clearTimeout(timer);
    };
  }, [status, startedAt, send]);

  // Clavier.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!latest.current.active) return;
      // Raccourcis ignorés, mais pas AltGr (Ctrl + Alt sous Windows), qui
      // produit des caractères comme « @ » ou « { ».
      const altGr = e.getModifierState("AltGraph");
      if (!altGr && (e.ctrlKey || e.metaKey || e.altKey)) return;
      const current = store.getState();
      if (current.status === "finished") return;

      if (e.key === "Backspace") {
        e.preventDefault();
        send({ type: "backspace" });
        return;
      }

      // On n'accepte que les caractères imprimables.
      if (e.key.length !== 1) return;
      e.preventDefault();

      const expected = current.target.charAt(current.input.length);
      latest.current.handlers?.onType?.(e.key === expected);
      send({ type: "type", key: e.key, now: performance.now() });

      // Mode time : on rallonge le texte à l'approche de la fin.
      const { config: cfg } = latest.current;
      const after = store.getState();
      if (
        cfg.mode === "time" &&
        after.status === "running" &&
        after.target.length - after.input.length < EXTEND_THRESHOLD
      ) {
        send({
          type: "extend",
          words: generateWords(CHUNK, generateOptions(cfg)),
          expectedLength: after.target.length,
        });
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [store, send]);

  const stats = useMemo(() => selectStats(state), [state]);

  return {
    words: state.words,
    target: state.target,
    input: state.input,
    status: state.status,
    timeLeft: selectTimeLeft(state),
    stats,
    samples: state.samples,
    keyStats: state.keyStats,
    /** Début de la partie (`performance.now()`), ou `null`. */
    startedAt: state.startedAt,
    reset,
  };
}
