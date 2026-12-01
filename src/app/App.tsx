import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { BottomNav, Logo, Sidebar } from "./Navigation";
import { Button } from "../shared/ui/Button";
import { X } from "lucide-react";
import { UpdateToast } from "../features/pwa/UpdateToast";
import { AccountChip, AccountPromo } from "../features/account/AccountChip";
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
import {
  bestWpm,
  clearHistory,
  saveRun,
  compareRun,
  type RunComparison,
} from "../features/stats/history";
import { useTheme } from "../features/settings/useTheme";
import { VirtualKeyboard } from "../features/keyboard/VirtualKeyboard";
import {
  clearHeatmap,
  heatmapTotals,
  recordKeyStats,
  weakKeys,
} from "../features/keyboard/heatmap";
import { useSound } from "../features/settings/useSound";
import { DailyGoalButton, DailyGoalCard } from "../features/goals/DailyGoal";
import {
  addPractice,
  setGoal,
  summarize,
  type GoalMinutes,
} from "../features/goals/daily";
import {
  chapterOf,
  chapters,
  PASS_ACCURACY,
  type Lesson,
} from "../features/lessons/catalog";
import {
  lessonOutcome,
  nextLesson,
  saveLessonResult,
  type LessonOutcome,
} from "../features/lessons/progress";
import { Stars } from "../features/lessons/Stars";
import { userData, useUserData } from "../features/sync/userData";
import { useSync } from "../features/sync/useSync";

// Pages chargées à la demande : le premier écran (entraînement) reste léger.
// Elles sont préchargées par le service worker pour le hors-ligne.
const LessonMap = lazy(() =>
  import("../features/lessons/LessonMap").then((m) => ({
    default: m.LessonMap,
  })),
);
const StatsPage = lazy(() =>
  import("../features/stats/StatsPage").then((m) => ({
    default: m.StatsPage,
  })),
);
const SettingsPage = lazy(() =>
  import("../features/settings/SettingsPage").then((m) => ({
    default: m.SettingsPage,
  })),
);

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
  // Résultat de la dernière partie de leçon (validation, étoiles).
  const [lessonResult, setLessonResult] = useState<LessonOutcome | null>(null);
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
        amount: activeLesson.length,
        lang: "fr",
        punctuation: !!activeLesson.punctuation,
        accents: true,
        numbers: !!activeLesson.numbers,
        lesson: {
          keys: activeLesson.keys,
          newKeys: activeLesson.newKeys,
          words: activeLesson.words,
          capitals: activeLesson.capitals,
        },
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
      setLessonResult(
        lessonOutcome(data.lessons, activeLesson, result.wpm, result.accuracy),
      );
      userData.set({
        heatmap,
        daily: nextDaily,
        lessons: saveLessonResult(
          data.lessons,
          activeLesson,
          result.wpm,
          result.accuracy,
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
  const chapter = activeLesson ? chapterOf(activeLesson) : undefined;
  const upcoming = activeLesson ? nextLesson(activeLesson) : null;
  const lessonPassed = lessonResult?.passed ?? false;

  // Prochaine touche pour la surbrillance du clavier.
  const nextChar =
    typingVisible && status !== "finished"
      ? (target[input.length] ?? null)
      : null;

  const typingHeader = activeLesson ? (
    <div className="flex w-full items-center gap-3">
      <Button
        variant="ghost"
        onClick={closeLesson}
        aria-label="Retour aux leçons"
        className="!px-2"
        icon={<X size={26} aria-hidden="true" />}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="text-sm font-bold text-subtle">
          {chapter
            ? `Chapitre ${chapters.indexOf(chapter) + 1} · ${chapter.title}`
            : "Leçon"}
        </span>
        <span className="truncate text-lg font-extrabold text-text">
          {activeLesson.name}
        </span>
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
          Touches ciblées :{" "}
          <span className="font-mono font-bold text-accent-ink">
            {Object.keys(focusKeys).join(" · ")}
          </span>
        </>
      ) : (
        "Joue quelques parties pour repérer tes touches faibles."
      )
    ) : null;

  const goalProps = {
    summary: dailySummary,
    goalMinutes: daily.goalMinutes,
    onSetGoal: changeGoal,
  };
  // Colonne de droite sur grand écran, hors frappe (qui garde toute la place).
  const showRail = !typingVisible;

  return (
    <div className="flex min-h-full">
      <Sidebar
        route={route}
        footer={<AccountChip state={account.state} expanded />}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Barre du haut : série, objectif et compte (petits écrans, et
            pendant la frappe). */}
        <header
          className={`sticky top-0 z-20 flex items-center justify-between gap-3 border-b-2 border-border bg-bg/95 px-4 py-2 backdrop-blur sm:px-6 ${showRail ? "xl:hidden" : ""}`}
        >
          <span className="md:invisible">
            <Logo compact />
          </span>
          <div className="flex items-center gap-1">
            <DailyGoalButton {...goalProps} />
            <span className="md:hidden">
              <AccountChip state={account.state} />
            </span>
          </div>
        </header>

        <div className="mx-auto flex w-full max-w-6xl flex-1 gap-10 px-4 py-6 sm:px-8 lg:py-10">
          <main
            className={`flex min-w-0 flex-1 flex-col gap-8 ${typingVisible ? "justify-center" : ""}`}
          >
            <Suspense fallback={null}>
              {route === "lessons" && !activeLesson && (
                <LessonMap progress={progress} onStart={setActiveLesson} />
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
            </Suspense>

            {typingVisible && status !== "finished" && (
              <TypingView
                header={typingHeader}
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
                  <div
                    className={`flex flex-col gap-4 rounded-3xl border-2 p-5 sm:flex-row sm:items-center sm:justify-between ${
                      lessonPassed
                        ? "border-success/50 bg-success/10"
                        : "border-error/50 bg-error/10"
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <Stars count={lessonResult?.stars ?? 0} size={30} />
                      <span
                        className={`text-lg font-extrabold ${lessonPassed ? "text-success" : "text-error"}`}
                      >
                        {lessonPassed
                          ? lessonResult?.firstPass
                            ? "Leçon validée ! La suivante est débloquée."
                            : "Leçon validée !"
                          : stats.accuracy < PASS_ACCURACY
                            ? `Précision de ${stats.accuracy} % : il faut ${PASS_ACCURACY} % pour valider.`
                            : `Il faut ${activeLesson.minWpm ?? 0} mots par minute pour valider.`}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <Button variant="secondary" onClick={closeLesson}>
                        La carte
                      </Button>
                      {upcoming && lessonPassed && (
                        <Button
                          onClick={() => {
                            setActiveLesson(upcoming);
                          }}
                        >
                          Leçon suivante
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {typingVisible && status !== "finished" && (
              <>
                {/* Clavier virtuel : prochaine touche, doigt et carte des
                    erreurs (masqué sur petit écran, où il ne tient pas). */}
                <div className="hidden sm:block">
                  <VirtualKeyboard nextChar={nextChar} heatmap={heatmap} />
                </div>

                <p className="hidden justify-center gap-6 text-sm text-subtle sm:flex">
                  <span>
                    <Kbd>Tab</Kbd> recommencer
                  </span>
                  <span>
                    <Kbd>Retour</Kbd> corriger
                  </span>
                </p>
              </>
            )}
          </main>

          {showRail && (
            <aside className="sticky top-10 hidden w-80 shrink-0 flex-col gap-6 self-start xl:flex">
              <DailyGoalCard {...goalProps} />
              <AccountPromo state={account.state} />
            </aside>
          )}
        </div>

        <BottomNav route={route} />
      </div>

      <UpdateToast />
    </div>
  );
}

function Kbd({ children }: { children: string }) {
  return (
    <kbd className="rounded-lg border-2 border-b-4 border-border px-1.5 py-0.5 font-mono text-xs font-bold text-text">
      {children}
    </kbd>
  );
}
