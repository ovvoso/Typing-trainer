import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { generateWords, type Lang } from "../lib/generate";

export type Mode = "time" | "words";
export type Status = "idle" | "running" | "finished";

export interface EngineConfig {
  mode: Mode;
  amount: number; // secondes (time) ou nombre de mots (words)
  lang: Lang;
  punctuation: boolean;
  accents: boolean;
  numbers: boolean;
  lesson: { keys: string; newKeys: string } | null;
}

export interface EngineStats {
  wpm: number;
  raw: number;
  accuracy: number;
  correctChars: number;
  incorrectChars: number;
  totalKeystrokes: number;
}

// Point de mesure enregistré chaque seconde pour le graphique.
export interface Sample {
  second: number;
  wpm: number;
  raw: number;
  errors: number; // erreurs survenues pendant cette seconde
}

const CHUNK = 30; // mots générés par bloc (mode time)

export interface EngineHandlers {
  onType?: (correct: boolean) => void;
}

export function useTypingEngine(
  config: EngineConfig,
  handlers?: EngineHandlers,
) {
  const handlersRef = useRef<EngineHandlers>({});
  handlersRef.current = handlers ?? {};

  const genOpts = {
    lang: config.lang,
    punctuation: config.punctuation,
    accents: config.accents,
    numbers: config.numbers,
    lesson: config.lesson,
  };

  const [words, setWords] = useState<string[]>(() =>
    generateWords(config.mode === "words" ? config.amount : CHUNK, genOpts),
  );
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [timeLeft, setTimeLeft] = useState(config.amount);

  // Compteurs de frappes bruts (comptent aussi les erreurs corrigées).
  const keystrokes = useRef({ correct: 0, incorrect: 0 });
  // Stats par touche attendue (essais / erreurs) pour la heatmap.
  const keyStats = useRef<Record<string, { attempts: number; errors: number }>>(
    {},
  );
  const startTime = useRef<number | null>(null);
  const [now, setNow] = useState(0);

  const target = useMemo(() => words.join(" "), [words]);

  // Historique des mesures (graphique de progression).
  const [samples, setSamples] = useState<Sample[]>([]);
  const inputRef = useRef("");
  const targetRef = useRef("");
  const lastSecond = useRef(0);
  const lastErrorCount = useRef(0);
  useEffect(() => {
    inputRef.current = input;
  }, [input]);
  useEffect(() => {
    targetRef.current = target;
  }, [target]);

  // Calcule une mesure instantanée à `elapsedSec` secondes.
  const takeSample = useCallback((elapsedSec: number): Sample => {
    const inp = inputRef.current;
    const tgt = targetRef.current;
    let correct = 0;
    for (let i = 0; i < inp.length; i++) {
      if (inp[i] === tgt[i]) correct++;
    }
    const elapsedMin = Math.max(elapsedSec / 60, 1 / 600);
    const errorsNow = keystrokes.current.incorrect;
    const errDelta = errorsNow - lastErrorCount.current;
    lastErrorCount.current = errorsNow;
    return {
      second: Math.round(elapsedSec),
      wpm: Math.round(correct / 5 / elapsedMin),
      raw: Math.round(inp.length / 5 / elapsedMin),
      errors: Math.max(0, errDelta),
    };
  }, []);

  // Termine la partie en enregistrant un dernier point précis.
  const finish = useCallback(() => {
    if (startTime.current !== null) {
      const elapsed = (performance.now() - startTime.current) / 1000;
      setSamples((prev) => [...prev, takeSample(elapsed)]);
    }
    setStatus("finished");
  }, [takeSample]);

  const reset = useCallback(
    (next?: Partial<EngineConfig>) => {
      const mode = next?.mode ?? config.mode;
      const amount = next?.amount ?? config.amount;
      const opts = {
        lang: next?.lang ?? config.lang,
        punctuation: next?.punctuation ?? config.punctuation,
        accents: next?.accents ?? config.accents,
        numbers: next?.numbers ?? config.numbers,
        lesson: next?.lesson ?? config.lesson,
      };
      setWords(generateWords(mode === "words" ? amount : CHUNK, opts));
      setInput("");
      setStatus("idle");
      setTimeLeft(amount);
      keystrokes.current = { correct: 0, incorrect: 0 };
      keyStats.current = {};
      startTime.current = null;
      setNow(0);
      setSamples([]);
      lastSecond.current = 0;
      lastErrorCount.current = 0;
    },
    [
      config.mode,
      config.amount,
      config.lang,
      config.punctuation,
      config.accents,
      config.numbers,
      config.lesson?.keys,
      config.lesson?.newKeys,
    ],
  );

  // Réinitialise quand le mode / les options changent.
  useEffect(() => {
    reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    config.mode,
    config.amount,
    config.lang,
    config.punctuation,
    config.accents,
    config.numbers,
    config.lesson?.keys,
    config.lesson?.newKeys,
  ]);

  // Boucle temps (mode time) + horloge pour le WPM live.
  useEffect(() => {
    if (status !== "running") return;
    const id = window.setInterval(() => {
      const t = performance.now();
      setNow(t);
      if (startTime.current === null) return;

      const elapsed = (t - startTime.current) / 1000;

      // Un échantillon par seconde entamée.
      const sec = Math.floor(elapsed);
      if (sec > lastSecond.current) {
        lastSecond.current = sec;
        setSamples((prev) => [...prev, takeSample(sec)]);
      }

      if (config.mode === "time") {
        const left = Math.max(0, config.amount - elapsed);
        setTimeLeft(left);
        if (left <= 0) finish();
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [status, config.mode, config.amount, takeSample, finish]);

  const handleKey = useCallback(
    (e: KeyboardEvent) => {
      if (status === "finished") return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const key = e.key;

      if (key === "Backspace") {
        e.preventDefault();
        setInput((prev) => prev.slice(0, -1));
        return;
      }

      // On n'accepte que les caractères imprimables (longueur 1).
      if (key.length !== 1) return;
      e.preventDefault();

      // Démarrage au premier caractère.
      if (status === "idle") {
        startTime.current = performance.now();
        setStatus("running");
      }

      // Son de frappe (hors de setInput pour ne le jouer qu'une fois).
      handlersRef.current.onType?.(key === target[input.length]);

      setInput((prev) => {
        const pos = prev.length;
        const expected = target[pos];

        if (key === expected) keystrokes.current.correct++;
        else keystrokes.current.incorrect++;

        // Stats heatmap : indexées par la touche attendue.
        if (expected) {
          const k = expected === " " ? " " : expected.toLowerCase();
          const s = (keyStats.current[k] ??= { attempts: 0, errors: 0 });
          s.attempts++;
          if (key !== expected) s.errors++;
        }

        const nextInput = prev + key;

        // Mode words : terminé quand on atteint la fin.
        if (config.mode === "words" && nextInput.length >= target.length) {
          inputRef.current = nextInput;
          finish();
        }
        return nextInput;
      });

      // Mode time : on rallonge le texte à l'approche de la fin.
      if (config.mode === "time" && target.length - input.length < 40) {
        setWords((prev) => [...prev, ...generateWords(CHUNK, genOpts)]);
      }
    },
    [
      status,
      target,
      config.mode,
      config.lang,
      config.punctuation,
      config.accents,
      config.numbers,
      config.lesson?.keys,
      config.lesson?.newKeys,
      input.length,
      finish,
    ],
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [handleKey]);

  const stats: EngineStats = useMemo(() => {
    const { correct, incorrect } = keystrokes.current;
    const totalKeystrokes = correct + incorrect;

    // Caractères actuellement corrects dans l'input (pour le WPM net).
    let correctInInput = 0;
    for (let i = 0; i < input.length; i++) {
      if (input[i] === target[i]) correctInInput++;
    }

    const elapsedMin =
      startTime.current !== null
        ? Math.max((now - startTime.current) / 1000 / 60, 1 / 600)
        : 1 / 600;

    return {
      wpm: Math.round(correctInInput / 5 / elapsedMin),
      raw: Math.round(input.length / 5 / elapsedMin),
      accuracy: totalKeystrokes ? Math.round((correct / totalKeystrokes) * 100) : 100,
      correctChars: correctInInput,
      incorrectChars: input.length - correctInInput,
      totalKeystrokes,
    };
  }, [input, target, now]);

  return {
    words,
    target,
    input,
    status,
    timeLeft,
    stats,
    samples,
    keyStats,
    reset,
  };
}
