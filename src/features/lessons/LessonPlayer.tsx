import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { goBack, hrefFor, navigate } from "../../app/routes";
import { Button } from "../../shared/ui/Button";
import type { Heatmap } from "../keyboard/heatmap";
import type { PlayRewards } from "../rewards/rewards";
import { recordPlay } from "../session/recordPlay";
import { userData } from "../sync/userData";
import { selectStats } from "../typing/engine";
import { TypingFooter } from "../typing/TypingFooter";
import { TypingView } from "../typing/TypingView";
import {
  useTypingEngine,
  type EngineConfig,
  type EngineState,
} from "../typing/useTypingEngine";
import { chapterOf, chapters, needsIntro, type Lesson } from "./catalog";
import { LESSON_CONTENT } from "./content";
import { LessonComplete } from "./LessonComplete";
import { LessonIntro } from "./LessonIntro";
import {
  lessonOutcome,
  nextLesson,
  saveLessonResult,
  type LessonOutcome,
} from "./progress";

interface Props {
  lesson: Lesson;
  heatmap: Heatmap;
  onType: (correct: boolean) => void;
  /** Une partie vient d'être enregistrée (rafraîchit l'objectif du jour). */
  onPlayed: (now: number) => void;
}

interface Finished {
  outcome: LessonOutcome;
  goalStreak: number | null;
  rewards: PlayRewards;
  durationMs: number;
}

/** Réglages du moteur de frappe pour une leçon. */
function lessonConfig(lesson: Lesson): EngineConfig {
  const content = lesson.content ? LESSON_CONTENT[lesson.content] : undefined;
  return {
    mode: "words",
    amount: lesson.length,
    lang: "fr",
    punctuation: !!lesson.punctuation,
    accents: true,
    numbers: !!lesson.numbers,
    lesson: {
      keys: lesson.keys,
      newKeys: lesson.newKeys,
      words: lesson.words,
      capitals: lesson.capitals,
      list: content?.list,
      texts: content?.texts,
    },
    focus: null,
    session: lesson.id,
  };
}

/** Avancement dans le texte (barre du haut, comme une page qui se remplit). */
function ProgressBar({ value }: { value: number }) {
  const percent = Math.round(value * 100);
  return (
    <div
      role="progressbar"
      aria-label="Avancement de la leçon"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className="h-4 flex-1 overflow-hidden rounded-full bg-border"
    >
      <div
        className="h-full origin-left rounded-full bg-success transition-transform duration-200 ease-out"
        style={{ transform: `scaleX(${value})` }}
      />
    </div>
  );
}

/**
 * Une leçon, de bout en bout : présentation des nouvelles touches, frappe
 * avec barre d'avancement, puis écran de fin. Remonté (prop `key`) à chaque
 * nouvelle leçon : tout repart de zéro.
 */
export function LessonPlayer({ lesson, heatmap, onType, onPlayed }: Props) {
  const [started, setStarted] = useState(() => !needsIntro(lesson));
  const [finished, setFinished] = useState<Finished | null>(null);
  const chapter = chapterOf(lesson);
  const chapterLabel = chapter
    ? `Chapitre ${chapters.indexOf(chapter) + 1} · ${chapter.title}`
    : "Leçon";
  const upcoming = nextLesson(lesson);

  const handleFinish = (state: EngineState) => {
    const { wpm, accuracy } = selectStats(state);
    const now = Date.now();
    // Résultat calculé avant l'enregistrement (« première validation »).
    const outcome = lessonOutcome(
      userData.get().lessons,
      lesson,
      wpm,
      accuracy,
    );
    const { goalStreak, rewards } = recordPlay(
      state,
      now,
      {
        passed: outcome.passed,
        stars: outcome.stars,
        firstPass: outcome.firstPass,
        test: lesson.kind === "test",
      },
      (data) => ({
        lessons: saveLessonResult(data.lessons, lesson, wpm, accuracy),
      }),
    );
    setFinished({
      outcome,
      goalStreak,
      rewards,
      durationMs:
        state.startedAt !== null && state.finishedAt !== null
          ? state.finishedAt - state.startedAt
          : 0,
    });
    onPlayed(now);
  };

  const { target, input, status, stats, keyStats, reset } = useTypingEngine(
    lessonConfig(lesson),
    { onType, onFinish: handleFinish },
    started,
  );

  const close = () => {
    goBack(hrefFor("lessons"));
  };
  const retry = () => {
    setFinished(null);
    reset();
  };
  const goNext = () => {
    if (upcoming) navigate(hrefFor("lessons", upcoming.id), true);
    else close();
  };

  // Tab = recommencer pendant la frappe ; Échap = retour à la carte.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        goBack(hrefFor("lessons"));
      } else if (e.key === "Tab" && started && status !== "finished") {
        e.preventDefault();
        reset();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [reset, started, status]);

  if (!started) {
    return (
      <LessonIntro
        lesson={lesson}
        chapterLabel={chapterLabel}
        heatmap={heatmap}
        onStart={() => {
          setStarted(true);
        }}
        onClose={close}
      />
    );
  }

  if (status === "finished" && finished) {
    return (
      <LessonComplete
        lesson={lesson}
        outcome={finished.outcome}
        wpm={stats.wpm}
        accuracy={stats.accuracy}
        durationMs={finished.durationMs}
        keyStats={keyStats}
        goalStreak={finished.goalStreak}
        rewards={finished.rewards}
        hasNext={upcoming !== null}
        onContinue={goNext}
        onRetry={retry}
        onClose={close}
      />
    );
  }

  return (
    <>
      <TypingView
        header={
          <div className="flex w-full max-w-3xl items-center gap-4">
            <Button
              variant="ghost"
              onClick={close}
              aria-label="Quitter la leçon"
              className="!px-2"
              icon={<X size={26} aria-hidden="true" />}
            />
            <ProgressBar
              value={target.length > 0 ? input.length / target.length : 0}
            />
          </div>
        }
        note={
          <span className="font-bold">
            {lesson.name}
            <span className="font-normal"> · {chapterLabel}</span>
          </span>
        }
        status={status}
        live={`${stats.wpm} mpm`}
        target={target}
        input={input}
      />
      <TypingFooter nextChar={target[input.length] ?? null} heatmap={heatmap} />
    </>
  );
}
