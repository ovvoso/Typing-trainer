import type { LucideIcon } from "lucide-react";
import {
  Check,
  Crosshair,
  GraduationCap,
  Keyboard,
  Star,
  Timer,
  Zap,
} from "lucide-react";
import { Card } from "../../shared/ui/Card";
import type { PlayRewards, QuestKind, QuestProgress } from "./rewards";

const QUEST_ICONS: Readonly<
  Record<QuestKind, { Icon: LucideIcon; color: string }>
> = {
  xp: { Icon: Zap, color: "text-xp-ink" },
  plays: { Icon: Keyboard, color: "text-info" },
  lessons: { Icon: GraduationCap, color: "text-success" },
  perfect: { Icon: Star, color: "text-accent" },
  accurate: { Icon: Crosshair, color: "text-teal" },
  minutes: { Icon: Timer, color: "text-streak" },
};

/** XP totale, avec l'éclair (barre du haut, cartes). */
export function XpBadge({ xp }: { xp: number }) {
  return (
    <span
      className="flex items-center gap-1 font-black text-xp-ink tabular-nums"
      title="Points d'expérience"
    >
      <Zap size={20} aria-hidden="true" className="fill-xp-ink" />
      {xp}
      <span className="sr-only"> XP</span>
    </span>
  );
}

/** Liste des quêtes du jour, avec leur avancement. */
export function QuestList({ quests }: { quests: readonly QuestProgress[] }) {
  return (
    <ul className="flex flex-col gap-4">
      {quests.map(({ quest, value, done }) => {
        const { Icon, color } = QUEST_ICONS[quest.kind];
        const percent = Math.round((value / quest.target) * 100);
        return (
          <li key={quest.id} className="flex items-center gap-3">
            <Icon
              size={28}
              aria-hidden="true"
              className={`shrink-0 ${color} ${quest.kind === "perfect" || quest.kind === "xp" ? "fill-current" : ""}`}
            />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-bold text-text">
                  {quest.label}
                </span>
                <span className="shrink-0 text-xs font-bold text-subtle tabular-nums">
                  {value} / {quest.target}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div
                  role="progressbar"
                  aria-label={quest.label}
                  aria-valuemin={0}
                  aria-valuemax={quest.target}
                  aria-valuenow={value}
                  className="h-3 flex-1 overflow-hidden rounded-full bg-border"
                >
                  <div
                    className={`h-full rounded-full transition-[width] duration-500 ${done ? "bg-success" : "bg-accent"}`}
                    style={{ width: `${String(percent)}%` }}
                  />
                </div>
                {done ? (
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-success text-on-bright">
                    <Check size={18} strokeWidth={3} aria-hidden="true" />
                    <span className="sr-only">Terminée</span>
                  </span>
                ) : (
                  <span className="w-14 shrink-0 text-right text-xs font-black text-xp-ink">
                    +{quest.reward} XP
                  </span>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** Carte de la colonne de droite (grand écran). */
export function QuestsCard({
  quests,
  xp,
}: {
  quests: readonly QuestProgress[];
  xp: number;
}) {
  return (
    <Card title="Quêtes du jour" aside={<XpBadge xp={xp} />}>
      <QuestList quests={quests} />
    </Card>
  );
}

/** XP gagnée et quêtes terminées, sur l'écran de fin de partie. */
export function EarnedRewards({ rewards }: { rewards: PlayRewards }) {
  if (rewards.xp <= 0) return null;
  return (
    <div className="flex flex-col items-center gap-2">
      <span className="flex animate-pop items-center gap-2 rounded-full bg-purple/15 px-4 py-1.5 text-lg font-black text-xp-ink">
        <Zap size={22} aria-hidden="true" className="fill-xp-ink" />+
        {rewards.xp} XP
      </span>
      {rewards.quests.map((quest) => (
        <span
          key={quest.id}
          className="flex items-center gap-2 text-sm font-bold text-success"
        >
          <Check size={18} strokeWidth={3} aria-hidden="true" />
          Quête terminée : {quest.label}
        </span>
      ))}
    </div>
  );
}
