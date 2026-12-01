import { useMemo, type ReactNode } from "react";
import {
  Crosshair,
  Flag,
  Flame,
  Gauge,
  Ghost as GhostIcon,
  RotateCcw,
  Target,
  TrendingDown,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { ghostDelta, type Ghost } from "../ghost/ghost";
import { MascotMoment } from "../mascot/Mascot";
import { practiceMoment } from "../mascot/messages";
import { EarnedRewards } from "../rewards/EarnedRewards";
import type { Earned } from "../session/recordPlay";
import { Button } from "../../shared/ui/Button";
import { Stat } from "../../shared/ui/Stat";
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
  /** XP, quêtes et badges gagnés par cette partie. */
  earned: Earned | null;
  /** Fantôme de la course, s'il y en avait une. */
  ghost?: Ghost | null;
  onRestart: () => void;
}

function modeLabel(mode: string, amount: number): string {
  return mode === "time" ? `${amount} secondes` : `${amount} mots`;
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
  earned,
  ghost = null,
  onRestart,
}: Props) {
  const raceDelta = ghost ? ghostDelta(stats.wpm, ghost) : null;
  const regularity = useMemo(() => consistency(samples), [samples]);
  const missed = useMemo(() => missedKeys(keyStats), [keyStats]);
  const delta =
    comparison?.average != null ? stats.wpm - comparison.average : null;

  return (
    <div className="flex flex-col gap-6">
      <MascotMoment
        size={96}
        moment={practiceMoment({
          record: comparison?.isRecord === true,
          badges: earned?.badges.length ?? 0,
          goalReached: goalReachedStreak !== null,
          ghostDelta: raceDelta,
        })}
      />
      {earned && <EarnedRewards earned={earned} />}
      <div className="grid gap-4 md:grid-cols-[auto_1fr] md:items-center">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-1">
          <BigMetric
            icon={<Gauge size={28} aria-hidden="true" className="text-info" />}
            label="mots par minute"
            value={stats.wpm}
          />
          <BigMetric
            icon={
              <Target size={28} aria-hidden="true" className="text-success" />
            }
            label="précision"
            value={`${stats.accuracy} %`}
          />
        </div>
        <div className="rounded-3xl border-2 border-border p-4">
          <WpmChart samples={samples} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label="vitesse brute" value={`${stats.raw} mpm`} />
        <Stat
          label="caractères justes / faux"
          value={`${stats.correctChars} / ${stats.incorrectChars}`}
        />
        <Stat label="frappes" value={stats.totalKeystrokes} />
        {regularity !== null && (
          <Stat label="régularité" value={`${regularity} %`} />
        )}
        <Stat label="mode" value={modeLabel(mode, amount)} />
        <Stat
          label="record"
          value={`${best} mpm`}
          icon={<Trophy size={24} aria-hidden="true" className="text-streak" />}
        />
      </div>

      {(comparison !== null ||
        missed.length > 0 ||
        raceDelta !== null ||
        goalReachedStreak !== null) && (
        <ul className="flex flex-col gap-2">
          {raceDelta !== null && (
            <Callout
              tone={raceDelta > 0 ? "success" : "neutral"}
              icon={<GhostIcon size={22} />}
            >
              {raceDelta > 0
                ? `Fantôme battu de ${String(raceDelta)} mpm !`
                : raceDelta === 0
                  ? "Égalité parfaite avec ton fantôme."
                  : `Ton fantôme a gagné de ${String(-raceDelta)} mpm.`}
            </Callout>
          )}
          {goalReachedStreak !== null && (
            <Callout tone="streak" icon={<Flame size={22} />}>
              Objectif du jour atteint ! Série de {goalReachedStreak} jour
              {goalReachedStreak > 1 ? "s" : ""}.
            </Callout>
          )}
          {comparison?.isRecord && (
            <Callout tone="streak" icon={<Trophy size={22} />}>
              Nouveau record ! L'ancien était de {comparison.previousBest} mpm.
            </Callout>
          )}
          {delta !== null && comparison?.average != null && (
            <Callout
              tone={delta >= 0 ? "success" : "neutral"}
              icon={
                delta >= 0 ? (
                  <TrendingUp size={22} />
                ) : (
                  <TrendingDown size={22} />
                )
              }
            >
              {delta >= 0 ? "+" : ""}
              {delta} mpm par rapport à ta moyenne en {modeLabel(mode, amount)}{" "}
              ({comparison.average} mpm).
            </Callout>
          )}
          {comparison?.average === null && (
            <Callout tone="neutral" icon={<Flag size={22} />}>
              Première partie en {modeLabel(mode, amount)} : elle servira de
              référence.
            </Callout>
          )}
          {missed.length > 0 && (
            <Callout tone="neutral" icon={<Crosshair size={22} />}>
              Touches ratées :{" "}
              {missed.map((m, i) => (
                <span key={m.key}>
                  {i > 0 && " · "}
                  <span className="font-mono font-bold text-error">
                    {keyName(m.key)}
                  </span>{" "}
                  ×{m.errors}
                </span>
              ))}
            </Callout>
          )}
        </ul>
      )}

      <div>
        <Button
          size="lg"
          onClick={onRestart}
          icon={<RotateCcw size={20} aria-hidden="true" />}
        >
          Rejouer
        </Button>
      </div>
    </div>
  );
}

function BigMetric({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string | number;
}) {
  return (
    <div className="flex items-center gap-4 rounded-3xl border-2 border-border p-4 md:min-w-56">
      {icon}
      <div className="flex flex-col">
        <span className="font-mono text-4xl font-bold text-text tabular-nums sm:text-5xl">
          {value}
        </span>
        <span className="text-sm font-bold text-subtle">{label}</span>
      </div>
    </div>
  );
}

const TONES = {
  streak: "border-streak/50 bg-streak/10 text-text [&>svg]:text-streak",
  success: "border-success/50 bg-success/10 text-text [&>svg]:text-success",
  neutral: "border-border text-text [&>svg]:text-subtle",
} as const;

function Callout({
  tone,
  icon,
  children,
}: {
  tone: keyof typeof TONES;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <li
      className={`flex items-center gap-3 rounded-2xl border-2 px-4 py-3 font-semibold ${TONES[tone]}`}
    >
      {icon}
      <span>{children}</span>
    </li>
  );
}
