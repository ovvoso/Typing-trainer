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
import { ProTeaser } from "./ProTeaser";
import { reviewReport, type KeyReview, type WeakKey } from "./review";
import { useLocale, useT, type Locale } from "../../shared/i18n";

/** Bilan des mots d'une séance ciblée. */
export interface WordsReport {
  /** Tapés sans faute : ils sortent de la liste. */
  mastered: readonly string[];
  /** Encore ratés : ils reviendront. */
  missed: readonly string[];
}

interface Props {
  weak: readonly WeakKey[];
  keyStats: KeyStats;
  wpm: number;
  accuracy: number;
  durationMs: number;
  goalStreak: number | null;
  earned: Earned;
  /** Séance ciblée (Pro) : bilan des mots, sinon `null`. */
  words: WordsReport | null;
  /** Mots ratés en attente, pour inviter à Pro (0 : rien à montrer). */
  waiting: number;
  onAgain: () => void;
  onClose: () => void;
}

const percent = (rate: number, locale: Locale) =>
  `${String(Math.round(rate * 100))}${locale === "en" ? "%" : " %"}`;

/** Une touche travaillée : taux d'erreur avant et pendant la séance. */
function KeyRow({ report, delay }: { report: KeyReview; delay: number }) {
  const t = useT();
  const locale = useLocale();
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
          {t({
            fr: `Erreurs : avant ${percent(before, "fr")}`,
            en: `Errors: before ${percent(before, "en")}`,
          })}
        </span>
        <span className="flex items-center gap-1.5 text-base font-black whitespace-nowrap text-text sm:text-lg">
          {now === null ? (
            t({ fr: "Pas tapée cette fois", en: "Not typed this time" })
          ) : (
            <>
              {better && (
                <TrendingDown
                  size={20}
                  aria-hidden="true"
                  className="text-success"
                />
              )}
              {t({ fr: "Maintenant", en: "Now" })} {percent(now, locale)}
            </>
          )}
        </span>
      </div>
      {mastered ? (
        <span className="flex shrink-0 items-center gap-1 rounded-full bg-success px-3 py-1 text-sm font-extrabold text-on-bright">
          <Check size={16} strokeWidth={3} aria-hidden="true" />
          {t({ fr: "Réussie", en: "Mastered" })}
        </span>
      ) : (
        <span className="shrink-0 rounded-full bg-streak/15 px-3 py-1 text-sm font-extrabold text-streak">
          {t({ fr: "À revoir", en: "Practice again" })}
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
  words,
  waiting,
  onAgain,
  onClose,
}: Props) {
  const t = useT();
  const report = useMemo(() => reviewReport(weak, keyStats), [weak, keyStats]);
  const total = words
    ? words.mastered.length + words.missed.length
    : report.length;
  const mastered = words
    ? words.mastered.length
    : report.filter((r) => r.mastered).length;
  const all = mastered === total;
  const plural = mastered > 1 ? "s" : "";
  const partial = {
    fr: words
      ? `${String(mastered)} mot${plural} réussi${plural} sur ${String(total)}. Une autre séance les fera progresser.`
      : `${String(mastered)} touche${plural} réussie${plural} sur ${String(total)}. Une autre séance les fera progresser.`,
    en: `${String(mastered)} ${words ? "word" : "key"}${plural} mastered out of ${String(total)}. Another session will help them improve.`,
  };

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
          {all
            ? words
              ? t({ fr: "Mots maîtrisés !", en: "Words mastered!" })
              : t({ fr: "Touches maîtrisées !", en: "Keys mastered!" })
            : t({ fr: "Révision terminée !", en: "Review complete!" })}
        </h1>
        <p className="text-lg font-semibold text-subtle">
          {all
            ? words
              ? t({
                  fr: "Tous ces mots sont passés sans faute : ils sortent de ta liste.",
                  en: "All these words went through without a mistake: they leave your list.",
                })
              : t({
                  fr: "Tu n'as presque plus fait d'erreur sur ces touches.",
                  en: "You made almost no mistakes on these keys.",
                })
            : t(partial)}
        </p>
      </header>

      {words ? (
        <WordLists words={words} />
      ) : (
        <ul className="flex w-full max-w-lg flex-col gap-3">
          {report.map((r, i) => (
            <KeyRow key={r.key} report={r} delay={300 + i * 120} />
          ))}
        </ul>
      )}

      <ProTeaser count={waiting} />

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

      <div className="flex w-full max-w-lg flex-col-reverse gap-3 sm:flex-row">
        <Button
          variant="secondary"
          size="lg"
          block
          onClick={onClose}
          icon={<ArrowLeft size={20} aria-hidden="true" />}
        >
          {t({ fr: "Terminer", en: "Finish" })}
        </Button>
        <Button
          size="lg"
          block
          onClick={onAgain}
          icon={<RotateCcw size={20} aria-hidden="true" />}
          autoFocus
        >
          {t({ fr: "Encore une fois", en: "Once more" })}
        </Button>
      </div>
      <span className="-mt-3 hidden text-sm text-subtle sm:block">
        <Kbd>{t({ fr: "Entrée", en: "Enter" })}</Kbd>{" "}
        {t({ fr: "encore une fois", en: "once more" })}
      </span>
    </section>
  );
}

/** Mots réussis (qui sortent de la liste) et mots encore ratés. */
function WordLists({ words }: { words: WordsReport }) {
  const t = useT();
  return (
    <div className="flex w-full max-w-lg flex-col gap-4 text-left">
      {words.mastered.length > 0 && (
        <WordGroup
          title={t({
            fr: "Réussis : ils sortent de ta liste",
            en: "Mastered: they leave your list",
          })}
          words={words.mastered}
          className="border-success/50 bg-success/10"
        />
      )}
      {words.missed.length > 0 && (
        <WordGroup
          title={t({
            fr: "À revoir à la prochaine séance",
            en: "To practice next session",
          })}
          words={words.missed}
          className="border-error/40 bg-error/10"
        />
      )}
    </div>
  );
}

function WordGroup({
  title,
  words,
  className,
}: {
  title: string;
  words: readonly string[];
  className: string;
}) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-sm font-extrabold tracking-wide text-subtle uppercase">
        {title}
      </h2>
      <ul className="flex flex-wrap gap-2">
        {words.map((word) => (
          <li
            key={word}
            className={`rounded-xl border-2 px-3 py-1 font-mono text-base font-bold text-text ${className}`}
          >
            {word}
          </li>
        ))}
      </ul>
    </section>
  );
}
