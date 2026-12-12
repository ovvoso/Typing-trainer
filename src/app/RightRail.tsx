import { Cloud } from "lucide-react";
import { useT } from "../shared/i18n";
import { Card } from "../shared/ui/Card";
import { PROFILE_HREF } from "../features/account/AccountMenu";
import type { AccountState } from "../features/account/useAccount";
import {
  GoalChoices,
  GoalSummary,
  StreakBadge,
  type DailyGoalProps,
} from "../features/goals/DailyGoal";
import type { QuestProgress } from "../features/rewards/rewards";
import { QuestList, XpBadge } from "../features/rewards/Quests";

/**
 * Colonne de droite (grand écran) : objectif du jour, quêtes, invitation à
 * créer un compte. Chargée à part : elle ne retarde pas le premier affichage.
 */
export function RightRail({
  goal,
  quests,
  xp,
  account,
}: {
  goal: DailyGoalProps;
  quests: readonly QuestProgress[];
  xp: number;
  account: AccountState;
}) {
  const t = useT();
  return (
    <>
      <Card
        title={t({ fr: "Objectif du jour", en: "Daily goal" })}
        aside={<StreakBadge streak={goal.summary.streak} />}
      >
        <GoalSummary summary={goal.summary} goalMinutes={goal.goalMinutes} />
        <GoalChoices value={goal.goalMinutes} onChange={goal.onSetGoal} />
      </Card>
      <Card
        title={t({ fr: "Quêtes du jour", en: "Daily quests" })}
        aside={<XpBadge xp={xp} />}
      >
        <QuestList quests={quests} />
      </Card>
      <AccountPromo state={account} />
    </>
  );
}

/** Invitation à créer un compte (colonne de droite, si déconnecté). */
function AccountPromo({ state }: { state: AccountState }) {
  const t = useT();
  if (state.status !== "signedOut") return null;
  return (
    <section className="flex flex-col gap-4 rounded-3xl border-2 border-border bg-surface p-6">
      <div className="flex items-center gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-info text-white">
          <Cloud size={26} aria-hidden="true" />
        </span>
        <h2 className="text-lg leading-tight font-extrabold text-text">
          {t({
            fr: "Garde tes progrès partout",
            en: "Keep your progress everywhere",
          })}
        </h2>
      </div>
      <p className="text-sm text-subtle">
        {t({
          fr: "Crée ton profil pour retrouver ta série et tes leçons sur tous tes appareils.",
          en: "Create your profile to find your streak and lessons on all your devices.",
        })}
      </p>
      <a
        href={PROFILE_HREF}
        className="press flex min-h-11 items-center justify-center rounded-2xl bg-info px-4 text-sm font-extrabold tracking-wide text-on-bright uppercase [--press:color-mix(in_oklab,var(--color-info),black_30%)]"
      >
        {t({ fr: "Créer un profil", en: "Create a profile" })}
      </a>
    </section>
  );
}
