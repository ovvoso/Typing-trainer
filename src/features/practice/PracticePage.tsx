import { useEffect, useMemo, useState } from "react";
import { weakKeys, type Heatmap } from "../keyboard/heatmap";
import type { PlayRewards } from "../rewards/rewards";
import { recordPlay } from "../session/recordPlay";
import {
  bestWpm,
  compareRun,
  saveRun,
  type RunResult,
  type RunComparison,
} from "../stats/history";
import { selectStats } from "../typing/engine";
import {
  accentsPreference,
  langPreference,
  type Lang,
} from "../typing/generate";
import { Results } from "../typing/Results";
import { Toolbar } from "../typing/Toolbar";
import { TypingFooter } from "../typing/TypingFooter";
import { TypingView } from "../typing/TypingView";
import {
  useTypingEngine,
  type EngineConfig,
  type EngineState,
  type Mode,
} from "../typing/useTypingEngine";

/** Réglages de l'entraînement libre. */
type PracticeConfig = Omit<EngineConfig, "lesson" | "focus" | "session"> & {
  /** Mode « touches faibles » activé. */
  weakKeys: boolean;
};

interface Props {
  history: readonly RunResult[];
  heatmap: Heatmap;
  onType: (correct: boolean) => void;
  /** Une partie vient d'être enregistrée (rafraîchit l'objectif du jour). */
  onPlayed: (now: number) => void;
}

/** Entraînement libre : durée ou nombre de mots, options de texte. */
export function PracticePage({ history, heatmap, onType, onPlayed }: Props) {
  const [config, setConfig] = useState<PracticeConfig>(() => ({
    mode: "time",
    amount: 30,
    lang: langPreference.load(),
    punctuation: false,
    accents: accentsPreference.load() === "true",
    numbers: false,
    weakKeys: false,
  }));
  // Comparaison de la dernière partie avec les précédentes (écran de fin).
  const [comparison, setComparison] = useState<RunComparison | null>(null);
  // Série affichée sur l'écran de fin quand la partie valide l'objectif.
  const [goalStreak, setGoalStreak] = useState<number | null>(null);
  const [rewards, setRewards] = useState<PlayRewards | null>(null);
  const focusKeys = useMemo(() => weakKeys(heatmap), [heatmap]);

  const engineConfig: EngineConfig = {
    mode: config.mode,
    amount: config.amount,
    lang: config.lang,
    punctuation: config.punctuation,
    accents: config.accents,
    numbers: config.numbers,
    lesson: null,
    focus: config.weakKeys ? focusKeys : null,
  };

  const handleFinish = (finished: EngineState) => {
    const result = selectStats(finished);
    const now = Date.now();
    const run: Omit<RunResult, "id"> = {
      date: now,
      mode: config.mode,
      amount: config.amount,
      wpm: result.wpm,
      raw: result.raw,
      accuracy: result.accuracy,
      chars: result.correctChars,
      errors: result.incorrectChars,
    };
    const outcome = recordPlay(finished, now, undefined, (data) => {
      setComparison(compareRun(data.history.runs, run));
      return { history: saveRun(data.history, run) };
    });
    setGoalStreak(outcome.goalStreak);
    setRewards(outcome.rewards);
    onPlayed(now);
  };

  const { target, input, status, timeLeft, stats, samples, keyStats, reset } =
    useTypingEngine(engineConfig, { onType, onFinish: handleFinish });

  // Tab = recommencer ; Entrée = rejouer sur l'écran de fin.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Tab" || (e.key === "Enter" && status === "finished")) {
        e.preventDefault();
        reset();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [reset, status]);

  const update = (patch: Partial<PracticeConfig>) => {
    setConfig((c) => ({ ...c, ...patch }));
  };

  if (status === "finished") {
    return (
      <Results
        stats={stats}
        samples={samples}
        mode={engineConfig.mode}
        amount={engineConfig.amount}
        best={bestWpm(history)}
        comparison={comparison}
        keyStats={keyStats}
        goalReachedStreak={goalStreak}
        rewards={rewards}
        onRestart={reset}
      />
    );
  }

  const weakKeysNote = config.weakKeys ? (
    Object.keys(focusKeys).length > 0 ? (
      <>
        Touches ciblées :{" "}
        <span className="font-mono font-bold text-accent-ink">
          {Object.keys(focusKeys).join(" · ")}
        </span>
      </>
    ) : (
      "Joue quelques parties pour repérer tes touches faibles."
    )
  ) : null;

  return (
    <>
      <TypingView
        header={
          <Toolbar
            mode={config.mode}
            amount={config.amount}
            lang={config.lang}
            punctuation={config.punctuation}
            accents={config.accents}
            numbers={config.numbers}
            onChange={(mode: Mode, amount: number) => {
              update({ mode, amount });
            }}
            onSetLang={(lang: Lang) => {
              langPreference.save(lang);
              update({ lang });
            }}
            onTogglePunctuation={() => {
              update({ punctuation: !config.punctuation });
            }}
            onToggleAccents={() => {
              accentsPreference.save(config.accents ? "false" : "true");
              update({ accents: !config.accents });
            }}
            onToggleNumbers={() => {
              update({ numbers: !config.numbers });
            }}
            weakKeys={config.weakKeys}
            onToggleWeakKeys={() => {
              update({ weakKeys: !config.weakKeys });
            }}
          />
        }
        note={weakKeysNote}
        status={status}
        live={
          engineConfig.mode === "time"
            ? Math.ceil(timeLeft)
            : `${stats.wpm} mpm`
        }
        target={target}
        input={input}
      />
      <TypingFooter nextChar={target[input.length] ?? null} heatmap={heatmap} />
    </>
  );
}
