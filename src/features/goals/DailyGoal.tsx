import { usePopover } from "../../shared/usePopover";
import { GOAL_CHOICES, type DailySummary, type GoalMinutes } from "./daily";

interface Props {
  summary: DailySummary;
  goalMinutes: GoalMinutes;
  onSetGoal: (minutes: GoalMinutes) => void;
}

const RADIUS = 8;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Minutes entières écoulées (on n'affiche pas « 10/10 » avant d'y être). */
function minutes(ms: number): number {
  return Math.floor(ms / 60_000);
}

export function DailyGoal({ summary, goalMinutes, onSetGoal }: Props) {
  const { open, setOpen, ref } = usePopover<HTMLDivElement>();
  const done = minutes(summary.todayMs);
  const label = summary.metToday
    ? "Objectif du jour atteint"
    : `Objectif du jour : ${done} min sur ${goalMinutes}`;

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => {
          setOpen((v) => !v);
        }}
        title={label}
        aria-label={`${label}. Série : ${summary.streak} jour${summary.streak > 1 ? "s" : ""}.`}
        aria-haspopup="true"
        aria-expanded={open}
        className="flex items-center gap-2 whitespace-nowrap rounded-md bg-surface px-3 py-1.5 text-sm text-subtle transition-colors hover:text-text"
      >
        <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
          <circle
            cx="10"
            cy="10"
            r={RADIUS}
            fill="none"
            strokeWidth="3"
            className="stroke-muted"
          />
          <circle
            cx="10"
            cy="10"
            r={RADIUS}
            fill="none"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={CIRCUMFERENCE * (1 - summary.ratio)}
            transform="rotate(-90 10 10)"
            className="stroke-accent transition-[stroke-dashoffset] duration-500"
          />
        </svg>
        <span className={summary.metToday ? "text-accent" : undefined}>
          {Math.min(done, goalMinutes)}/{goalMinutes} min
        </span>
        <span
          className={summary.streak > 0 ? "text-accent" : "text-muted"}
          aria-hidden="true"
        >
          🔥 {summary.streak}
        </span>
      </button>

      {open && (
        <div className="absolute right-0 z-10 mt-2 w-72 rounded-lg border border-muted bg-surface p-4 text-sm shadow-xl">
          <p className="text-text">Objectif du jour</p>
          <p className="mt-1 text-xs text-subtle">
            Temps de frappe à atteindre chaque jour, en entraînement libre ou en
            leçon.
          </p>
          <div className="mt-3">
            <GoalChoices value={goalMinutes} onChange={onSetGoal} />
          </div>
          <p className="mt-3 text-xs text-subtle">
            {summary.streak > 0
              ? `Série : ${summary.streak} jour${summary.streak > 1 ? "s" : ""} d'affilée.`
              : "Atteins ton objectif pour lancer une série."}
          </p>
        </div>
      )}
    </div>
  );
}

interface ChoicesProps {
  value: GoalMinutes;
  onChange: (minutes: GoalMinutes) => void;
}

/** Choix de l'objectif quotidien (menu de l'en-tête et page Réglages). */
export function GoalChoices({ value, onChange }: ChoicesProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Minutes par jour"
      className="grid grid-cols-4 gap-1"
    >
      {GOAL_CHOICES.map((choice) => {
        const active = choice === value;
        return (
          <button
            key={choice}
            role="radio"
            aria-checked={active}
            onClick={() => {
              onChange(choice);
            }}
            className={`rounded-md py-1.5 text-sm whitespace-nowrap transition-colors ${
              active
                ? "bg-bg text-accent"
                : "text-subtle hover:bg-bg hover:text-text"
            }`}
          >
            {choice} min
          </button>
        );
      })}
    </div>
  );
}
