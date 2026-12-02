import { useMemo } from "react";
import {
  ArrowLeft,
  Check,
  Crosshair,
  Flame,
  Gauge,
  RotateCcw,
  Timer,
  TrendingDown,
} from "lucide-react";
import { Button } from "../../shared/ui/Button";
import { formatDuration } from "../../shared/format";
import { Tile } from "../../shared/ui/ResultTile";
import { MascotMoment } from "../mascot/Mascot";
import { EarnedRewards } from "../rewards/EarnedRewards";
import type { Earned } from "../session/recordPlay";
import type { KeyStats } from "../typing/engine";
import { Kbd } from "../typing/TypingFooter";
import { reviewReport, type KeyReview, type WeakKey } from "./review";

interface Props {
  weak: readonly WeakKey[];
  keyStats: KeyStats;
  wpm: number;
  accuracy: number;
  durationMs: number;
  goalStreak: number | null;
  earned: Earned;
  onAgain: () => void;
  onClose: () => void;
}

const percent = (rate: number) => `${String(Math.round(rate * 100))} %`;

/** Une touche travaillée : taux d'erreur avant et pendant la séance. */
function KeyRow({ report, delay }: { report: KeyReview; delay: number }) {
  const { key, before, now, mastered } = report;
  const better = now !== null && now < before;
  return (
    <li
      className="flex animate-pop items-center gap-4 rounded-2xl border-2 border-border bg-surface p-3"
      style={{ animationDelay: `${String(delay)}ms` }}
    >
      <span
        className={`flex size-14 shrink-0 items-center justify-center rounded-xl border-2 border-b-[5px] font-mono text-2xl font-black ${
          mastered
            ? "border-success bg-success/15 text-success"
            : "border-border bg-bg text-text"
        }`}
      >
        {key === " " ? "␣" : key}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1 text-left">
        <span className="text-sm font-bold text-subtle">
          Erreurs : avant {percent(before)}
        </span>
        <span className="flex items-center gap-1.5 text-base font-black whitespace-nowrap text-text sm:text-lg">
          {now === null ? (
            "Pas tapée cette fois"
          ) : (
            <>
              {better && (
                <TrendingDown
                  size={20}
                  aria-hidden="true"
                  className="text-success"
                />
              )}
              Maintenant {percent(now)}
            </>
          )}
        </span>
      </div>
      {mastered ? (
        <span className="flex shrink-0 items-center gap-1 rounded-full bg-success px-3 py-1 text-sm font-extrabold text-on-bright">
          <Check size={16} strokeWidth={3} aria-hidden="true" />
          Réussie
        </span>
      ) : (
        <span className="shrink-0 rounded-full bg-streak/15 px-3 py-1 text-sm font-extrabold text-streak">
          À revoir
        </span>
      )}
    </li>
  );
}

/** Bilan de la révision : progrès de chaque touche, résultats et suite. */
export function ReviewComplete({
  weak,
  keyStats,
  wpm,
  accuracy,
  durationMs,
  goalStreak,
  earned,
  onAgain,
  onClose,
}: Props) {
  const report = useMemo(() => reviewReport(weak, keyStats), [weak, keyStats]);
  const mastered = report.filter((r) => r.mastered).length;
  const all = mastered === report.length;

  return (
    <section
      aria-labelledby="review-complete-title"
      className="flex flex-col items-center gap-7 text-center"
    >
      <MascotMoment
        moment={
          earned.badges.length > 0
            ? "badge"
            : all
              ? "reviewMastered"
              : "reviewPartial"
        }
      />

      <header className="flex flex-col gap-2">
        <h1
          id="review-complete-title"
          className="text-3xl font-black text-xp-ink sm:text-4xl"
        >
          {all ? "Touches maîtrisées !" : "Révision terminée !"}
        </h1>
        <p className="text-lg font-semibold text-subtle">
          {all
            ? "Tu n'as presque plus fait d'erreur sur ces touches."
            : `${String(mastered)} touche${mastered > 1 ? "s" : ""} réussie${mastered > 1 ? "s" : ""} sur ${String(report.length)}. Une autre séance les fera progresser.`}
        </p>
      </header>

      <ul className="flex w-full max-w-lg flex-col gap-3">
        {report.map((r, i) => (
          <KeyRow key={r.key} report={r} delay={300 + i * 120} />
        ))}
      </ul>

      <div className="flex w-full max-w-lg gap-3">
        <Tile
          label="Vitesse"
          value={`${String(wpm)} mpm`}
          icon={<Gauge size={22} aria-hidden="true" />}
          color="var(--color-info)"
          delay={900}
        />
        <Tile
          label="Précision"
          value={`${String(accuracy)} %`}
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

      <EarnedRewards earned={earned} />

      {goalStreak !== null && (
        <p className="flex items-center gap-2 font-extrabold text-streak">
          <Flame size={22} aria-hidden="true" className="fill-streak" />
          Objectif du jour atteint : {goalStreak}{" "}
          {goalStreak > 1 ? "jours" : "jour"} d'affilée !
        </p>
      )}

      <div className="flex w-full max-w-lg flex-col-reverse gap-3 sm:flex-row">
        <Button
          variant="secondary"
          size="lg"
          block
          onClick={onClose}
          icon={<ArrowLeft size={20} aria-hidden="true" />}
        >
          Terminer
        </Button>
        <Button
          size="lg"
          block
          onClick={onAgain}
          icon={<RotateCcw size={20} aria-hidden="true" />}
          autoFocus
        >
          Encore une fois
        </Button>
      </div>
      <span className="-mt-3 hidden text-sm text-subtle sm:block">
        <Kbd>Entrée</Kbd> encore une fois
      </span>
    </section>
  );
}
