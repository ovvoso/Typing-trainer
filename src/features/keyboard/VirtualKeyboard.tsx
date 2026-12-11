import { memo, useMemo, type CSSProperties } from "react";
import { FINGER_COLORS } from "./fingerColors";
import { useLayout } from "./LayoutContext";
import { errorRate, type Heatmap, type KeyStat } from "./heatmap";
import {
  FINGER_LABELS,
  keyName,
  pressLabel,
  shiftLabel,
  strokeFor,
  type KeyDef,
  type Layout,
} from "./layout";
import { useLocale, type Locale } from "../../shared/i18n";

interface Props {
  /** Prochain caractère à taper (tel qu'il apparaît dans le texte). */
  nextChar: string | null;
  heatmap: Heatmap;
  /** Touches mises en avant (présentation des nouvelles touches). */
  highlight?: ReadonlySet<string>;
  /** Disposition affichée (par défaut : celle choisie dans les réglages). */
  layout?: Layout;
}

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

/** Consigne affichée sous le clavier pour la prochaine touche. */
function hintFor(
  char: string | null,
  layout: Layout,
  locale: Locale,
): string | null {
  if (char === null) return null;
  const stroke = strokeFor(char, layout);
  if (!stroke) return null;
  const finger = FINGER_LABELS[stroke.key.finger][locale];
  const shift = stroke.altGr
    ? "AltGr + "
    : stroke.shift
      ? `${shiftLabel(stroke.key.finger, locale)} + `
      : "";
  const key = keyName(stroke.key, locale);
  if (stroke.dead) {
    const then = locale === "en" ? "then" : "puis";
    return `${pressLabel(stroke.dead, locale)} ${then} ${shift}${key} · ${finger}`;
  }
  return stroke.altGr ? `${shift}${key} · ${finger}` : `${shift}${finger}`;
}

export const VirtualKeyboard = memo(function VirtualKeyboard({
  nextChar,
  heatmap,
  highlight,
  layout: layoutProp,
}: Props) {
  const locale = useLocale();
  const contextLayout = useLayout();
  const layout = layoutProp ?? contextLayout;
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
  const hint = hintFor(nextChar, layout, locale);

  const renderKey = (key: KeyDef) => {
    const stat = stats.get(key.id);
    const rate = errorRate(stat);
    const isNext = stroke?.key.id === key.id || highlight?.has(key.id) === true;
    const isDead = stroke?.dead?.key.id === key.id;
    const label = keyName(key, locale);
    const style: CSSProperties = {
      backgroundColor: isNext ? "var(--color-surface)" : tint(rate),
      borderBottomColor: FINGER_COLORS[key.finger],
    };

    return (
      <div
        key={key.id}
        data-key={key.id}
        title={`${label} · ${FINGER_LABELS[key.finger][locale]}${
          stat
            ? ` · ${String(stat.errors)}/${String(stat.attempts)} ${locale === "en" ? "errors" : "erreurs"} (${String(Math.round(rate * 100))}%)`
            : ""
        }`}
        className={`flex h-11 flex-1 items-center justify-center rounded-lg border-b-4 font-mono text-base font-bold transition-colors ${
          isNext
            ? "text-accent-ink ring-2 ring-accent"
            : isDead
              ? "text-accent-ink ring-1 ring-accent/60"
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
          {Array.from({ length: layout.offsets?.[i] ?? 0 }, (_, n) => (
            <div key={`offset-${String(n)}`} className="flex-1" />
          ))}
          {row.map(renderKey)}
        </div>
      ))}

      {/* Barre d'espace */}
      <div className="flex justify-center px-32">{renderKey(layout.space)}</div>

      <p
        className="mt-1 h-6 text-center text-sm font-semibold text-subtle"
        aria-live="polite"
      >
        {hint}
      </p>
    </div>
  );
});
