import { Zap } from "lucide-react";
import { levelFor } from "./rewards";
import { useT } from "../../shared/i18n";

/** Niveau du joueur, avec l'avancement vers le suivant. */
export function LevelCard({ xp }: { xp: number }) {
  const t = useT();
  const { level, into, needed } = levelFor(xp);
  return (
    <section className="flex items-center gap-4 rounded-3xl border-2 border-border bg-surface p-5">
      <span className="flex size-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-purple text-on-bright">
        <span className="text-[11px] font-extrabold tracking-wider uppercase">
          Niv.
        </span>
        <span className="text-2xl leading-none font-black tabular-nums">
          {level}
        </span>
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="text-lg font-black text-text">
            {t({ fr: "Niveau", en: "Level" })} {level}
          </span>
          <span className="flex items-center gap-1 text-sm font-bold text-xp-ink tabular-nums">
            <Zap size={16} aria-hidden="true" className="fill-xp-ink" />
            {t({
              fr: `${String(xp)} XP au total`,
              en: `${String(xp)} XP in total`,
            })}
          </span>
        </div>
        <div
          role="progressbar"
          aria-label={t({
            fr: `Vers le niveau ${String(level + 1)}`,
            en: `Toward level ${String(level + 1)}`,
          })}
          aria-valuemin={0}
          aria-valuemax={needed}
          aria-valuenow={into}
          className="h-4 overflow-hidden rounded-full bg-border"
        >
          <div
            className="h-full rounded-full bg-purple transition-[width] duration-500"
            style={{ width: `${String(Math.round((into / needed) * 100))}%` }}
          />
        </div>
        <span className="text-sm text-subtle tabular-nums">
          {t({
            fr: `${String(into)} / ${String(needed)} XP vers le niveau ${String(level + 1)}`,
            en: `${String(into)} / ${String(needed)} XP to level ${String(level + 1)}`,
          })}
        </span>
      </div>
    </section>
  );
}
