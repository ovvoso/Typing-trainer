import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import {
  ArrowRight,
  Crosshair,
  Flame,
  Gauge,
  Map as MapIcon,
  PartyPopper,
  RotateCcw,
  Star,
  Target,
  Timer,
  Trophy,
} from "lucide-react";
import { Button } from "../../shared/ui/Button";
import { EarnedRewards } from "../rewards/Quests";
import type { PlayRewards } from "../rewards/rewards";
import type { KeyStats } from "../typing/engine";
import { missedKeys } from "../typing/insights";
import { Kbd } from "../typing/TypingFooter";
import { PASS_ACCURACY, type Lesson } from "./catalog";
import type { LessonOutcome } from "./progress";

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
  /** XP gagnée et quêtes terminées par cette partie. */
  rewards: PlayRewards;
  hasNext: boolean;
  /** Leçon suivante (ou retour à la carte s'il n'y en a plus). */
  onContinue: () => void;
  onRetry: () => void;
  onClose: () => void;
}

const CONFETTI_COLORS = [
  "var(--color-success)",
  "var(--color-info)",
  "var(--color-accent)",
  "var(--color-pink)",
  "var(--color-purple)",
  "var(--color-streak)",
];

/** Confettis en CSS (aucune bibliothèque), réduits au minimum si l'utilisateur limite les animations. */
function Confetti() {
  // Positions tirées une fois pour toutes (pas à chaque rendu).
  const [pieces] = useState(() =>
    Array.from({ length: 36 }, (_, i) => ({
      left: Math.random() * 100,
      delay: Math.random() * 0.6,
      duration: 1.8 + Math.random() * 1.4,
      size: 6 + Math.random() * 6,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      round: i % 3 === 0,
    })),
  );
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 overflow-hidden"
    >
      {pieces.map((p, i) => (
        <span
          key={i}
          className={`absolute top-0 animate-confetti ${p.round ? "rounded-full" : "rounded-sm"}`}
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.round ? p.size : p.size * 0.5,
            backgroundColor: p.color,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
          }}
        />
      ))}
    </div>
  );
}

function formatDuration(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

/** Tuile de résultat : bandeau coloré et grande valeur. */
function Tile({
  label,
  value,
  icon,
  color,
  delay,
}: {
  label: string;
  value: string;
  icon: ReactNode;
  color: string;
  delay: number;
}) {
  return (
    <div
      className="flex min-w-0 flex-1 animate-pop flex-col overflow-hidden rounded-2xl border-2 bg-[var(--tile)] text-center"
      style={
        {
          "--tile": color,
          borderColor: color,
          animationDelay: `${delay}ms`,
        } as CSSProperties
      }
    >
      <span className="px-2 py-1 text-xs font-extrabold tracking-wider text-on-bright uppercase">
        {label}
      </span>
      <span className="flex flex-1 items-center justify-center gap-2 rounded-t-xl bg-surface px-2 py-3 text-lg font-black whitespace-nowrap text-text tabular-nums sm:text-2xl">
        <span className="hidden sm:inline" style={{ color }}>
          {icon}
        </span>
        {value}
      </span>
    </div>
  );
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
  rewards,
  hasNext,
  onContinue,
  onRetry,
  onClose,
}: Props) {
  const missed = useMemo(() => missedKeys(keyStats), [keyStats]);
  const { passed, stars, firstPass } = outcome;
  const isTest = lesson.kind === "test";

  const title = passed
    ? isTest
      ? "Contrôle réussi !"
      : stars === 3
        ? "Parfait !"
        : "Leçon terminée !"
    : "Presque !";
  const subtitle = passed
    ? firstPass && hasNext
      ? "La leçon suivante est débloquée."
      : stars < 3
        ? "Rejoue pour gagner plus d'étoiles."
        : "Trois étoiles, rien à redire."
    : accuracy < PASS_ACCURACY
      ? `Précision de ${accuracy} % : il faut ${PASS_ACCURACY} % pour valider.`
      : `Il faut ${lesson.minWpm ?? 0} mots par minute pour valider.`;

  const HeroIcon = passed ? (isTest ? Trophy : PartyPopper) : Target;

  return (
    <section
      aria-labelledby="lesson-complete-title"
      className="flex flex-col items-center gap-7 text-center"
    >
      {passed && <Confetti />}

      <span
        className={`flex size-28 animate-pop items-center justify-center rounded-full ${
          passed ? "bg-accent/15 text-accent-ink" : "bg-error/15 text-error"
        }`}
      >
        <HeroIcon size={56} strokeWidth={2.2} aria-hidden="true" />
      </span>

      <header className="flex flex-col gap-2">
        <h1
          id="lesson-complete-title"
          className={`text-3xl font-black sm:text-4xl ${passed ? "text-accent-ink" : "text-error"}`}
        >
          {title}
        </h1>
        <p className="text-lg font-semibold text-muted">{subtitle}</p>
      </header>

      <span
        className="flex items-end gap-3"
        role="img"
        aria-label={`${stars} étoile${stars > 1 ? "s" : ""} sur 3`}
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
          label="Vitesse"
          value={`${wpm} mpm`}
          icon={<Gauge size={22} aria-hidden="true" />}
          color="var(--color-info)"
          delay={900}
        />
        <Tile
          label="Précision"
          value={`${accuracy} %`}
          icon={<Crosshair size={22} aria-hidden="true" />}
          color="var(--color-success)"
          delay={1000}
        />
        <Tile
          label="Temps"
          value={formatDuration(durationMs)}
          icon={<Timer size={22} aria-hidden="true" />}
          color="var(--color-streak)"
          delay={1100}
        />
      </div>

      <EarnedRewards rewards={rewards} />

      {goalStreak !== null && (
        <p className="flex items-center gap-2 font-extrabold text-streak">
          <Flame size={22} aria-hidden="true" className="fill-streak" />
          Objectif du jour atteint : {goalStreak}{" "}
          {goalStreak > 1 ? "jours" : "jour"} d'affilée !
        </p>
      )}

      {missed.length > 0 && (
        <p className="flex flex-wrap items-center justify-center gap-2 text-sm font-bold text-muted">
          À revoir :
          {missed.map((m) => (
            <Kbd key={m.key}>{m.key === " " ? "espace" : m.key}</Kbd>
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
          {passed ? "Rejouer" : "La carte"}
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
          {passed ? (hasNext ? "Continuer" : "La carte") : "Réessayer"}
        </Button>
      </div>
      <span className="-mt-3 hidden text-sm text-subtle sm:block">
        <Kbd>Entrée</Kbd> {passed ? "continuer" : "réessayer"}
      </span>
    </section>
  );
}
