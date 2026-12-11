import { Card } from "../../shared/ui/Card";
import { PageHeader } from "../../shared/ui/PageHeader";
import { Stat } from "../../shared/ui/Stat";
import {
  BookCheck,
  BrainCircuit,
  Crosshair,
  Flame,
  Gauge,
  Keyboard,
  Target,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { hrefFor } from "../../app/routes";
import type { Heatmap } from "../keyboard/heatmap";
import { VirtualKeyboard } from "../keyboard/VirtualKeyboard";
import { CertificateEntry } from "../certificate/CertificateEntry";
import { findWeakKeys } from "../review/review";
import type { RunResult } from "./history";
import { lessons } from "../lessons/catalog";
import type { LessonProgress } from "../lessons/progress";
import { AdvancedStats } from "./AdvancedStats";

interface Props {
  history: RunResult[];
  progress: LessonProgress;
  /** Série de jours où l'objectif du jour est atteint. */
  streak: number;
  heatmap: Heatmap;
  /** Abonné frappe Pro : statistiques avancées. */
  pro: boolean;
}

const W = 720;
const H = 220;
const PAD = { top: 16, right: 16, bottom: 28, left: 36 };

export function StatsPage({ history, progress, streak, heatmap, pro }: Props) {
  const count = history.length;
  const best = history.reduce((m, r) => Math.max(m, r.wpm), 0);
  const avgWpm = count
    ? Math.round(history.reduce((s, r) => s + r.wpm, 0) / count)
    : 0;
  const avgAcc = count
    ? Math.round(history.reduce((s, r) => s + r.accuracy, 0) / count)
    : 0;
  const passed = lessons.filter((l) => progress[l.id]?.passed).length;
  const weak = findWeakKeys(heatmap).map((k) => k.key);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Statistiques" />
      <CertificateEntry />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat
          icon={<Trophy size={28} aria-hidden="true" className="text-streak" />}
          label="record"
          value={`${best} mpm`}
        />
        <Stat
          icon={<Gauge size={28} aria-hidden="true" className="text-info" />}
          label="vitesse moyenne"
          value={`${avgWpm} mpm`}
        />
        <Stat
          icon={
            <Target size={28} aria-hidden="true" className="text-success" />
          }
          label="précision moyenne"
          value={`${avgAcc} %`}
        />
        <Stat
          icon={
            <Keyboard size={28} aria-hidden="true" className="text-purple" />
          }
          label="parties"
          value={count}
        />
        <Stat
          icon={
            <BookCheck size={28} aria-hidden="true" className="text-pink" />
          }
          label="leçons validées"
          value={`${passed} / ${lessons.length}`}
        />
        <Stat
          icon={
            <Flame
              size={28}
              aria-hidden="true"
              className={streak > 0 ? "fill-streak text-streak" : "text-subtle"}
            />
          }
          label="jours de série"
          value={streak}
        />
      </div>

      <Card
        title="Progression"
        icon={<TrendingUp size={22} aria-hidden="true" className="text-info" />}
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
        icon={<Crosshair size={22} aria-hidden="true" className="text-error" />}
        aside={
          weak.length > 0 && (
            <a
              href={hrefFor("review")}
              className="flex items-center gap-1.5 rounded-xl bg-purple px-3 py-1.5 text-sm font-extrabold text-on-bright hover:brightness-110"
            >
              <BrainCircuit size={18} aria-hidden="true" />
              Réviser
            </a>
          )
        }
        description={
          weak.length > 0 ? (
            <>
              Plus une touche est rouge, plus tu la rates. À travailler :{" "}
              <span className="font-mono font-bold text-accent-ink">
                {weak.join(" · ")}
              </span>
            </>
          ) : (
            "Plus une touche est rouge, plus tu la rates. Joue quelques parties pour la remplir."
          )
        }
      >
        <VirtualKeyboard nextChar={null} heatmap={heatmap} />
      </Card>

      <AdvancedStats pro={pro} history={history} heatmap={heatmap} />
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
        aria-label="Vitesse en mots par minute, partie après partie"
      >
        {yTicks.map((t) => (
          <g key={t}>
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={y(t)}
              y2={y(t)}
              stroke="var(--color-border)"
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
          strokeWidth={3}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {data.map((r, i) => (
          <circle
            key={i}
            cx={x(i)}
            cy={y(r.wpm)}
            r={3.5}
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
