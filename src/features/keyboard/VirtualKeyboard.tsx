import { memo, useMemo, type CSSProperties } from "react";
import { errorRate, type Heatmap, type KeyStat } from "./heatmap";
import {
  AZERTY,
  FINGER_LABELS,
  shiftSide,
  strokeFor,
  type Finger,
  type KeyDef,
  type Layout,
} from "./layout";

interface Props {
  /** Prochain caractère à taper (tel qu'il apparaît dans le texte). */
  nextChar: string | null;
  heatmap: Heatmap;
  onClear?: () => void;
  layout?: Layout;
}

/** Couleur par doigt (mêmes couleurs pour les deux mains). */
const FINGER_COLORS: Readonly<Record<Finger, string>> = {
  "left-pinky": "var(--color-finger-pinky)",
  "left-ring": "var(--color-finger-ring)",
  "left-middle": "var(--color-finger-middle)",
  "left-index": "var(--color-finger-index)",
  thumb: "var(--color-finger-thumb)",
  "right-index": "var(--color-finger-index)",
  "right-middle": "var(--color-finger-middle)",
  "right-ring": "var(--color-finger-ring)",
  "right-pinky": "var(--color-finger-pinky)",
};

function tint(rate: number): string {
  if (rate <= 0) return "var(--color-surface)";
  // 0 → surface, 0.5+ → rouge saturé.
  const pct = Math.min(80, Math.round(rate * 160));
  return `color-mix(in srgb, var(--color-error) ${pct}%, var(--color-surface))`;
}

/** Cumule les stats des caractères produits par une touche (avec et sans Maj). */
function statFor(key: KeyDef, heatmap: Heatmap): KeyStat | undefined {
  const chars = key.shift === undefined ? [key.base] : [key.base, key.shift];
  let attempts = 0;
  let errors = 0;
  for (const char of chars) {
    const stat = heatmap[char];
    if (stat) {
      attempts += stat.attempts;
      errors += stat.errors;
    }
  }
  return attempts > 0 ? { attempts, errors } : undefined;
}

function keyLabel(key: KeyDef): string {
  return key.id === " " ? "espace" : key.base;
}

/** Consigne affichée sous le clavier pour la prochaine touche. */
function hintFor(char: string | null, layout: Layout): string | null {
  if (char === null) return null;
  const stroke = strokeFor(char, layout);
  if (!stroke) return null;
  const finger = FINGER_LABELS[stroke.key.finger];
  const shift = stroke.shift ? `Maj ${shiftSide(stroke.key.finger)} + ` : "";
  if (stroke.dead) {
    const dead = `${stroke.dead.shift ? "Maj + " : ""}${stroke.dead.key.base}`;
    return `${dead} puis ${shift}${stroke.key.base} · ${finger}`;
  }
  return `${shift}${finger}`;
}

export const VirtualKeyboard = memo(function VirtualKeyboard({
  nextChar,
  heatmap,
  onClear,
  layout = AZERTY,
}: Props) {
  const hasData = Object.keys(heatmap).length > 0;

  // Stats par touche, recalculées seulement quand la heatmap change.
  const stats = useMemo(() => {
    const map = new Map<string, KeyStat>();
    for (const key of [...layout.rows.flat(), layout.space]) {
      const stat = statFor(key, heatmap);
      if (stat) map.set(key.id, stat);
    }
    return map;
  }, [heatmap, layout]);

  const stroke = nextChar === null ? null : strokeFor(nextChar, layout);
  const hint = hintFor(nextChar, layout);

  const renderKey = (key: KeyDef) => {
    const stat = stats.get(key.id);
    const rate = errorRate(stat);
    const isNext = stroke?.key.id === key.id;
    const isDead = stroke?.dead?.key.id === key.id;
    const label = keyLabel(key);
    const style: CSSProperties = {
      backgroundColor: isNext ? "var(--color-surface)" : tint(rate),
      borderBottomColor: FINGER_COLORS[key.finger],
    };

    return (
      <div
        key={key.id}
        data-key={key.id}
        title={`${label} · ${FINGER_LABELS[key.finger]}${
          stat
            ? ` · ${stat.errors}/${stat.attempts} erreurs (${Math.round(rate * 100)}%)`
            : ""
        }`}
        className={`flex h-10 flex-1 items-center justify-center rounded-md border-b-4 text-sm transition-colors ${
          isNext
            ? "text-accent ring-2 ring-accent"
            : isDead
              ? "text-accent ring-1 ring-accent/60"
              : "text-subtle"
        }`}
        style={style}
      >
        {label}
      </div>
    );
  };

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-1.5 select-none">
      {layout.rows.map((row, i) => (
        <div
          key={i}
          className="flex justify-center gap-1.5"
          style={{ paddingInline: `${i * 12}px` }}
        >
          {row.map(renderKey)}
        </div>
      ))}

      {/* Barre d'espace */}
      <div className="flex justify-center px-32">{renderKey(layout.space)}</div>

      <p
        className="mt-1 h-5 text-center text-sm text-subtle"
        aria-live="polite"
      >
        {hint}
      </p>

      {onClear && hasData && (
        <button
          onClick={onClear}
          className="self-center text-xs text-muted transition-colors hover:text-error"
        >
          réinitialiser la heatmap
        </button>
      )}
    </div>
  );
});
