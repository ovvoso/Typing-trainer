import { useMemo } from "react";
import type { RunComparison } from "../stats/history";
import type { EngineStats, KeyStats, Sample } from "./engine";
import { consistency, missedKeys } from "./insights";
import { WpmChart } from "./WpmChart";

interface Props {
  stats: EngineStats;
  samples: readonly Sample[];
  mode: string;
  amount: number;
  best: number;
  /** Comparaison avec les parties précédentes (absente pour les leçons). */
  comparison: RunComparison | null;
  /** Stats par touche de cette partie. */
  keyStats: KeyStats;
  /** Série en cours si cette partie vient de valider l'objectif du jour. */
  goalReachedStreak: number | null;
  onRestart: () => void;
}

function modeLabel(mode: string, amount: number): string {
  return mode === "time" ? `temps ${amount} s` : `${amount} mots`;
}

function keyName(key: string): string {
  return key === " " ? "espace" : key;
}

export function Results({
  stats,
  samples,
  mode,
  amount,
  best,
  comparison,
  keyStats,
  goalReachedStreak,
  onRestart,
}: Props) {
  const regularity = useMemo(() => consistency(samples), [samples]);
  const missed = useMemo(() => missedKeys(keyStats), [keyStats]);
  const delta =
    comparison?.average != null ? stats.wpm - comparison.average : null;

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
        {regularity !== null && (
          <Metric label="régularité" value={`${regularity}%`} />
        )}
        <Metric label="mode" value={modeLabel(mode, amount)} />
        <Metric label="record" value={best} />
      </div>

      {(comparison !== null ||
        missed.length > 0 ||
        goalReachedStreak !== null) && (
        <div className="flex flex-col gap-1 text-sm">
          {goalReachedStreak !== null && (
            <p className="text-accent">
              Objectif du jour atteint ! 🔥 Série : {goalReachedStreak} jour
              {goalReachedStreak > 1 ? "s" : ""}
            </p>
          )}
          {comparison?.isRecord && (
            <p className="text-accent">
              Nouveau record ! (ancien : {comparison.previousBest} wpm)
            </p>
          )}
          {delta !== null && comparison?.average != null && (
            <p className="text-subtle">
              <span className={delta >= 0 ? "text-accent" : "text-error"}>
                {delta >= 0 ? "+" : ""}
                {delta} wpm
              </span>{" "}
              par rapport à ta moyenne en {modeLabel(mode, amount)} (
              {comparison.average} wpm)
            </p>
          )}
          {comparison?.average === null && (
            <p className="text-subtle">
              Première partie en {modeLabel(mode, amount)} : elle servira de
              référence.
            </p>
          )}
          {missed.length > 0 && (
            <p className="text-subtle">
              touches ratées :{" "}
              {missed.map((m, i) => (
                <span key={m.key}>
                  {i > 0 && " · "}
                  <span className="text-error">{keyName(m.key)}</span> ×
                  {m.errors}
                </span>
              ))}
            </p>
          )}
        </div>
      )}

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
