import { Check, Cloud, Crown } from "lucide-react";
import { hrefFor } from "./routes";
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
  pro,
}: {
  goal: DailyGoalProps;
  quests: readonly QuestProgress[];
  xp: number;
  account: AccountState;
  /** Abonné frappe Pro : pas d'invitation. */
  pro: boolean;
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
      {!pro && <ProPromo />}
      <AccountPromo state={account} />
    </>
  );
}

/** Ce que Pro apporte en plus (colonne de droite, si non abonné). */
const PRO_PERKS = [
  {
    fr: "Tous tes certificats à télécharger",
    en: "All your certificates to download",
  },
  {
    fr: "Le coach détaillé et sa séance du jour",
    en: "The full coach and daily session",
  },
  { fr: "Les parcours métiers complets", en: "Full career tracks" },
] as const;

/** Invitation à découvrir Pro, discrète : jamais de fenêtre surgissante. */
function ProPromo() {
  const t = useT();
  return (
    <section className="flex flex-col gap-4 rounded-3xl border-2 border-accent/60 bg-accent/10 p-6">
      <div className="flex items-center gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-accent text-on-accent">
          <Crown size={26} aria-hidden="true" />
        </span>
        <h2 className="text-lg leading-tight font-extrabold text-text">
          {t({ fr: "Essaie frappe Pro", en: "Try frappe Pro" })}
        </h2>
      </div>
      <ul className="flex flex-col gap-2 text-sm text-subtle">
        {PRO_PERKS.map((perk) => (
          <li key={perk.fr} className="flex gap-2">
            <Check
              size={18}
              strokeWidth={3}
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-accent-ink"
            />
            {t(perk)}
          </li>
        ))}
      </ul>
      <a
        href={hrefFor("pro")}
        className="press flex min-h-11 items-center justify-center rounded-2xl bg-accent px-4 text-sm font-extrabold tracking-wide text-on-accent uppercase [--press:color-mix(in_oklab,var(--color-accent),black_30%)]"
      >
        {t({ fr: "Voir les offres", en: "See plans" })}
      </a>
    </section>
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
