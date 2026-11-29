import { memo } from "react";
import { errorRate, type Heatmap } from "../lib/heatmap";

interface Props {
  nextKey: string | null; // touche à taper (minuscule ou " ")
  heatmap: Heatmap;
  onClear?: () => void;
}

// Disposition AZERTY (lettres uniquement, suffisant pour le MVP).
const ROWS = [
  ["a", "z", "e", "r", "t", "y", "u", "i", "o", "p"],
  ["q", "s", "d", "f", "g", "h", "j", "k", "l", "m"],
  ["w", "x", "c", "v", "b", "n"],
];

function tint(rate: number): string {
  if (rate <= 0) return "var(--color-surface)";
  // 0 → surface, 0.5+ → rouge saturé.
  const pct = Math.min(80, Math.round(rate * 160));
  return `color-mix(in srgb, var(--color-error) ${pct}%, var(--color-surface))`;
}

export const VirtualKeyboard = memo(function VirtualKeyboard({
  nextKey,
  heatmap,
  onClear,
}: Props) {
  const hasData = Object.keys(heatmap).length > 0;

  const renderKey = (k: string, label?: string, extraClass = "") => {
    const rate = errorRate(heatmap[k]);
    const isNext = nextKey === k;
    const stat = heatmap[k];
    return (
      <div
        key={k}
        title={
          stat
            ? `${label ?? k} · ${stat.errors}/${stat.attempts} erreurs (${Math.round(
                rate * 100,
              )}%)`
            : (label ?? k)
        }
        className={`flex h-11 items-center justify-center rounded-md text-sm uppercase transition-colors ${
          isNext ? "ring-2 ring-accent text-accent" : "text-subtle"
        } ${extraClass}`}
        style={{
          backgroundColor: isNext ? "var(--color-surface)" : tint(rate),
        }}
      >
        {label ?? k}
      </div>
    );
  };

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-1.5 select-none">
      {ROWS.map((row, i) => (
        <div
          key={i}
          className="flex justify-center gap-1.5"
          style={{ paddingInline: `${i * 14}px` }}
        >
          {row.map((k) => (
            <div key={k} className="flex-1">
              {renderKey(k)}
            </div>
          ))}
        </div>
      ))}

      {/* Barre d'espace */}
      <div className="flex justify-center px-16">
        <div className="w-full">{renderKey(" ", "espace")}</div>
      </div>

      {onClear && hasData && (
        <button
          onClick={onClear}
          className="mt-1 self-center text-xs text-muted transition-colors hover:text-error"
        >
          réinitialiser la heatmap
        </button>
      )}
    </div>
  );
});
