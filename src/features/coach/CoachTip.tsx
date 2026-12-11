import { ChevronRight } from "lucide-react";
import { hrefFor } from "../../app/routes";
import { Mascot } from "../mascot/Mascot";
import type { CoachTip as Tip } from "./analysis";
import { useTypewriter } from "./useTypewriter";
import { useLocale, useT, type Locale } from "../../shared/i18n";

const keyLabel = (key: string, locale: Locale) =>
  key === " " ? (locale === "en" ? "space" : "espace") : key;

/** Touche animée : la bonne brille, la fausse tremble. */
function AnimatedKey({ char, good }: { char: string; good: boolean }) {
  const t = useT();
  const locale = useLocale();
  return (
    <span className="flex flex-col items-center gap-1">
      <kbd
        className={`flex h-12 min-w-12 items-center justify-center rounded-xl border-2 border-b-4 px-2 font-mono text-xl font-black ${
          good
            ? "animate-glow border-success bg-success/15 text-text"
            : "animate-shake border-error bg-error-extra text-error line-through decoration-error decoration-2"
        }`}
      >
        {keyLabel(char, locale)}
      </kbd>
      <span className="text-xs font-extrabold text-subtle uppercase">
        {good
          ? t({ fr: "attendue", en: "expected" })
          : t({ fr: "tapée", en: "typed" })}
      </span>
    </span>
  );
}

/**
 * Conseil de Clac en fin de partie (gratuit) : la mascotte en tenue de
 * coach arrive, tape son conseil, et montre les touches confondues.
 */
export function CoachTip({ tip }: { tip: Tip }) {
  const t = useT();
  const text = t(tip.text);
  const { visible, done } = useTypewriter(text, 900);
  const bravo = tip.tone === "bravo";
  return (
    <aside
      aria-label={t({ fr: "Conseil du coach", en: "Coach's tip" })}
      className="flex w-full max-w-lg animate-slide-up items-start gap-3 rounded-3xl border-2 border-border bg-surface p-4 text-left"
      style={{ animationDelay: "600ms" }}
    >
      <Mascot
        mood={bravo ? "cheer" : "think"}
        coach
        size={72}
        className="shrink-0"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <span className="text-xs font-extrabold tracking-wider text-subtle uppercase">
          {bravo
            ? t({ fr: "Bravo du coach", en: "Coach's bravo" })
            : t({ fr: "Conseil du coach", en: "Coach's tip" })}
        </span>
        <p className="font-bold text-text">
          <span className="sr-only">{text}</span>
          <span aria-hidden="true">
            {visible}
            {!done && (
              <span className="ml-0.5 inline-block h-4 w-0.5 animate-pulse bg-accent align-middle" />
            )}
          </span>
        </p>
        {tip.keys && (
          <div className="flex items-start gap-4" aria-hidden="true">
            <AnimatedKey char={tip.keys.expected} good />
            <span className="mt-3 text-lg font-black text-subtle">≠</span>
            <AnimatedKey char={tip.keys.typed} good={false} />
          </div>
        )}
        <a
          href={hrefFor("coach")}
          className="flex items-center gap-1 self-start text-sm font-extrabold text-accent-ink hover:underline"
        >
          {t({
            fr: "Voir mon bilan avec Clac",
            en: "See my report with Clac",
          })}
          <ChevronRight size={16} aria-hidden="true" />
        </a>
      </div>
    </aside>
  );
}
