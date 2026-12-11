import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Ban,
  Crown,
  Map as MapIcon,
  Play,
  RotateCcw,
  Timer,
} from "lucide-react";
import { goBack, hrefFor } from "../../app/routes";
import { Button } from "../../shared/ui/Button";
import { ProgressBar } from "../../shared/ui/ProgressBar";
import type { Heatmap } from "../keyboard/heatmap";
import { MascotSays } from "../mascot/Mascot";
import { EarnedRewards } from "../rewards/EarnedRewards";
import { recordPlay, type Earned } from "../session/recordPlay";
import { userData } from "../sync/userData";
import { selectStats } from "../typing/engine";
import { Kbd, TypingFooter } from "../typing/TypingFooter";
import { TypingView } from "../typing/TypingView";
import { useTypingEngine, type EngineState } from "../typing/useTypingEngine";
import type { Chapter, Lesson } from "./catalog";
import { Confetti } from "../../shared/ui/Confetti";
import { chapterComplete, isLegend, legendSeconds, saveLegend } from "./legend";
import { lessonConfig } from "./lessonConfig";
import { useLocale, useT } from "../../shared/i18n";

interface Props {
  chapter: Chapter;
  /** Leçon jouée (`legendLesson(chapter)`). */
  lesson: Lesson;
  /** Numéro du chapitre (à partir de 1). */
  number: number;
  heatmap: Heatmap;
  /** Abonné frappe Pro : seul à pouvoir lancer le défi. */
  pro: boolean;
  onType: (correct: boolean) => void;
  onPlayed: (now: number) => void;
}

type Phase =
  | { kind: "intro" }
  | { kind: "playing" }
  | { kind: "lost"; reason: "fault" | "time" }
  | { kind: "won"; wpm: number; seconds: number; earned: Earned };

/** Couleurs de l'or (mêmes que la couronne Pro). */
const GOLD = "bg-[#ffc21a] text-[#5c3d00]";

/**
 * Défi légendaire d'un chapitre : la dernière leçon, sans aucune faute et
 * dans le temps de la vitesse visée. Une faute ou le temps écoulé arrête le
 * défi tout de suite.
 */
export function LegendPlayer({
  chapter,
  lesson,
  number,
  heatmap,
  pro,
  onType,
  onPlayed,
}: Props) {
  const t = useT();
  const locale = useLocale();
  const [phase, setPhase] = useState<Phase>({ kind: "intro" });
  // Lu par les gestionnaires du moteur, avant le rendu suivant.
  const failed = useRef(false);
  const [now, setNow] = useState(() => performance.now());
  const progress = userData.get().lessons;
  const open = chapterComplete(chapter, progress);
  const already = isLegend(chapter, progress);
  const playing = phase.kind === "playing";

  const handleType = (correct: boolean) => {
    onType(correct);
    if (!correct && !failed.current) {
      failed.current = true;
      setPhase({ kind: "lost", reason: "fault" });
    }
  };

  const handleFinish = (state: EngineState) => {
    if (failed.current) return;
    const elapsed =
      state.startedAt !== null && state.finishedAt !== null
        ? state.finishedAt - state.startedAt
        : 0;
    const { wpm } = selectStats(state);
    if (elapsed > legendSeconds(lesson, state.target.length) * 1000) {
      failed.current = true;
      setPhase({ kind: "lost", reason: "time" });
      return;
    }
    const at = Date.now();
    const first = !isLegend(chapter, userData.get().lessons);
    const { rewards, badges, tip } = recordPlay(
      state,
      at,
      { passed: true, stars: 3, firstPass: first, test: true },
      (data) => ({ lessons: saveLegend(data.lessons, chapter) }),
    );
    setPhase({
      kind: "won",
      wpm,
      seconds: Math.round(elapsed / 1000),
      earned: { rewards, badges, tip },
    });
    onPlayed(at);
  };

  const { target, input, status, startedAt, stats } = useTypingEngine(
    lessonConfig(lesson, locale),
    { onType: handleType, onFinish: handleFinish },
    playing,
  );

  const limit = legendSeconds(lesson, target.length) * 1000;

  // Compte à rebours : rafraîchi quatre fois par seconde pendant le défi ;
  // le temps écoulé arrête le défi.
  useEffect(() => {
    if (!playing || status !== "running" || startedAt === null) return;
    const timer = window.setInterval(() => {
      const t = performance.now();
      setNow(t);
      if (t - startedAt > limit && !failed.current) {
        failed.current = true;
        setPhase({ kind: "lost", reason: "time" });
      }
    }, 250);
    return () => {
      window.clearInterval(timer);
    };
  }, [playing, status, startedAt, limit]);

  const close = () => {
    goBack(hrefFor("lessons"));
  };
  const start = () => {
    failed.current = false;
    setPhase({ kind: "playing" });
  };

  // Échap = retour à la carte.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        goBack(hrefFor("lessons"));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const title = t({
    fr: `${chapter.title.fr} légendaire`,
    en: `Legendary ${chapter.title.en.toLowerCase()}`,
  });
  const label = t({
    fr: `Chapitre ${String(number)} · Défi légendaire`,
    en: `Chapter ${String(number)} · Legendary challenge`,
  });

  if (phase.kind === "playing") {
    const left =
      status === "running" && startedAt !== null
        ? Math.max(0, limit - (now - startedAt))
        : limit;
    const seconds = Math.ceil(left / 1000);
    return (
      <>
        <TypingView
          clac
          header={
            <div className="flex w-full max-w-3xl items-center gap-4">
              <Button
                variant="ghost"
                onClick={close}
                aria-label={t({
                  fr: "Quitter le défi",
                  en: "Quit the challenge",
                })}
                className="!px-2"
                icon={
                  <ArrowLeft size={28} strokeWidth={2.5} aria-hidden="true" />
                }
              />
              <ProgressBar
                label={t({
                  fr: "Avancement du défi",
                  en: "Challenge progress",
                })}
                value={target.length > 0 ? input.length / target.length : 0}
              />
              <span
                className={`flex shrink-0 items-center gap-1.5 rounded-2xl px-3 py-1.5 font-black tabular-nums ${GOLD}`}
              >
                <Timer size={20} aria-hidden="true" />
                {seconds} s
                <span className="sr-only">
                  {t({ fr: " restantes", en: " left" })}
                </span>
              </span>
            </div>
          }
          note={
            <span className="font-bold">
              {title}
              <span className="font-normal">
                {t({
                  fr: " · aucune faute permise",
                  en: " · no mistakes allowed",
                })}
              </span>
            </span>
          }
          status={status}
          live={`${String(stats.wpm)} ${t({ fr: "mpm", en: "wpm" })}`}
          target={target}
          input={input}
        />
        <TypingFooter
          nextChar={target[input.length] ?? null}
          heatmap={heatmap}
        />
      </>
    );
  }

  return (
    <section
      aria-labelledby="legend-title"
      className="flex flex-col items-center gap-7 text-center"
    >
      {phase.kind === "won" && <Confetti />}
      <div className="flex w-full items-center">
        <Button
          variant="ghost"
          onClick={close}
          aria-label={t({ fr: "Retour à la carte", en: "Back to the map" })}
          className="!px-2"
          icon={<ArrowLeft size={28} strokeWidth={2.5} aria-hidden="true" />}
        />
      </div>

      <span
        aria-hidden="true"
        className={`flex size-24 animate-pop items-center justify-center rounded-full shadow-[0_6px_0_#b98500] ${GOLD}`}
      >
        <Crown size={52} strokeWidth={2.25} fill="currentColor" />
      </span>

      <header className="flex flex-col gap-1">
        <span className="text-sm font-extrabold tracking-wider text-subtle uppercase">
          {label}
        </span>
        <h1
          id="legend-title"
          className="text-3xl font-black text-text sm:text-4xl"
        >
          {phase.kind === "won"
            ? t({ fr: "Légendaire !", en: "Legendary!" })
            : phase.kind === "lost"
              ? phase.reason === "fault"
                ? t({ fr: "Une faute…", en: "A mistake…" })
                : t({ fr: "Temps écoulé", en: "Time's up" })
              : title}
        </h1>
      </header>

      {phase.kind === "intro" && (
        <>
          <ul className="flex w-full max-w-md flex-col gap-3 text-left font-bold text-text">
            <li className="flex items-center gap-3 rounded-2xl border-2 border-border bg-surface px-5 py-4">
              <Ban
                size={26}
                aria-hidden="true"
                className="shrink-0 text-error"
              />
              {t({
                fr: "Aucune faute permise : la première arrête le défi.",
                en: "No mistakes allowed: the first one ends the challenge.",
              })}
            </li>
            <li className="flex items-center gap-3 rounded-2xl border-2 border-border bg-surface px-5 py-4">
              <Timer
                size={26}
                aria-hidden="true"
                className="shrink-0 text-streak"
              />
              {t({
                fr: `${String(Math.round(limit / 1000))} secondes pour ${String(lesson.length)} mots.`,
                en: `${String(Math.round(limit / 1000))} seconds for ${String(lesson.length)} words.`,
              })}
            </li>
          </ul>
          {!open ? (
            <p className="max-w-md text-lg font-semibold text-subtle">
              {t({
                fr: "Valide toutes les leçons du chapitre pour ouvrir son défi légendaire.",
                en: "Pass every lesson in the chapter to open its legendary challenge.",
              })}
            </p>
          ) : pro ? (
            <div className="flex flex-col items-center gap-3">
              {already && (
                <p className="font-bold text-subtle">
                  {t({
                    fr: "Déjà réussi : rejoue-le pour le plaisir.",
                    en: "Already completed: play it again for fun.",
                  })}
                </p>
              )}
              <Button
                size="lg"
                onClick={start}
                icon={<Play size={20} aria-hidden="true" />}
                autoFocus
              >
                {t({ fr: "Relever le défi", en: "Take the challenge" })}
              </Button>
              <span className="hidden text-sm text-subtle sm:block">
                {t({ fr: "ou", en: "or" })}{" "}
                <Kbd>{t({ fr: "Entrée", en: "Enter" })}</Kbd>
              </span>
            </div>
          ) : (
            <div className="flex max-w-md flex-col items-center gap-3">
              <p className="text-lg font-semibold text-subtle">
                {t({
                  fr: "Les défis légendaires font partie de frappe Pro. Réussis-les pour couronner tes chapitres et gagner des badges dorés.",
                  en: "Legendary challenges are part of frappe Pro. Complete them to crown your chapters and earn gold badges.",
                })}
              </p>
              <a
                href={hrefFor("pro")}
                className={`press flex min-h-12 items-center justify-center gap-2 rounded-2xl px-6 font-extrabold tracking-wide uppercase [--press:#b98500] ${GOLD}`}
              >
                <Crown size={20} aria-hidden="true" fill="currentColor" />
                {t({ fr: "Découvrir frappe Pro", en: "Discover frappe Pro" })}
              </a>
            </div>
          )}
        </>
      )}

      {phase.kind === "lost" && (
        <>
          <MascotSays mood="encourage">
            {phase.reason === "fault"
              ? t({
                  fr: "Pas de panique : un défi légendaire, ça se gagne à force d'essayer !",
                  en: "Don't panic: a legendary challenge is won by trying again and again!",
                })
              : t({
                  fr: "Presque ! Encore un peu de vitesse et la couronne est à toi.",
                  en: "Almost! A bit more speed and the crown is yours.",
                })}
          </MascotSays>
          <LegendButtons
            onClose={close}
            onRetry={start}
            retryLabel={t({ fr: "Réessayer", en: "Try again" })}
          />
        </>
      )}

      {phase.kind === "won" && (
        <>
          <MascotSays mood="cheer">
            {t({
              fr: "Chapitre couronné ! Tes doigts entrent dans la légende.",
              en: "Chapter crowned! Your fingers enter the legend.",
            })}
          </MascotSays>
          <p className="text-lg font-semibold text-subtle">
            {t({
              fr: `Sans faute, à ${String(phase.wpm)} mots par minute, en ${String(phase.seconds)} s.`,
              en: `No mistakes, at ${String(phase.wpm)} words per minute, in ${String(phase.seconds)} s.`,
            })}
          </p>
          <EarnedRewards earned={phase.earned} />
          <LegendButtons
            onClose={close}
            onRetry={start}
            retryLabel={t({ fr: "Rejouer", en: "Play again" })}
          />
        </>
      )}
    </section>
  );
}

function LegendButtons({
  onClose,
  onRetry,
  retryLabel,
}: {
  onClose: () => void;
  onRetry: () => void;
  retryLabel: string;
}) {
  const t = useT();
  return (
    <div className="flex w-full max-w-lg flex-col-reverse gap-3 sm:flex-row">
      <Button
        variant="secondary"
        size="lg"
        block
        onClick={onClose}
        icon={<MapIcon size={20} aria-hidden="true" />}
      >
        {t({ fr: "La carte", en: "The map" })}
      </Button>
      <Button
        size="lg"
        block
        onClick={onRetry}
        icon={<RotateCcw size={20} aria-hidden="true" />}
        autoFocus
      >
        {retryLabel}
      </Button>
    </div>
  );
}
