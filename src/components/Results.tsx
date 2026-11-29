import type { EngineStats, Sample } from "../hooks/useTypingEngine";
import { WpmChart } from "./WpmChart";

interface Props {
  stats: EngineStats;
  samples: Sample[];
  mode: string;
  amount: number;
  best: number;
  onRestart: () => void;
}

export function Results({
  stats,
  samples,
  mode,
  amount,
  best,
  onRestart,
}: Props) {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center gap-12">
        <div className="flex flex-col gap-6">
          <Metric big label="wpm" value={stats.wpm} highlight />
          <Metric big label="précision" value={`${stats.accuracy}%`} />
        </div>
        <div className="flex-1">
          <WpmChart samples={samples} />
        </div>
      </div>

      <div className="flex flex-wrap gap-x-10 gap-y-3 text-sm text-subtle">
        <Metric label="brut (raw)" value={stats.raw} />
        <Metric
          label="caractères"
          value={`${stats.correctChars}/${stats.incorrectChars}`}
        />
        <Metric label="frappes" value={stats.totalKeystrokes} />
        <Metric label="mode" value={`${mode} ${amount}`} />
        <Metric label="record" value={best} />
      </div>

      <button
        onClick={onRestart}
        className="w-fit rounded-lg bg-surface px-6 py-3 text-subtle transition-colors hover:bg-accent hover:text-bg"
      >
        rejouer · <span className="text-xs">(Tab / Entrée)</span>
      </button>
    </div>
  );
}

function Metric({
  label,
  value,
  big,
  highlight,
}: {
  label: string;
  value: string | number;
  big?: boolean;
  highlight?: boolean;
}) {
  return (
    <div className="flex flex-col">
      <span className={`text-subtle ${big ? "text-xl" : "text-xs"}`}>
        {label}
      </span>
      <span
        className={`${big ? "text-6xl" : "text-lg"} ${
          highlight ? "text-accent" : "text-text"
        }`}
      >
        {value}
      </span>
    </div>
  );
}
