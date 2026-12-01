import { useCallback, useEffect, useMemo, useState } from "react";
import { Header } from "./Header";
import { UpdateToast } from "../features/pwa/UpdateToast";
import { AccountChip } from "../features/account/AccountChip";
import { useAccount } from "../features/account/useAccount";
import { useRoute } from "./routes";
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
import { TypingView } from "../features/typing/TypingView";
import { Toolbar } from "../features/typing/Toolbar";
import { Results } from "../features/typing/Results";
import { LessonList } from "../features/lessons/LessonList";
import {
  bestWpm,
  clearHistory,
  saveRun,
  compareRun,
  type RunComparison,
} from "../features/stats/history";
import { StatsPage } from "../features/stats/StatsPage";
import { SettingsPage } from "../features/settings/SettingsPage";
import { useTheme } from "../features/settings/useTheme";
import { VirtualKeyboard } from "../features/keyboard/VirtualKeyboard";
import {
  clearHeatmap,
  heatmapTotals,
  recordKeyStats,
  weakKeys,
} from "../features/keyboard/heatmap";
import { useSound } from "../features/settings/useSound";
import { DailyGoal } from "../features/goals/DailyGoal";
import {
  addPractice,
  setGoal,
  summarize,
  type GoalMinutes,
} from "../features/goals/daily";
import {
  lessons,
  PASS_ACCURACY,
  type Lesson,
} from "../features/lessons/catalog";
import { nextLesson, saveLessonResult } from "../features/lessons/progress";
import { userData, useUserData } from "../features/sync/userData";
import { useSync } from "../features/sync/useSync";

const LESSON_WORDS = 25;

/** Réglages de l'entraînement libre (la leçon active est gérée à part). */
type PracticeConfig = Omit<EngineConfig, "lesson" | "focus" | "session"> & {
  /** Mode « touches faibles » activé. */
  weakKeys: boolean;
};

export default function App() {
  const route = useRoute();
  const [config, setConfig] = useState<PracticeConfig>(() => ({
    mode: "time",
    amount: 30,
    lang: langPreference.load(),
    punctuation: false,
    accents: accentsPreference.load() === "true",
    numbers: false,
    weakKeys: false,
  }));
  const [openLesson, setActiveLesson] = useState<Lesson | null>(null);
  // La leçon n'est active que dans l'onglet Leçons : en le quittant, la
  // partie s'arrête ; en y revenant, la leçon reprend du début. (Valeur
  // dérivée plutôt qu'une mise à jour d'état pendant le rendu : avec
  // `useSyncExternalStore`, celle-ci empêchait de revenir à l'onglet ouvert
  // au chargement.)
  const activeLesson = route === "lessons" ? openLesson : null;

  // Données de progression (locales, synchronisées si un compte est connecté).
  const {
    history: historyState,
    lessons: progress,
    daily,
    heatmap: heatmapState,
  } = useUserData();
  const history = historyState.runs;
  // Comparaison de la dernière partie avec les précédentes (écran de fin).
  const [comparison, setComparison] = useState<RunComparison | null>(null);
  // Carte cumulée de tous les appareils (recalculée seulement si elle change).
  const heatmap = useMemo(() => heatmapTotals(heatmapState), [heatmapState]);
  const focusKeys = useMemo(() => weakKeys(heatmap), [heatmap]);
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
  const account = useAccount();
  useSync(account.state.status === "signedIn" ? account.state.userId : null);

  const typingVisible =
    route === "practice" || (route === "lessons" && activeLesson !== null);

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
    userData.set({ heatmap: clearHeatmap(Date.now()) });
  }, []);

  // Enregistrement des résultats, une seule fois, à la fin de la partie.
  const handleFinish = (finished: EngineState) => {
    const result = selectStats(finished);
    const now = Date.now();
    // Valeurs à jour (une synchro a pu les modifier depuis le dernier rendu).
    const data = userData.get();
    const heatmap = recordKeyStats(data.heatmap, finished.keyStats, now);

    const practiced =
      finished.startedAt !== null && finished.finishedAt !== null
        ? finished.finishedAt - finished.startedAt
        : 0;
    const before = summarize(data.daily, now);
    const nextDaily = addPractice(data.daily, practiced, now);
    const after = summarize(nextDaily, now);
    setDailyNow(now);
    setGoalReachedStreak(
      !before.metToday && after.metToday ? after.streak : null,
    );

    if (activeLesson) {
      setComparison(null);
      const passed = result.accuracy >= PASS_ACCURACY;
      userData.set({
        heatmap,
        daily: nextDaily,
        lessons: saveLessonResult(
          data.lessons,
          activeLesson.id,
          result.wpm,
          result.accuracy,
          passed,
        ),
      });
    } else {
      const run = {
        date: now,
        mode: config.mode,
        amount: config.amount,
        wpm: result.wpm,
        raw: result.raw,
        accuracy: result.accuracy,
        chars: result.correctChars,
        errors: result.incorrectChars,
      };
      setComparison(compareRun(data.history.runs, run));
      userData.set({
        heatmap,
        daily: nextDaily,
        history: saveRun(data.history, run),
      });
    }
  };

  const { target, input, status, timeLeft, stats, samples, keyStats, reset } =
    useTypingEngine(
      engineConfig,
      { onType: sound.play, onFinish: handleFinish },
      typingVisible,
    );

  // Tab = recommencer ; Entrée = rejouer sur l'écran de fin.
  useEffect(() => {
    if (!typingVisible) return;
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
  }, [reset, status, typingVisible]);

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
    userData.set({ daily: setGoal(userData.get().daily, minutes, now) });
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

  const closeLesson = () => {
    setActiveLesson(null);
  };

  const best = bestWpm(history);
  const lessonIndex = activeLesson
    ? lessons.findIndex((l) => l.id === activeLesson.id)
    : -1;
  const upcoming = activeLesson ? nextLesson(activeLesson) : null;
  const lessonPassed = activeLesson ? stats.accuracy >= PASS_ACCURACY : false;

  // Prochaine touche pour la surbrillance du clavier.
  const nextChar =
    typingVisible && status !== "finished"
      ? (target[input.length] ?? null)
      : null;

  const typingHeader = activeLesson ? (
    <div className="flex w-full flex-wrap items-center justify-between gap-3 rounded-xl bg-surface px-4 py-3">
      <button
        onClick={closeLesson}
        className="text-sm text-subtle transition-colors hover:text-text"
      >
        ← toutes les leçons
      </button>
      <div className="flex flex-col items-end">
        <span className="text-xs text-subtle">
          leçon {lessonIndex + 1}/{lessons.length}
        </span>
        <span className="text-text">{activeLesson.name}</span>
      </div>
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
  );

  const weakKeysNote =
    !activeLesson && config.weakKeys ? (
      Object.keys(focusKeys).length > 0 ? (
        <>
          touches ciblées :{" "}
          <span className="text-accent">
            {Object.keys(focusKeys).join(" · ")}
          </span>
        </>
      ) : (
        "joue quelques parties pour repérer tes touches faibles"
      )
    ) : null;

  return (
    <div className="mx-auto flex min-h-full max-w-5xl flex-col gap-8 px-4 py-6 sm:px-6 sm:py-8">
      <Header
        route={route}
        aside={
          <div className="flex items-center gap-2">
            <DailyGoal
              summary={dailySummary}
              goalMinutes={daily.goalMinutes}
              onSetGoal={changeGoal}
            />
            <AccountChip state={account.state} />
          </div>
        }
      />

      <main
        className={`flex flex-1 flex-col gap-8 ${typingVisible ? "justify-center" : ""}`}
      >
        {route === "lessons" && !activeLesson && (
          <LessonList progress={progress} onSelect={setActiveLesson} />
        )}

        {route === "stats" && (
          <StatsPage
            history={history}
            progress={progress}
            streak={dailySummary.streak}
            heatmap={heatmap}
          />
        )}

        {route === "settings" && (
          <SettingsPage
            account={account}
            theme={theme}
            onSelectTheme={selectTheme}
            sound={sound.enabled}
            onToggleSound={sound.toggle}
            goalMinutes={daily.goalMinutes}
            onSetGoal={changeGoal}
            hasHistory={history.length > 0}
            onResetHistory={() => {
              userData.set({ history: clearHistory(Date.now()) });
            }}
            hasHeatmap={Object.keys(heatmap).length > 0}
            onResetHeatmap={resetHeatmap}
          />
        )}

        {typingVisible && status !== "finished" && (
          <TypingView
            header={typingHeader}
            note={weakKeysNote}
            status={status}
            live={
              engineConfig.mode === "time"
                ? Math.ceil(timeLeft)
                : `${stats.wpm} wpm`
            }
            target={target}
            input={input}
          />
        )}

        {typingVisible && status === "finished" && (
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
              <div className="flex flex-col gap-3 rounded-xl bg-surface p-4">
                <span className={lessonPassed ? "text-accent" : "text-error"}>
                  {lessonPassed
                    ? "Leçon validée !"
                    : `Précision ${stats.accuracy}% — il faut ${PASS_ACCURACY}% pour valider`}
                </span>
                <div className="flex gap-3 text-sm">
                  <button
                    onClick={closeLesson}
                    className="rounded px-3 py-1.5 text-subtle transition-colors hover:text-text"
                  >
                    ← toutes les leçons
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

      {typingVisible && (
        <>
          {/* Clavier virtuel : prochaine touche, doigt et carte des erreurs
              (masqué sur petit écran, où il ne tient pas en largeur). */}
          <div className="hidden sm:block">
            <VirtualKeyboard nextChar={nextChar} heatmap={heatmap} />
          </div>

          <footer className="flex justify-center gap-6 text-xs text-muted">
            <span>
              <kbd className="text-subtle">Tab</kbd> recommencer
            </span>
            <span>
              <kbd className="text-subtle">Backspace</kbd> corriger
            </span>
          </footer>
        </>
      )}

      <UpdateToast />
    </div>
  );
}
