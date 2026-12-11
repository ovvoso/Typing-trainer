import { Check, Zap } from "lucide-react";
import { useT } from "../../shared/i18n";
import { CoachTip } from "../coach/CoachTip";
import type { Earned } from "../session/recordPlay";
import { RARITY_NAMES } from "./badges";
import { Medal } from "./Medal";

/**
 * XP gagnée, quêtes terminées et badges obtenus en fin de partie, puis le
 * conseil du coach Clac.
 */
export function EarnedRewards({ earned }: { earned: Earned }) {
  const t = useT();
  const { rewards, badges, tip } = earned;
  return (
    <div className="flex w-full flex-col items-center gap-3">
      {rewards.xp > 0 && (
        <span className="flex animate-pop items-center gap-2 rounded-full bg-purple/15 px-4 py-1.5 text-lg font-black text-xp-ink">
          <Zap size={22} aria-hidden="true" className="fill-xp-ink" />+
          {rewards.xp} XP
        </span>
      )}
      {rewards.quests.map((quest) => (
        <span
          key={quest.id}
          className="flex items-center gap-2 text-sm font-bold text-text"
        >
          <Check
            size={18}
            strokeWidth={3}
            aria-hidden="true"
            className="text-success"
          />
          {t({ fr: "Quête terminée : ", en: "Quest complete: " })}
          {t(quest.label)}
        </span>
      ))}
      {badges.length > 0 && (
        <ul className="flex flex-wrap justify-center gap-3">
          {badges.map((badge, i) => (
            <li
              key={badge.id}
              className="flex animate-pop items-center gap-3 rounded-2xl border-2 border-border bg-surface py-2 pr-4 pl-2 text-left"
              style={{ animationDelay: `${String(1200 + i * 150)}ms` }}
            >
              <Medal badge={badge} earned size={52} />
              <span className="flex flex-col">
                <span className="text-xs font-extrabold tracking-wider text-subtle uppercase">
                  {t({ fr: "Nouveau badge", en: "New badge" })} ·{" "}
                  {t(RARITY_NAMES[badge.rarity])}
                </span>
                <span className="font-black text-text">{t(badge.name)}</span>
                <span className="text-xs text-subtle">
                  {t(badge.description)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
      <CoachTip tip={tip} />
    </div>
  );
}
