import { Card } from "../../shared/ui/Card";
import { PageHeader } from "../../shared/ui/PageHeader";
import { Stat } from "../../shared/ui/Stat";
import { weakKeys, type Heatmap } from "../keyboard/heatmap";
import { VirtualKeyboard } from "../keyboard/VirtualKeyboard";
import type { RunResult } from "./history";
import { lessons } from "../lessons/catalog";
import type { LessonProgress } from "../lessons/progress";

interface Props {
  history: RunResult[];
  progress: LessonProgress;
  /** Série de jours où l'objectif du jour est atteint. */
  streak: number;
  heatmap: Heatmap;
}

const W = 720;
const H = 220;
const PAD = { top: 16, right: 16, bottom: 28, left: 36 };

export function StatsPage({ history, progress, streak, heatmap }: Props) {
  const count = history.length;
  const best = history.reduce((m, r) => Math.max(m, r.wpm), 0);
  const avgWpm = count
    ? Math.round(history.reduce((s, r) => s + r.wpm, 0) / count)
    : 0;
  const avgAcc = count
    ? Math.round(history.reduce((s, r) => s + r.accuracy, 0) / count)
    : 0;
  const passed = lessons.filter((l) => progress[l.id]?.passed).length;
  const weak = Object.keys(weakKeys(heatmap));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Statistiques"
        description="Ta progression en entraînement libre et dans les leçons."
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatTile label="record" value={`${best} wpm`} highlight />
        <StatTile label="vitesse moyenne" value={`${avgWpm} wpm`} />
        <StatTile label="précision moyenne" value={`${avgAcc}%`} />
        <StatTile label="parties" value={count} />
        <StatTile
          label="leçons validées"
          value={`${passed}/${lessons.length}`}
        />
        <StatTile label="série" value={`🔥 ${streak} j`} />
      </div>

      <Card
        title="Progression"
        description="Vitesse de tes 50 dernières parties en entraînement libre."
      >
        {count >= 2 ? (
          <HistoryChart history={history} />
        ) : (
          <p className="text-sm text-subtle">
            Fais quelques parties en entraînement libre pour voir ta courbe ici.
          </p>
        )}
      </Card>

      <Card
        title="Carte des erreurs"
        description={
          weak.length > 0 ? (
            <>
              Plus une touche est rouge, plus tu la rates. Touches à travailler
              : <span className="text-accent">{weak.join(" · ")}</span>
            </>
          ) : (
            "Plus une touche est rouge, plus tu la rates. Joue quelques parties pour la remplir."
          )
        }
      >
        <VirtualKeyboard nextChar={null} heatmap={heatmap} />
      </Card>
    </div>
  );
}

function StatTile({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string | number;
  highlight?: boolean;
}) {
  return (
    <div className="rounded-xl bg-surface p-4">
      <Stat label={label} value={value} highlight={highlight} />
    </div>
  );
}

function HistoryChart({ history }: { history: RunResult[] }) {
  const data = history.slice(-50); // 50 dernières parties
  const n = data.length;
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;

  const rawMax = Math.max(...data.map((r) => r.wpm));
  const maxY = Math.max(20, Math.ceil(rawMax / 20) * 20);
  const avg = Math.round(data.reduce((s, r) => s + r.wpm, 0) / n);

  const x = (i: number) => PAD.left + (n === 1 ? 0 : (i / (n - 1)) * plotW);
  const y = (v: number) => PAD.top + plotH - (v / maxY) * plotH;

  const line = data.map((r, i) => `${x(i)},${y(r.wpm)}`).join(" ");
  const yTicks = [0, maxY / 2, maxY];

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        aria-label="Progression du WPM par partie"
      >
        {yTicks.map((t) => (
          <g key={t}>
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={y(t)}
              y2={y(t)}
              stroke="var(--color-muted)"
              strokeOpacity={0.5}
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

        {/* Moyenne */}
        <line
          x1={PAD.left}
          x2={W - PAD.right}
          y1={y(avg)}
          y2={y(avg)}
          stroke="var(--color-subtle)"
          strokeDasharray="4 4"
        />
        <text
          x={W - PAD.right}
          y={y(avg) - 4}
          textAnchor="end"
          fontSize={11}
          fill="var(--color-subtle)"
        >
          moy. {avg}
        </text>

        {/* Courbe WPM */}
        <polyline
          points={line}
          fill="none"
          stroke="var(--color-accent)"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {data.map((r, i) => (
          <circle
            key={i}
            cx={x(i)}
            cy={y(r.wpm)}
            r={2.5}
            fill="var(--color-accent)"
          />
        ))}

        <text x={PAD.left} y={H - 8} fontSize={12} fill="var(--color-subtle)">
          parties (des plus anciennes aux plus récentes)
        </text>
      </svg>
    </div>
  );
}
