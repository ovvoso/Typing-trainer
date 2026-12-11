import { BrainCircuit, Crown } from "lucide-react";
import { hrefFor, navigate } from "../../app/routes";
import { Button } from "../../shared/ui/Button";
import type { WeakKey } from "./review";
import { useT } from "../../shared/i18n";

/**
 * Invitation à réviser, au-dessus de la carte des leçons : les touches
 * fragiles et leur taux d'erreur. Rien ne s'affiche s'il n'y en a pas.
 */
export function ReviewCard({
  weak,
  missed,
  pro,
}: {
  weak: readonly WeakKey[];
  /** Mots ratés à retravailler (révision ciblée Pro). */
  missed: number;
  pro: boolean;
}) {
  const t = useT();
  const targeted = pro && missed > 0;
  if (weak.length === 0 && !targeted) return null;
  return (
    <section
      aria-labelledby="review-card-title"
      className="flex flex-col gap-4 rounded-3xl border-2 border-purple/40 bg-purple/10 p-5 sm:flex-row sm:items-center"
    >
      <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-purple text-on-bright">
        <BrainCircuit size={32} aria-hidden="true" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-col">
          <h2 id="review-card-title" className="text-lg font-black text-text">
            {targeted
              ? t({ fr: "Révision ciblée", en: "Targeted review" })
              : t({ fr: "Révision intelligente", en: "Smart review" })}
          </h2>
          <p className="text-sm font-semibold text-subtle">
            {targeted
              ? t({
                  fr: "Tes mots ratés et tes touches fragiles, repris un par un.",
                  en: "Your missed words and weak keys, one by one.",
                })
              : t({
                  fr: "Deux minutes pour renforcer les touches que tu rates le plus.",
                  en: "Two minutes to strengthen the keys you miss most.",
                })}
          </p>
        </div>
        <ul
          className="flex flex-wrap gap-2"
          aria-label={t({ fr: "À réviser", en: "To review" })}
        >
          {missed > 0 && (
            <li className="flex items-center gap-1.5 rounded-xl border-2 border-b-4 border-[#e0a800] bg-surface px-2 py-0.5 text-sm font-black text-text">
              <Crown
                size={14}
                aria-hidden="true"
                className="text-[#b07d00]"
                fill="currentColor"
              />
              {t({
                fr: `${String(missed)} mot${missed > 1 ? "s" : ""} raté${missed > 1 ? "s" : ""}`,
                en: `${String(missed)} missed word${missed > 1 ? "s" : ""}`,
              })}
              {!pro && <span className="sr-only"> (frappe Pro)</span>}
            </li>
          )}
          {weak.map((k) => (
            <li
              key={k.key}
              className="flex items-center gap-1.5 rounded-xl border-2 border-b-4 border-border bg-surface px-2 py-0.5"
            >
              <span className="font-mono text-base font-black text-text">
                {k.key}
              </span>
              <span className="text-xs font-bold text-error tabular-nums">
                {t({
                  fr: `${String(Math.round(k.rate * 100))} %`,
                  en: `${String(Math.round(k.rate * 100))}%`,
                })}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <Button
        onClick={() => {
          navigate(hrefFor("review"));
        }}
        className="shrink-0"
      >
        {t({ fr: "Réviser", en: "Review" })}
      </Button>
    </section>
  );
}
