import { BrainCircuit, Crown } from "lucide-react";
import { hrefFor, navigate } from "../../app/routes";
import { Button } from "../../shared/ui/Button";
import type { WeakKey } from "./review";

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
            {targeted ? "Révision ciblée" : "Révision intelligente"}
          </h2>
          <p className="text-sm font-semibold text-subtle">
            {targeted
              ? "Tes mots ratés et tes touches fragiles, repris un par un."
              : "Deux minutes pour renforcer les touches que tu rates le plus."}
          </p>
        </div>
        <ul className="flex flex-wrap gap-2" aria-label="À réviser">
          {missed > 0 && (
            <li className="flex items-center gap-1.5 rounded-xl border-2 border-b-4 border-[#e0a800] bg-surface px-2 py-0.5 text-sm font-black text-text">
              <Crown
                size={14}
                aria-hidden="true"
                className="text-[#b07d00]"
                fill="currentColor"
              />
              {missed} mot{missed > 1 ? "s" : ""} raté{missed > 1 ? "s" : ""}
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
                {Math.round(k.rate * 100)} %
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
        Réviser
      </Button>
    </section>
  );
}
