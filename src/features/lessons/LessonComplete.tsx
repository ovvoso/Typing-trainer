import { useMemo } from "react";
import {
  ArrowRight,
  Crosshair,
  Flame,
  Gauge,
  Map as MapIcon,
  RotateCcw,
  Star,
  Timer,
} from "lucide-react";
import { Button } from "../../shared/ui/Button";
import { Confetti } from "../../shared/ui/Confetti";
import { formatDuration } from "../../shared/format";
import { Tile } from "../../shared/ui/ResultTile";
import { MascotMoment } from "../mascot/Mascot";
import { lessonMoment } from "../mascot/messages";
import { EarnedRewards } from "../rewards/EarnedRewards";
import type { Earned } from "../session/recordPlay";
import type { KeyStats } from "../typing/engine";
import { missedKeys } from "../typing/insights";
import { Kbd } from "../typing/TypingFooter";
import { passAccuracy, type Lesson } from "./catalog";
import type { LessonOutcome } from "./progress";
import { useT } from "../../shared/i18n";

interface Props {
  lesson: Lesson;
  outcome: LessonOutcome;
  wpm: number;
  accuracy: number;
  /** Durée de la partie, en millisecondes. */
  durationMs: number;
  keyStats: KeyStats;
  /** Série en cours si la leçon vient d'atteindre l'objectif du jour. */
  goalStreak: number | null;
  /** XP, quêtes et badges gagnés par cette partie. */
  earned: Earned;
  hasNext: boolean;
  /** Leçon suivante (ou retour à la carte s'il n'y en a plus). */
  onContinue: () => void;
  onRetry: () => void;
  onClose: () => void;
}

/** Écran de fin de leçon : étoiles, résultats et suite du parcours. */
export function LessonComplete({
  lesson,
  outcome,
  wpm,
  accuracy,
  durationMs,
  keyStats,
  goalStreak,
  earned,
  hasNext,
  onContinue,
  onRetry,
  onClose,
}: Props) {
  const t = useT();
  const missed = useMemo(() => missedKeys(keyStats), [keyStats]);
  const { passed, stars, firstPass } = outcome;
  const isTest = lesson.kind === "test";

  const title = t(
    passed
      ? isTest
        ? { fr: "Contrôle réussi !", en: "Test passed!" }
        : stars === 3
          ? { fr: "Parfait !", en: "Perfect!" }
          : { fr: "Leçon terminée !", en: "Lesson complete!" }
      : { fr: "Presque !", en: "Almost!" },
  );
  const subtitle = t(
    passed
      ? firstPass && hasNext
        ? {
            fr: "La leçon suivante est débloquée.",
            en: "The next lesson is unlocked.",
          }
        : stars < 3
          ? {
              fr: "Rejoue pour gagner plus d'étoiles.",
              en: "Play again to earn more stars.",
            }
          : {
              fr: "Trois étoiles, rien à redire.",
              en: "Three stars, nothing to add.",
            }
      : accuracy < passAccuracy(lesson)
        ? {
            fr: `Précision de ${String(accuracy)} % : il faut ${String(passAccuracy(lesson))} % pour valider.`,
            en: `${String(accuracy)}% accuracy: you need ${String(passAccuracy(lesson))}% to pass.`,
          }
        : {
            fr: `Il faut ${String(lesson.minWpm ?? 0)} mots par minute pour valider.`,
            en: `You need ${String(lesson.minWpm ?? 0)} words per minute to pass.`,
          },
  );

  const moment = lessonMoment({
    passed,
    stars,
    test: isTest,
    badges: earned.badges.length,
    goalReached: goalStreak !== null,
  });

  return (
    <section
      aria-labelledby="lesson-complete-title"
      className="flex flex-col items-center gap-7 text-center"
    >
      {passed && <Confetti />}

      <MascotMoment moment={moment} />

      <header className="flex flex-col gap-2">
        <h1
          id="lesson-complete-title"
          className={`text-3xl font-black sm:text-4xl ${passed ? "text-accent-ink" : "text-error"}`}
        >
          {title}
        </h1>
        <p className="text-lg font-semibold text-subtle">{subtitle}</p>
      </header>

      <span
        className="flex items-end gap-3"
        role="img"
        aria-label={t({
          fr: `${String(stars)} étoile${stars > 1 ? "s" : ""} sur 3`,
          en: `${String(stars)} star${stars > 1 ? "s" : ""} out of 3`,
        })}
      >
        {[1, 2, 3].map((n) => (
          <Star
            key={n}
            size={n === 2 ? 64 : 52}
            strokeWidth={2.2}
            aria-hidden="true"
            className={`animate-pop ${
              n <= stars ? "fill-accent text-accent" : "fill-border text-border"
            }`}
            style={{ animationDelay: `${300 + n * 180}ms` }}
          />
        ))}
      </span>

      <div className="flex w-full max-w-lg gap-3">
        <Tile
          label={t({ fr: "Vitesse", en: "Speed" })}
          value={`${String(wpm)} ${t({ fr: "mpm", en: "wpm" })}`}
          icon={<Gauge size={22} aria-hidden="true" />}
          color="var(--color-info)"
          delay={900}
        />
        <Tile
          label={t({ fr: "Précision", en: "Accuracy" })}
          value={t({ fr: `${String(accuracy)} %`, en: `${String(accuracy)}%` })}
          icon={<Crosshair size={22} aria-hidden="true" />}
          color="var(--color-success)"
          delay={1000}
        />
        <Tile
          label={t({ fr: "Temps", en: "Time" })}
          value={formatDuration(durationMs)}
          icon={<Timer size={22} aria-hidden="true" />}
          color="var(--color-streak)"
          delay={1100}
        />
      </div>

      <EarnedRewards earned={earned} />

      {goalStreak !== null && (
        <p className="flex items-center gap-2 font-extrabold text-streak">
          <Flame size={22} aria-hidden="true" className="fill-streak" />
          {t({
            fr: `Objectif du jour atteint : ${String(goalStreak)} jour${goalStreak > 1 ? "s" : ""} d'affilée !`,
            en: `Daily goal reached: ${String(goalStreak)} day${goalStreak > 1 ? "s" : ""} in a row!`,
          })}
        </p>
      )}

      {missed.length > 0 && (
        <p className="flex flex-wrap items-center justify-center gap-2 text-sm font-bold text-subtle">
          {t({ fr: "À revoir :", en: "To practice:" })}
          {missed.map((m) => (
            <Kbd key={m.key}>
              {m.key === " " ? t({ fr: "espace", en: "space" }) : m.key}
            </Kbd>
          ))}
        </p>
      )}

      <div className="flex w-full max-w-lg flex-col-reverse gap-3 sm:flex-row">
        <Button
          variant="secondary"
          size="lg"
          block
          onClick={passed ? onRetry : onClose}
          icon={
            passed ? (
              <RotateCcw size={20} aria-hidden="true" />
            ) : (
              <MapIcon size={20} aria-hidden="true" />
            )
          }
        >
          {passed
            ? t({ fr: "Rejouer", en: "Play again" })
            : t({ fr: "La carte", en: "The map" })}
        </Button>
        <Button
          size="lg"
          block
          onClick={passed ? onContinue : onRetry}
          icon={
            passed ? (
              <ArrowRight size={20} aria-hidden="true" />
            ) : (
              <RotateCcw size={20} aria-hidden="true" />
            )
          }
          autoFocus
        >
          {passed
            ? hasNext
              ? t({ fr: "Continuer", en: "Continue" })
              : t({ fr: "La carte", en: "The map" })
            : t({ fr: "Réessayer", en: "Try again" })}
        </Button>
      </div>
      <span className="-mt-3 hidden text-sm text-subtle sm:block">
        <Kbd>{t({ fr: "Entrée", en: "Enter" })}</Kbd>{" "}
        {passed
          ? t({ fr: "continuer", en: "continue" })
          : t({ fr: "réessayer", en: "try again" })}
      </span>
    </section>
  );
}
