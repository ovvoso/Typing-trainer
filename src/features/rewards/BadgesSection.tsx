import { useMemo } from "react";
import { useUserData } from "../sync/userData";
import { BadgeIcon } from "./BadgeIcon";
import { badgeProgress } from "./badges";

/** Vitrine des badges : niveau obtenu et avancement vers le suivant. */
export function BadgesSection() {
  const data = useUserData();
  const badges = useMemo(() => badgeProgress(data), [data]);
  const earned = badges.reduce((sum, b) => sum + b.level, 0);
  const total = badges.reduce((sum, b) => sum + b.badge.tiers.length, 0);

  return (
    <section aria-labelledby="badges-title" className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3 px-1">
        <h2
          id="badges-title"
          className="text-sm font-extrabold tracking-wider text-subtle uppercase"
        >
          Badges
        </h2>
        <span className="text-sm font-bold text-subtle tabular-nums">
          {earned} / {total} niveaux
        </span>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {badges.map(({ badge, value, level, next }) => {
          const previous = badge.tiers[level - 1] ?? 0;
          const ratio =
            next === null
              ? 1
              : Math.min(1, (value - previous) / (next - previous));
          return (
            <li
              key={badge.id}
              className="flex items-center gap-4 rounded-3xl border-2 border-border bg-surface p-4"
            >
              <BadgeIcon id={badge.id} level={level} size={64} />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-black text-text">{badge.name}</span>
                  <span className="shrink-0 text-xs font-bold text-subtle">
                    {level === 0
                      ? "À débloquer"
                      : `Niveau ${String(level)} / ${String(badge.tiers.length)}`}
                  </span>
                </div>
                <span className="text-sm text-subtle">
                  {next === null
                    ? "Niveau maximum atteint !"
                    : badge.describe(next)}
                </span>
                {next !== null && (
                  <div className="flex items-center gap-2">
                    <div
                      role="progressbar"
                      aria-label={`${badge.name} : ${badge.describe(next)}`}
                      aria-valuemin={0}
                      aria-valuemax={next}
                      aria-valuenow={Math.min(value, next)}
                      className="h-3 flex-1 overflow-hidden rounded-full bg-border"
                    >
                      <div
                        className="h-full rounded-full bg-accent"
                        style={{ width: `${String(Math.round(ratio * 100))}%` }}
                      />
                    </div>
                    <span className="shrink-0 text-xs font-bold text-subtle tabular-nums">
                      {Math.min(value, next)} / {next}
                    </span>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
