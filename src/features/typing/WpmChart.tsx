import type { Sample } from "./engine";
import { useT } from "../../shared/i18n";

interface Props {
  samples: readonly Sample[];
}

const W = 720;
const H = 260;
const PAD = { top: 20, right: 20, bottom: 34, left: 40 };

export function WpmChart({ samples }: Props) {
  const tr = useT();
  if (samples.length < 2) {
    return (
      <div className="flex h-40 items-center justify-center text-sm text-subtle">
        {tr({
          fr: "partie trop courte pour tracer un graphique",
          en: "game too short to draw a chart",
        })}
      </div>
    );
  }

  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;

  const maxSec = samples[samples.length - 1]?.second ?? 1;
  const rawMax = Math.max(...samples.map((s) => Math.max(s.wpm, s.raw)));
  const maxY = Math.max(20, Math.ceil(rawMax / 20) * 20);

  const x = (sec: number) => PAD.left + (sec / maxSec) * plotW;
  const y = (val: number) => PAD.top + plotH - (val / maxY) * plotH;

  const line = (key: "wpm" | "raw") =>
    samples.map((s) => `${x(s.second)},${y(s[key])}`).join(" ");

  const yTicks = [0, maxY / 2, maxY];
  const xTicks = [0, Math.round(maxSec / 2), maxSec];
  const errorPoints = samples.filter((s) => s.errors > 0);

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        aria-label={tr({ fr: "Progression du WPM", en: "WPM over time" })}
      >
        {/* Grille horizontale + graduations Y */}
        {yTicks.map((t) => (
          <g key={`y${t}`}>
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={y(t)}
              y2={y(t)}
              stroke="var(--color-surface)"
              strokeWidth={1}
            />
            <text
              x={PAD.left - 8}
              y={y(t) + 4}
              textAnchor="end"
              fontSize={12}
              fill="var(--color-subtle)"
            >
              {t}
            </text>
          </g>
        ))}

        {/* Graduations X (secondes) */}
        {xTicks.map((t) => (
          <text
            key={`x${t}`}
            x={x(t)}
            y={H - 12}
            textAnchor="middle"
            fontSize={12}
            fill="var(--color-subtle)"
          >
            {t}s
          </text>
        ))}

        {/* Courbe brut (raw) */}
        <polyline
          points={line("raw")}
          fill="none"
          stroke="var(--color-subtle)"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
          opacity={0.6}
        />

        {/* Courbe WPM net */}
        <polyline
          points={line("wpm")}
          fill="none"
          stroke="var(--color-accent)"
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Marqueurs d'erreurs */}
        {errorPoints.map((s) => (
          <g key={`e${s.second}`} stroke="var(--color-error)" strokeWidth={1.5}>
            <line
              x1={x(s.second) - 4}
              y1={y(s.wpm) - 4}
              x2={x(s.second) + 4}
              y2={y(s.wpm) + 4}
            />
            <line
              x1={x(s.second) - 4}
              y1={y(s.wpm) + 4}
              x2={x(s.second) + 4}
              y2={y(s.wpm) - 4}
            />
          </g>
        ))}
      </svg>

      {/* Légende */}
      <div className="mt-2 flex justify-center gap-6 text-xs text-subtle">
        <Legend color="var(--color-accent)" label="wpm" />
        <Legend color="var(--color-subtle)" label="brut" />
        <Legend color="var(--color-error)" label="erreurs" cross />
      </div>
    </div>
  );
}

function Legend({
  color,
  label,
  cross,
}: {
  color: string;
  label: string;
  cross?: boolean;
}) {
  return (
    <span className="flex items-center gap-1.5">
      <span
        className="inline-block"
        style={{
          width: 12,
          height: cross ? 0 : 2,
          borderTop: cross ? "none" : `2px solid ${color}`,
          color,
        }}
      >
        {cross ? "×" : ""}
      </span>
      {label}
    </span>
  );
}
