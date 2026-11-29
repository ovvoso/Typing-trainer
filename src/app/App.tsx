import { useCallback, useEffect, useMemo, useState } from "react";
import {
  useTypingEngine,
  type EngineConfig,
  type EngineState,
  type Mode,
} from "../features/typing/useTypingEngine";
import { selectStats } from "../features/typing/engine";
import {
  accentsPreference,
  langPreference,
  type Lang,
} from "../features/typing/generate";
import { TypingArea } from "../features/typing/TypingArea";
import { Toolbar } from "../features/typing/Toolbar";
import { Results } from "../features/typing/Results";
import { LessonList } from "../features/lessons/LessonList";
import {
  bestWpm,
  clearHistory,
  loadHistory,
  saveRun,
  compareRun,
  type RunComparison,
  type RunResult,
} from "../features/stats/history";
import { StatsPage } from "../features/stats/StatsPage";
import { ThemePicker } from "../features/settings/ThemePicker";
import { useTheme } from "../features/settings/useTheme";
import { VirtualKeyboard } from "../features/keyboard/VirtualKeyboard";
import {
  clearHeatmap,
  loadHeatmap,
  mergeHeatmap,
  weakKeys,
} from "../features/keyboard/heatmap";
import { useSound } from "../features/settings/useSound";
import { DailyGoal } from "../features/goals/DailyGoal";
import {
  addPractice,
  loadDaily,
  setGoal,
  summarize,
  type GoalMinutes,
} from "../features/goals/daily";
import {
  lessons,
  PASS_ACCURACY,
  type Lesson,
} from "../features/lessons/catalog";
import {
  loadProgress,
  nextLesson,
  saveLessonResult,
} from "../features/lessons/progress";

const LESSON_WORDS = 25;

type Screen = "practice" | "lessons" | "stats";

/** Réglages de l'entraînement libre (la leçon active est gérée à part). */
type PracticeConfig = Omit<EngineConfig, "lesson" | "focus" | "session"> & {
  /** Mode « touches faibles » activé. */
  weakKeys: boolean;
};

function showTypingArea(screen: Screen, activeLesson: Lesson | null): boolean {
  return screen === "practice" || activeLesson !== null;
}

export default function App() {
  const [config, setConfig] = useState<PracticeConfig>(() => ({
    mode: "time",
    amount: 30,
    lang: langPreference.load(),
    punctuation: false,
    accents: accentsPreference.load() === "true",
    numbers: false,
    weakKeys: false,
  }));
  const [screen, setScreen] = useState<Screen>("practice");
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);

  const [history, setHistory] = useState<RunResult[]>(() => loadHistory());
  // Comparaison de la dernière partie avec les précédentes (écran de fin).
  const [comparison, setComparison] = useState<RunComparison | null>(null);
  const [heatmap, setHeatmap] = useState(() => loadHeatmap());
  const [progress, setProgress] = useState(() => loadProgress());
  const focusKeys = useMemo(() => weakKeys(heatmap), [heatmap]);
  const [daily, setDaily] = useState(() => loadDaily());
  // Instant de référence pour « aujourd'hui » : mis à jour à chaque fin de
  // partie et quand l'onglet redevient visible (passage de minuit).
  const [dailyNow, setDailyNow] = useState(() => Date.now());
  const dailySummary = useMemo(
    () => summarize(daily, dailyNow),
    [daily, dailyNow],
  );
  // Série affichée sur l'écran de fin quand la partie valide l'objectif.
  const [goalReachedStreak, setGoalReachedStreak] = useState<number | null>(
    null,
  );
  const { theme, selectTheme } = useTheme();
  const sound = useSound();

  // Config effective : leçon active OU config d'entraînement libre.
  const engineConfig: EngineConfig = activeLesson
    ? {
        mode: "words",
        amount: LESSON_WORDS,
        lang: config.lang,
        punctuation: !!activeLesson.punctuation,
        accents: false,
        numbers: !!activeLesson.numbers,
        lesson: activeLesson.useWords
          ? null
          : { keys: activeLesson.keys, newKeys: activeLesson.newKeys },
        focus: null,
        session: activeLesson.id,
      }
    : {
        mode: config.mode,
        amount: config.amount,
        lang: config.lang,
        punctuation: config.punctuation,
        accents: config.accents,
        numbers: config.numbers,
        lesson: null,
        focus: config.weakKeys ? focusKeys : null,
      };

  const resetHeatmap = useCallback(() => {
    setHeatmap(clearHeatmap());
  }, []);

  // Enregistrement des résultats, une seule fois, à la fin de la partie.
  const handleFinish = (finished: EngineState) => {
    const result = selectStats(finished);
    setHeatmap((prev) => mergeHeatmap(prev, finished.keyStats));

    const now = Date.now();
    const practiced =
      finished.startedAt !== null && finished.finishedAt !== null
        ? finished.finishedAt - finished.startedAt
        : 0;
    const before = summarize(daily, now);
    const nextDaily = addPractice(daily, practiced, now);
    const after = summarize(nextDaily, now);
    setDaily(nextDaily);
    setDailyNow(now);
    setGoalReachedStreak(
      !before.metToday && after.metToday ? after.streak : null,
    );

    if (activeLesson) {
      setComparison(null);
      const passed = result.accuracy >= PASS_ACCURACY;
      setProgress((prev) =>
        saveLessonResult(
          prev,
          activeLesson.id,
          result.wpm,
          result.accuracy,
          passed,
        ),
      );
    } else {
      const run: RunResult = {
        date: Date.now(),
        mode: config.mode,
        amount: config.amount,
        wpm: result.wpm,
        raw: result.raw,
        accuracy: result.accuracy,
        chars: result.correctChars,
        errors: result.incorrectChars,
      };
      setComparison(compareRun(history, run));
      setHistory(saveRun(run));
    }
  };

  const { target, input, status, timeLeft, stats, samples, keyStats, reset } =
    useTypingEngine(engineConfig, {
      onType: sound.play,
      onFinish: handleFinish,
    });

  // Tab = recommencer ; Entrée = rejouer sur l'écran de fin.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Tab") {
        e.preventDefault();
        reset();
      } else if (e.key === "Enter" && status === "finished") {
        e.preventDefault();
        reset();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [reset, status]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") setDailyNow(Date.now());
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const changeGoal = (minutes: GoalMinutes) => {
    const now = Date.now();
    setDaily((prev) => setGoal(prev, minutes, now));
    setDailyNow(now);
  };

  const changeConfig = (mode: Mode, amount: number) => {
    setConfig((c) => ({ ...c, mode, amount }));
  };
  const togglePunctuation = () => {
    setConfig((c) => ({ ...c, punctuation: !c.punctuation }));
  };
  const toggleAccents = () => {
    const accents = !config.accents;
    accentsPreference.save(accents ? "true" : "false");
    setConfig((c) => ({ ...c, accents }));
  };
  const toggleWeakKeys = () => {
    setConfig((c) => ({ ...c, weakKeys: !c.weakKeys }));
  };
  const toggleNumbers = () => {
    setConfig((c) => ({ ...c, numbers: !c.numbers }));
  };
  const setLang = (lang: Lang) => {
    langPreference.save(lang);
    setConfig((c) => ({
      ...c,
      lang,
    }));
  };

  const goPractice = () => {
    setActiveLesson(null);
    setScreen("practice");
  };
  const goLessons = () => {
    setActiveLesson(null);
    setScreen("lessons");
  };
  const goStats = () => {
    setActiveLesson(null);
    setScreen("stats");
  };

  const best = bestWpm(history);
  const lessonIndex = activeLesson
    ? lessons.findIndex((l) => l.id === activeLesson.id)
    : -1;
  const upcoming = activeLesson ? nextLesson(activeLesson) : null;
  const lessonPassed = activeLesson ? stats.accuracy >= PASS_ACCURACY : false;

  // Prochaine touche pour la surbrillance du clavier.
  const nextChar =
    showTypingArea(screen, activeLesson) && status !== "finished"
      ? (target[input.length] ?? null)
      : null;

  const showTyping = showTypingArea(screen, activeLesson);

  return (
    <div className="mx-auto flex min-h-full max-w-4xl flex-col px-6 py-8">
      {/* En-tête */}
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2 text-xl">
            <span className="text-accent">⌨</span>
            <span className="font-semibold">frappe</span>
          </div>
          <nav className="flex items-center gap-1 text-sm">
            <button
              onClick={goPractice}
              className={`rounded px-2 py-1 transition-colors ${
                screen === "practice"
                  ? "text-accent"
                  : "text-subtle hover:text-text"
              }`}
            >
              libre
            </button>
            <button
              onClick={goLessons}
              className={`rounded px-2 py-1 transition-colors ${
                screen === "lessons"
                  ? "text-accent"
                  : "text-subtle hover:text-text"
              }`}
            >
              leçons
            </button>
            <button
              onClick={goStats}
              className={`rounded px-2 py-1 transition-colors ${
                screen === "stats"
                  ? "text-accent"
                  : "text-subtle hover:text-text"
              }`}
            >
              stats
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-4">
          <DailyGoal
            summary={dailySummary}
            goalMinutes={daily.goalMinutes}
            onSetGoal={changeGoal}
          />
          <div className="whitespace-nowrap text-sm text-subtle">
            record : <span className="text-accent">{best} wpm</span>
          </div>
          <button
            onClick={sound.toggle}
            aria-pressed={sound.enabled}
            title={sound.enabled ? "Couper le son" : "Activer le son"}
            className={`whitespace-nowrap rounded-md bg-surface px-3 py-1.5 text-sm transition-colors ${
              sound.enabled ? "text-accent" : "text-subtle hover:text-text"
            }`}
          >
            son {sound.enabled ? "on" : "off"}
          </button>
          <ThemePicker current={theme} onSelect={selectTheme} />
        </div>
      </header>

      {/* Zone centrale */}
      <main className="flex flex-1 flex-col justify-center gap-10">
        {screen === "lessons" && !activeLesson && (
          <LessonList progress={progress} onSelect={setActiveLesson} />
        )}

        {screen === "stats" && (
          <StatsPage
            history={history}
            progress={progress}
            onReset={() => {
              setHistory(clearHistory());
            }}
          />
        )}

        {showTyping && status !== "finished" && (
          <div className="flex flex-col items-center gap-8">
            {activeLesson ? (
              <div className="flex flex-col items-center gap-1">
                <span className="text-sm text-subtle">
                  leçon {lessonIndex + 1}/{lessons.length}
                </span>
                <span className="text-lg text-text">{activeLesson.name}</span>
                <button
                  onClick={goLessons}
                  className="text-xs text-subtle transition-colors hover:text-text"
                >
                  ← retour aux leçons
                </button>
              </div>
            ) : (
              <Toolbar
                mode={config.mode}
                amount={config.amount}
                lang={config.lang}
                punctuation={config.punctuation}
                accents={config.accents}
                numbers={config.numbers}
                onChange={changeConfig}
                onSetLang={setLang}
                onTogglePunctuation={togglePunctuation}
                onToggleAccents={toggleAccents}
                onToggleNumbers={toggleNumbers}
                weakKeys={config.weakKeys}
                onToggleWeakKeys={toggleWeakKeys}
              />
            )}

            {!activeLesson && config.weakKeys && (
              <p className="-mt-4 text-sm text-subtle">
                {Object.keys(focusKeys).length > 0 ? (
                  <>
                    touches ciblées :{" "}
                    <span className="text-accent">
                      {Object.keys(focusKeys).join(" · ")}
                    </span>
                  </>
                ) : (
                  "joue quelques parties pour repérer tes touches faibles"
                )}
              </p>
            )}

            <div className="h-8 text-3xl text-accent">
              {status === "running" &&
                (engineConfig.mode === "time"
                  ? Math.ceil(timeLeft)
                  : `${stats.wpm} wpm`)}
            </div>

            <TypingArea
              target={target}
              input={input}
              dimmed={status === "idle"}
            />

            <p className="text-sm text-subtle">
              {status === "idle" ? "commence à taper pour démarrer" : "\u00A0"}
            </p>
          </div>
        )}

        {showTyping && status === "finished" && (
          <div className="flex flex-col gap-6">
            <Results
              stats={stats}
              samples={samples}
              mode={engineConfig.mode}
              amount={engineConfig.amount}
              best={best}
              comparison={comparison}
              keyStats={keyStats}
              goalReachedStreak={goalReachedStreak}
              onRestart={reset}
            />

            {activeLesson && (
              <div className="flex flex-col gap-3 rounded-lg bg-surface p-4">
                <span className={lessonPassed ? "text-accent" : "text-error"}>
                  {lessonPassed
                    ? "Leçon validée !"
                    : `Précision ${stats.accuracy}% — il faut ${PASS_ACCURACY}% pour valider`}
                </span>
                <div className="flex gap-3 text-sm">
                  <button
                    onClick={goLessons}
                    className="rounded px-3 py-1.5 text-subtle transition-colors hover:text-text"
                  >
                    ← leçons
                  </button>
                  {upcoming && (
                    <button
                      onClick={() => {
                        setActiveLesson(upcoming);
                      }}
                      disabled={!lessonPassed}
                      className={`rounded px-3 py-1.5 transition-colors ${
                        lessonPassed
                          ? "text-accent hover:text-text"
                          : "cursor-not-allowed text-muted"
                      }`}
                    >
                      leçon suivante →
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Clavier virtuel + heatmap des erreurs */}
      <div className="mb-6 mt-4">
        <VirtualKeyboard
          nextChar={nextChar}
          heatmap={heatmap}
          onClear={resetHeatmap}
        />
      </div>

      {/* Pied de page */}
      <footer className="flex justify-center gap-6 text-xs text-muted">
        <span>
          <kbd className="text-subtle">Tab</kbd> recommencer
        </span>
        <span>
          <kbd className="text-subtle">Backspace</kbd> corriger
        </span>
      </footer>
    </div>
  );
}
