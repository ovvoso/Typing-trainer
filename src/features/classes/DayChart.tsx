import { useEffect, useId, useRef, useState } from "react";
import { INTL_LOCALES, useLocale, useT, type Text } from "../../shared/i18n";

export interface ChartDay {
  /** Date `AAAA-MM-JJ`. */
  day: string;
  /** `null` : pas de partie ce jour-là. */
  value: number | null;
}

interface Props {
  title: Text;
  days: readonly ChartDay[];
  kind: "line" | "bar";
  /** Valeur avec son unité (bulle, tableau). L'axe montre le nombre seul. */
  format: (value: number) => string;
  /** Plus petite valeur de l'axe vertical (les barres partent toujours de 0). */
  floor?: number;
  /** Plus grande valeur possible (100 pour un pourcentage). */
  ceiling?: number;
}

/** Largeur avant la première mesure (puis celle de l'écran, en pixels). */
const DEFAULT_WIDTH = 640;
const H = 200;
const PAD = { left: 36, right: 12, top: 14, bottom: 30 };
const FONT = 13;
const PLOT_H = H - PAD.top - PAD.bottom;
/** Couleur de la série : encre lisible sur les deux thèmes (contraste ≥ 3:1). */
const INK = "var(--color-info-ink)";

function niceMax(value: number): number {
  if (value <= 10) return 10;
  const step = value <= 50 ? 10 : value <= 200 ? 20 : 50;
  return Math.ceil(value / step) * step;
}

function dateOf(day: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

/**
 * Courbe ou barres jour par jour, une seule série et un seul axe. Survol
 * (ou toucher) d'un jour : repère vertical et bulle avec la valeur. Le
 * tableau des valeurs reste lisible sous le graphique.
 */
export function DayChart({
  title,
  days,
  kind,
  format,
  floor = 0,
  ceiling,
}: Props) {
  const t = useT();
  const locale = useLocale();
  const id = useId();
  const [active, setActive] = useState<number | null>(null);
  // Dessin à la taille réelle : le texte garde sa taille sur mobile.
  const box = useRef<HTMLDivElement>(null);
  const [W, setWidth] = useState(DEFAULT_WIDTH);
  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(Math.max(240, Math.round(entry.contentRect.width)));
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, []);
  const PLOT_W = W - PAD.left - PAD.right;
  const shortDate = new Intl.DateTimeFormat(INTL_LOCALES[locale], {
    day: "numeric",
    month: "short",
  });
  const longDate = new Intl.DateTimeFormat(INTL_LOCALES[locale], {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

  const values = days.flatMap((d) => (d.value === null ? [] : [d.value]));
  const max = Math.min(ceiling ?? Infinity, niceMax(Math.max(...values, 0)));
  const lowest = Math.floor(Math.min(...values, floor) / 10) * 10;
  const min = kind === "bar" ? 0 : Math.max(0, Math.min(lowest, max - 10));
  const n = days.length;
  const slot = PLOT_W / n;
  const x = (i: number) => PAD.left + slot * (i + 0.5);
  const y = (v: number) =>
    PAD.top + PLOT_H - ((Math.max(v, min) - min) / (max - min)) * PLOT_H;
  const ticks = [min, (min + max) / 2, max];

  // Courbe reliant les jours joués (les jours sans partie n'ont pas de point).
  const path = days
    .flatMap((d, i) =>
      d.value === null ? [] : [`${String(x(i))},${String(y(d.value))}`],
    )
    .map((point, i) => `${i === 0 ? "M" : "L"}${point}`)
    .join("");

  const current = active === null ? null : days[active];
  const labels = [0, Math.floor((n - 1) / 2), n - 1];

  return (
    <figure className="flex flex-col gap-2">
      <figcaption
        id={`${id}-title`}
        className="flex items-baseline justify-between gap-3"
      >
        <span className="text-base font-black text-text">{t(title)}</span>
        <span
          aria-live="polite"
          className="text-sm font-bold text-subtle tabular-nums"
        >
          {current
            ? `${longDate.format(dateOf(current.day))} : ${
                current.value === null
                  ? t({ fr: "pas de partie", en: "no game" })
                  : format(current.value)
              }`
            : ""}
        </span>
      </figcaption>
      <div ref={box}>
        <svg
          viewBox={`0 0 ${String(W)} ${String(H)}`}
          className="w-full touch-none select-none"
          role="img"
          aria-labelledby={`${id}-title`}
          onPointerLeave={() => {
            setActive(null);
          }}
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={PAD.left}
                x2={W - PAD.right}
                y1={y(tick)}
                y2={y(tick)}
                stroke="var(--color-border)"
                strokeWidth={1}
              />
              <text
                x={PAD.left - 8}
                y={y(tick) + 4}
                textAnchor="end"
                fontSize={FONT}
                fill="var(--color-subtle)"
              >
                {Math.round(tick)}
              </text>
            </g>
          ))}

          {labels.map((i) => {
            const d = days[i];
            if (!d) return null;
            return (
              <text
                key={d.day}
                x={x(i)}
                y={H - 8}
                textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"}
                fontSize={FONT}
                fill="var(--color-subtle)"
              >
                {shortDate.format(dateOf(d.day))}
              </text>
            );
          })}

          {active !== null && (
            <line
              x1={x(active)}
              x2={x(active)}
              y1={PAD.top}
              y2={PAD.top + PLOT_H}
              stroke="var(--color-subtle)"
              strokeWidth={1}
              strokeDasharray="3 3"
            />
          )}

          {kind === "bar" &&
            days.map((d, i) =>
              d.value === null || d.value <= 0 ? null : (
                <rect
                  key={d.day}
                  x={x(i) - Math.max(1, slot / 2 - 2)}
                  width={Math.max(2, slot - 4)}
                  y={y(d.value)}
                  height={PAD.top + PLOT_H - y(d.value)}
                  rx={Math.min(4, slot / 4)}
                  fill={INK}
                  opacity={active === null || active === i ? 1 : 0.55}
                />
              ),
            )}

          {kind === "line" && (
            <>
              <path
                d={path}
                fill="none"
                stroke={INK}
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {days.map((d, i) =>
                d.value === null ? null : (
                  <circle
                    key={d.day}
                    cx={x(i)}
                    cy={y(d.value)}
                    r={active === i ? 6 : 4}
                    fill={INK}
                    stroke="var(--color-bg)"
                    strokeWidth={2}
                  />
                ),
              )}
            </>
          )}

          {/* Zones de survol : toute la hauteur de chaque jour. */}
          {days.map((d, i) => (
            <rect
              key={d.day}
              x={PAD.left + slot * i}
              width={slot}
              y={PAD.top}
              height={PLOT_H}
              fill="transparent"
              onPointerEnter={() => {
                setActive(i);
              }}
              onPointerDown={() => {
                setActive(i);
              }}
            />
          ))}
        </svg>
      </div>

      <details className="text-sm text-subtle">
        <summary className="cursor-pointer font-bold">
          {t({ fr: "Voir les valeurs", en: "Show the values" })}
        </summary>
        <table className="mt-2 w-full text-left tabular-nums">
          <tbody>
            {days
              .filter((d) => d.value !== null)
              .map((d) => (
                <tr key={d.day} className="border-b border-border">
                  <th scope="row" className="py-1 pr-3 font-semibold">
                    {longDate.format(dateOf(d.day))}
                  </th>
                  <td className="py-1 text-right font-bold text-text">
                    {format(d.value ?? 0)}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
