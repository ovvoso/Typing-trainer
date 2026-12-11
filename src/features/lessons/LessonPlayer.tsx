import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { goBack, hrefFor, navigate } from "../../app/routes";
import { Button } from "../../shared/ui/Button";
import { ProgressBar } from "../../shared/ui/ProgressBar";
import type { Heatmap } from "../keyboard/heatmap";
import { recordPlay, type Earned } from "../session/recordPlay";
import { userData } from "../sync/userData";
import { selectStats } from "../typing/engine";
import { TypingFooter } from "../typing/TypingFooter";
import { TypingView } from "../typing/TypingView";
import { useTypingEngine, type EngineState } from "../typing/useTypingEngine";
import { useLayout } from "../keyboard/LayoutContext";
import { chapterOf, needsIntro, type Lesson } from "./catalog";
import { lessonConfig } from "./lessonConfig";
import { LessonComplete } from "./LessonComplete";
import { LessonIntro } from "./LessonIntro";
import {
  lessonOutcome,
  nextLesson,
  saveLessonResult,
  type LessonOutcome,
} from "./progress";
import { useLocale, useT } from "../../shared/i18n";

interface Props {
  lesson: Lesson;
  heatmap: Heatmap;
  onType: (correct: boolean) => void;
  /** Une partie vient d'être enregistrée (rafraîchit l'objectif du jour). */
  onPlayed: (now: number) => void;
  /**
   * Leçon hors de la carte (parcours métier) : libellé, page de retour et
   * leçon suivante. Par défaut : chapitre de la carte.
   */
  place?: { label: string; back: string; next: Lesson | null };
}

interface Finished {
  outcome: LessonOutcome;
  goalStreak: number | null;
  earned: Earned;
  durationMs: number;
}

/**
 * Une leçon, de bout en bout : présentation des nouvelles touches, frappe
 * avec barre d'avancement, puis écran de fin. Remonté (prop `key`) à chaque
 * nouvelle leçon : tout repart de zéro.
 */
export function LessonPlayer({
  lesson,
  heatmap,
  onType,
  onPlayed,
  place,
}: Props) {
  const t = useT();
  const locale = useLocale();
  const [started, setStarted] = useState(() => !needsIntro(lesson));
  const [finished, setFinished] = useState<Finished | null>(null);
  const found = chapterOf(lesson, useLayout().id);
  const chapterLabel =
    place?.label ??
    (found
      ? `${t({ fr: "Chapitre", en: "Chapter" })} ${String(found.number)} · ${t(found.chapter.title)}`
      : t({ fr: "Leçon", en: "Lesson" }));
  const upcoming = place ? place.next : nextLesson(lesson);
  const back = place?.back ?? hrefFor("lessons");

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
    const { goalStreak, rewards, badges, tip } = recordPlay(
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
      earned: { rewards, badges, tip },
      durationMs:
        state.startedAt !== null && state.finishedAt !== null
          ? state.finishedAt - state.startedAt
          : 0,
    });
    onPlayed(now);
  };

  const { target, input, status, stats, keyStats, reset } = useTypingEngine(
    lessonConfig(lesson, locale),
    { onType, onFinish: handleFinish },
    started,
  );

  const close = () => {
    goBack(back);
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
        goBack(back);
      } else if (e.key === "Tab" && started && status !== "finished") {
        e.preventDefault();
        reset();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [reset, started, status, back]);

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
        earned={finished.earned}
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
        clac
        header={
          <div className="flex w-full max-w-3xl items-center gap-4">
            <Button
              variant="ghost"
              onClick={close}
              aria-label={t({ fr: "Quitter la leçon", en: "Quit the lesson" })}
              className="!px-2"
              icon={
                <ArrowLeft size={28} strokeWidth={2.5} aria-hidden="true" />
              }
            />
            <ProgressBar
              label={t({ fr: "Avancement de la leçon", en: "Lesson progress" })}
              value={target.length > 0 ? input.length / target.length : 0}
            />
          </div>
        }
        note={
          <span className="font-bold">
            {t(lesson.name)}
            <span className="font-normal"> · {chapterLabel}</span>
          </span>
        }
        status={status}
        live={`${String(stats.wpm)} ${t({ fr: "mpm", en: "wpm" })}`}
        target={target}
        input={input}
      />
      <TypingFooter nextChar={target[input.length] ?? null} heatmap={heatmap} />
    </>
  );
}
