import type { ReactNode } from "react";
import { Flame, Target } from "lucide-react";
import { useT, type Locale } from "../../shared/i18n";
import { Card } from "../../shared/ui/Card";
import { Segmented } from "../../shared/ui/Segmented";
import { usePopover } from "../../shared/usePopover";
import { GOAL_CHOICES, type DailySummary, type GoalMinutes } from "./daily";

interface Props {
  summary: DailySummary;
  goalMinutes: GoalMinutes;
  onSetGoal: (minutes: GoalMinutes) => void;
}

/** Minutes entières écoulées (on n'affiche pas « 10/10 » avant d'y être). */
function minutes(ms: number): number {
  return Math.floor(ms / 60_000);
}

function streakText(count: number, locale: Locale): string {
  const s = count > 1 ? "s" : "";
  return locale === "en"
    ? `${String(count)}-day streak`
    : `Série de ${String(count)} jour${s}`;
}

/** Anneau de progression de l'objectif du jour. */
export function GoalRing({ ratio, size }: { ratio: number; size: number }) {
  const stroke = Math.max(3, size / 8);
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;
  return (
    <svg width={size} height={size} aria-hidden="true" className="shrink-0">
      <circle
        cx={center}
        cy={center}
        r={radius}
        fill="none"
        strokeWidth={stroke}
        className="stroke-border"
      />
      <circle
        cx={center}
        cy={center}
        r={radius}
        fill="none"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={circumference * (1 - ratio)}
        transform={`rotate(-90 ${center} ${center})`}
        className="stroke-accent transition-[stroke-dashoffset] duration-500"
      />
    </svg>
  );
}

/** Flamme de la série : colorée dès qu'une série est en cours. */
export function StreakBadge({ streak }: { streak: number }) {
  const active = streak > 0;
  return (
    <span
      className={`flex items-center gap-1 font-black tabular-nums ${active ? "text-streak" : "text-subtle"}`}
    >
      <Flame
        size={22}
        aria-hidden="true"
        className={active ? "fill-streak" : ""}
      />
      {streak}
    </span>
  );
}

/** Choix de l'objectif quotidien (menu, carte et page Réglages). */
export function GoalChoices({
  value,
  onChange,
}: {
  value: GoalMinutes;
  onChange: (minutes: GoalMinutes) => void;
}) {
  const t = useT();
  return (
    <Segmented
      label={t({ fr: "Minutes par jour", en: "Minutes per day" })}
      value={value}
      onChange={onChange}
      options={GOAL_CHOICES.map((choice) => ({
        value: choice,
        label: `${choice} min`,
      }))}
    />
  );
}

/** Indicateur compact (barre du haut) : série et objectif, avec un menu. */
export function DailyGoalButton({
  summary,
  goalMinutes,
  onSetGoal,
  badge,
  children,
}: Props & {
  /** Indicateur affiché avant la série (ex. XP). */
  badge?: ReactNode;
  /** Contenu ajouté sous l'objectif dans le menu (ex. quêtes). */
  children?: ReactNode;
}) {
  const t = useT();
  const { open, setOpen, ref } = usePopover<HTMLDivElement>();
  const done = Math.min(minutes(summary.todayMs), goalMinutes);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
        }}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="flex min-h-11 items-center gap-3 rounded-2xl px-3 transition-colors hover:bg-surface"
      >
        {/* Nom accessible tiré du texte visible, complété pour les lecteurs
            d'écran (le nom contient ainsi tout ce qui est affiché). */}
        {badge}
        <span className="sr-only">
          {t({ fr: ", série :", en: ", streak:" })}
        </span>
        <StreakBadge streak={summary.streak} />
        <span className="sr-only">
          {summary.streak > 1
            ? t({ fr: "jours", en: "days" })
            : t({ fr: "jour", en: "day" })}
          {t({ fr: ", objectif du jour :", en: ", daily goal:" })}
        </span>
        <span className="flex items-center gap-1.5 font-black tabular-nums">
          <GoalRing ratio={summary.ratio} size={22} />
          <span
            className={summary.metToday ? "text-accent-ink" : "text-subtle"}
          >
            {done}/{goalMinutes}
          </span>
          <span className="sr-only">
            {summary.metToday
              ? t({ fr: "min, atteint", en: "min, reached" })
              : "min"}
          </span>
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={t({ fr: "Objectif du jour", en: "Daily goal" })}
          className="absolute right-0 z-30 mt-2 max-h-[calc(100dvh-5rem)] w-80 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-3xl border-2 border-border bg-surface p-5 shadow-2xl"
        >
          <GoalSummary summary={summary} goalMinutes={goalMinutes} />
          <div className="mt-4">
            <GoalChoices value={goalMinutes} onChange={onSetGoal} />
          </div>
          {children}
        </div>
      )}
    </div>
  );
}

function GoalSummary({
  summary,
  goalMinutes,
}: Pick<Props, "summary" | "goalMinutes">) {
  const t = useT();
  const done = Math.min(minutes(summary.todayMs), goalMinutes);
  return (
    <div className="flex items-center gap-4">
      <div className="relative">
        <GoalRing ratio={summary.ratio} size={64} />
        <Target
          size={24}
          aria-hidden="true"
          className="absolute inset-0 m-auto text-accent-ink"
        />
      </div>
      <div className="flex flex-col">
        <span className="text-lg font-black text-text">
          {summary.metToday
            ? t({ fr: "Objectif atteint !", en: "Goal reached!" })
            : `${done} / ${goalMinutes} min`}
        </span>
        <span className="flex items-center gap-1 text-sm font-semibold text-subtle">
          {summary.streak > 0
            ? t({
                fr: streakText(summary.streak, "fr"),
                en: streakText(summary.streak, "en"),
              })
            : t({
                fr: "Atteins l'objectif pour lancer ta série",
                en: "Reach the goal to start your streak",
              })}
        </span>
      </div>
    </div>
  );
}

/** Carte de la colonne de droite (grand écran). */
export function DailyGoalCard({ summary, goalMinutes, onSetGoal }: Props) {
  const t = useT();
  return (
    <Card
      title={t({ fr: "Objectif du jour", en: "Daily goal" })}
      aside={<StreakBadge streak={summary.streak} />}
    >
      <GoalSummary summary={summary} goalMinutes={goalMinutes} />
      <GoalChoices value={goalMinutes} onChange={onSetGoal} />
    </Card>
  );
}
